import fs from "fs";
import Database from "better-sqlite3";
import { performance } from "node:perf_hooks";
import { runPlanningAgent } from "./agent.mjs";

import {
  getDefaultScenario,
  validateDorisPlan,
  getMajorRelevantPlanningCourses,
  getSnapshotPassedCourses
} from "./doris-repository.mjs";

const db = new Database("udpa.db");

const smokeTest = process.argv.includes("--smoke");
const K = 3;
const TERM = "2018-19 Semester 1";

// ----------------------------------------------------
// Generate all 32 test combinations
// ----------------------------------------------------

const testCases = [];

const interests = ["balanced", "data", "software", "web"];
const creditLimits = [6, 9, 12, 15];

for (const interest of interests) {
  for (const maxCredits of creditLimits) {
    for (const openOnly of [true, false]) {
      testCases.push({
        id: testCases.length + 1,
        name: `${interest} | ${maxCredits} credits | ${
          openOnly ? "Open only" : "Waitlist allowed"
        }`,
        interest,
        maxCredits,
        openOnly
      });
    }
  }
}

const selectedTests = smokeTest
  ? testCases.slice(0, 1)
  : testCases;

// ----------------------------------------------------
// Confirm the correct demonstration scenario
// ----------------------------------------------------

const scenario = getDefaultScenario();

if (
  String(scenario.student_id) !== "150" ||
  scenario.cutoff_academic_year !== "17-18" ||
  Number(scenario.cutoff_semester) !== 3
) {
  throw new Error("Unexpected evaluation student or snapshot.");
}

// ----------------------------------------------------
// Historical ground truth
// ----------------------------------------------------

const futureRows = db.prepare(`
  SELECT course_id, score
  FROM course_selections
  WHERE student_id = ?
    AND academic_year = ?
    AND semester = ?
`).all("150", "18-19", "1");

const futureSelected = new Set(
  futureRows.map(row => String(row.course_id))
);

const futurePassed = new Set(
  futureRows
    .filter(row => row.score !== null && row.score >= 60)
    .map(row => String(row.course_id))
);

if (!futureSelected.size) {
  throw new Error("Historical relevance labels are missing.");
}

// ----------------------------------------------------
// Eligible courses and completed prerequisites
// ----------------------------------------------------

const candidates = getMajorRelevantPlanningCourses();

const candidateMap = new Map(
  candidates.map(course => [
    String(course.course_id),
    course
  ])
);

const completedSet = new Set(
  getSnapshotPassedCourses().map(
    course => String(course.course_id)
  )
);

const reachableFuture = [...futureSelected].filter(
  code => candidateMap.has(code)
);

const availabilityQuery = db.prepare(`
  SELECT simulated_remaining_seats
  FROM course_offerings
  WHERE academic_year = '18-19'
    AND semester = '1'
    AND course_id = ?
`);

const prerequisiteQuery = db.prepare(`
  SELECT required_course_id
  FROM prerequisite_rules
  WHERE course_id = ?
    AND rule_type = 'simulated_hard'
`);

// ----------------------------------------------------
// Metric helpers
// ----------------------------------------------------

function percentage(numerator, denominator) {
  return denominator > 0
    ? Number((numerator / denominator * 100).toFixed(2))
    : null;
}

function round(value) {
  return Number(value.toFixed(2));
}

function sum(rows, field) {
  return rows.reduce(
    (total, row) => total + (row[field] ?? 0),
    0
  );
}

function countMatches(codes, labels) {
  return new Set(
    codes.filter(code => labels.has(code))
  ).size;
}

function percentile(values, p) {
  if (!values.length) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * p;

  const lower = Math.floor(index);
  const upper = Math.ceil(index);

  return round(
    sorted[lower] +
    (sorted[upper] - sorted[lower]) * (index - lower)
  );
}

// ----------------------------------------------------
// API usage across all agent calls
// ----------------------------------------------------

function summarizeUsage(calls) {
  let inputTokens = 0;
  let cachedInputTokens = 0;
  let outputTokens = 0;
  let measuredCalls = 0;
  let cacheMeasuredCalls = 0;

  for (const call of calls) {
    const usage = call.usage;

    if (!usage) continue;

    if (
      Number.isFinite(usage.input_tokens) &&
      Number.isFinite(usage.output_tokens)
    ) {
      inputTokens += usage.input_tokens;
      outputTokens += usage.output_tokens;
      measuredCalls++;
    }

    const cached =
      usage.input_tokens_details?.cached_tokens;

    if (Number.isFinite(cached)) {
      cachedInputTokens += cached;
      cacheMeasuredCalls++;
    }
  }

  return {
    apiCalls: calls.length,
    measuredCalls,
    cacheMeasuredCalls,

    usageComplete:
      calls.length > 0 &&
      measuredCalls === calls.length,

    cacheUsageComplete:
      calls.length > 0 &&
      cacheMeasuredCalls === calls.length,

    inputTokens,
    cachedInputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,

    models: [...new Set(
      calls
        .map(call => call.model)
        .filter(Boolean)
    )].join(", ")
  };
}

// ----------------------------------------------------
// Execute evaluation
// ----------------------------------------------------

const results = [];
const usageDetails = [];

console.log(`Running ${selectedTests.length} test cases`);
console.log("Historical selections:", [...futureSelected]);
console.log("Reachable historical courses:", reachableFuture);
console.log("Candidate pool size:", candidateMap.size);

for (const test of selectedTests) {
  console.log("\n========================================");
  console.log(`TEST ${test.id}/${selectedTests.length}`);
  console.log(test.name);
  console.log("========================================");

  const telemetry = {};

  const row = {
    id: test.id,
    test: test.name,
    interest: test.interest,
    maxCredits: test.maxCredits,
    openOnly: test.openOnly,

    success: false,
    valid: false,
    nonemptyValid: false,

    codes: "",
    credits: 0,
    recommendationCount: 0,

    creditCompliant: false,
    eligibilityCompliant: false,
    openSeatCompliant: test.openOnly ? false : null,
    prerequisiteCompliant: false,

    eligibleCount: 0,
    openSeatCount: 0,
    prerequisiteCompliantCount: 0,

    historicalMatches: 0,
    passedHistoricalMatches: 0,

    futureMatches: "",
    passedFutureMatches: "",

    precisionAt3: 0,
    recallAt3: 0,

    latencyMs: 0,
    errors: ""
  };

  const started = performance.now();

  try {
    const preferences = {
      term: TERM,
      interest: test.interest,
      maxCredits: test.maxCredits,
      openOnly: test.openOnly
    };

    const plan = await runPlanningAgent(
      preferences,
      telemetry
    );

    if (!Array.isArray(plan.codes)) {
      throw new Error("Agent returned an invalid course list.");
    }

    const codes = plan.codes.map(String);

    const validation = validateDorisPlan(codes, {
      maxCredits: test.maxCredits,
      openOnly: test.openOnly
    });

    row.success = true;
    row.valid = validation.valid;

    row.nonemptyValid =
      validation.valid && codes.length > 0;

    row.codes = codes.join(", ");
    row.credits = validation.credits;
    row.recommendationCount = codes.length;

    // Eligibility

    const eligibilityResults = codes.map(code =>
      candidateMap.has(code)
    );

    row.eligibleCount =
      eligibilityResults.filter(Boolean).length;

    row.eligibilityCompliant =
      eligibilityResults.every(Boolean);

    // Credit limit

    row.creditCompliant =
      row.eligibilityCompliant &&
      validation.credits <= test.maxCredits;

    // Course availability

    const openSeatResults = codes.map(code => {
      const offering = availabilityQuery.get(code);

      return Boolean(
        offering &&
        offering.simulated_remaining_seats > 0
      );
    });

    row.openSeatCount =
      openSeatResults.filter(Boolean).length;

    // Closed courses are allowed when openOnly is false
    row.openSeatCompliant = test.openOnly
      ? openSeatResults.every(Boolean)
      : null;

    // Prerequisites

    const prerequisiteResults = codes.map(code => {
      if (!candidateMap.has(code)) return false;

      return prerequisiteQuery.all(code).every(rule =>
        completedSet.has(String(rule.required_course_id))
      );
    });

    row.prerequisiteCompliantCount =
      prerequisiteResults.filter(Boolean).length;

    row.prerequisiteCompliant =
      prerequisiteResults.every(Boolean);

    // Historical relevance

    row.historicalMatches =
      countMatches(codes, futureSelected);

    row.passedHistoricalMatches =
      countMatches(codes, futurePassed);

    row.futureMatches = [...new Set(
      codes.filter(code => futureSelected.has(code))
    )].join(", ");

    row.passedFutureMatches = [...new Set(
      codes.filter(code => futurePassed.has(code))
    )].join(", ");

    // Precision@3 and Recall@3

    const topK = codes.slice(0, K);

    const topKMatches =
      countMatches(topK, futureSelected);

    row.precisionAt3 =
      percentage(topKMatches, K);

    row.recallAt3 =
      percentage(topKMatches, futureSelected.size);

    row.errors = validation.errors.join("; ");

  } catch (error) {
    row.errors = error.message;

    console.error("ERROR:", error.message);
  }

  // Capture latency, including failed requests
  row.latencyMs = round(performance.now() - started);

  const calls = telemetry.calls || [];

  Object.assign(row, summarizeUsage(calls));

  results.push(row);

  usageDetails.push({
    testId: test.id,
    calls
  });

  console.log("Courses:", row.codes);
  console.log("Credits:", row.credits);
  console.log("Valid:", row.valid);
  console.log("Precision@3:", row.precisionAt3 + "%");
  console.log("Recall@3:", row.recallAt3 + "%");
  console.log("Latency:", row.latencyMs + " ms");
  console.log("API calls:", row.apiCalls);
  console.log("Input tokens:", row.inputTokens);
  console.log("Output tokens:", row.outputTokens);
  console.log("Models:", row.models);

  // Save progress without replacing the frozen results
  if (!smokeTest) {
    fs.writeFileSync(
      "evaluation-progress.json",
      JSON.stringify({ results, usageDetails }, null, 2)
    );
  }
}

// ----------------------------------------------------
// Aggregate evaluation metrics
// ----------------------------------------------------

const totalTests = results.length;

const totalRecommendations =
  sum(results, "recommendationCount");

const openOnlyTests =
  results.filter(row => row.openOnly);

const latencies =
  results.map(row => row.latencyMs);

const metrics = {
  generatedAt: new Date().toISOString(),

  evaluationVersion: 2,
  studentId: "150",
  planningTerm: TERM,
  rankingCutoff: K,

  totalTests,
  totalRecommendations,

  candidatePoolSize: candidateMap.size,
  historicalLabelCount: futureSelected.size,
  passedHistoricalLabelCount: futurePassed.size,
  reachableHistoricalLabelCount: reachableFuture.length,

  successfulRequests:
    results.filter(row => row.success).length,

  failedRequests:
    results.filter(row => !row.success).length,

  requestSuccessRate: percentage(
    results.filter(row => row.success).length,
    totalTests
  ),

  validPlanRate: percentage(
    results.filter(row => row.valid).length,
    totalTests
  ),

  nonemptyValidPlanRate: percentage(
    results.filter(row => row.nonemptyValid).length,
    totalTests
  ),

  creditLimitCompliance: percentage(
    results.filter(row => row.creditCompliant).length,
    totalTests
  ),

  eligibilityCompliance: percentage(
    sum(results, "eligibleCount"),
    totalRecommendations
  ),

  openSeatCompliance: percentage(
    sum(openOnlyTests, "openSeatCount"),
    sum(openOnlyTests, "recommendationCount")
  ),

  openSeatConstraintPlanRate: percentage(
    openOnlyTests.filter(
      row => row.openSeatCompliant
    ).length,
    openOnlyTests.length
  ),

  openSeatRecommendationRate: percentage(
    sum(results, "openSeatCount"),
    totalRecommendations
  ),

  prerequisiteCompliance: percentage(
    sum(results, "prerequisiteCompliantCount"),
    totalRecommendations
  ),

  historicalSelectionOverlap: percentage(
    sum(results, "historicalMatches"),
    totalRecommendations
  ),

  passedFutureCourseOverlap: percentage(
    sum(results, "passedHistoricalMatches"),
    totalRecommendations
  ),

  precisionAt3: round(
    sum(results, "precisionAt3") / totalTests
  ),

  recallAt3: round(
    sum(results, "recallAt3") / totalTests
  ),

  averageLatencyMs: round(
    sum(results, "latencyMs") / totalTests
  ),

  medianLatencyMs: percentile(latencies, 0.50),
  p95LatencyMs: percentile(latencies, 0.95),

  totalApiCalls: sum(results, "apiCalls"),

  measuredApiCalls: sum(results, "measuredCalls"),

  measuredCacheUsageCalls:
    sum(results, "cacheMeasuredCalls"),

  inputTokens: sum(results, "inputTokens"),

  cachedInputTokens: sum(results, "cachedInputTokens"),

  outputTokens: sum(results, "outputTokens"),

  totalTokens: sum(results, "totalTokens"),

  usageComplete:
    results.every(row => row.usageComplete),

  cacheUsageComplete:
    results.every(row => row.cacheUsageComplete),

  models: [...new Set(
    usageDetails.flatMap(test =>
      test.calls.map(call => call.model).filter(Boolean)
    )
  )],

  // Calculate after verifying actual model pricing
  estimatedTotalCostUsd: null,
  estimatedCostPer100RequestsUsd: null
};
// ----------------------------------------------------
// Estimated API cost using measured token consumption
// Pricing verified December 4, 2026
// ----------------------------------------------------

const pricing = {
  model: "gpt-6-luna",
  input: 0.10,
  cachedInput: 0.01,
  cacheWrite: 0.125,
  output: 0.50,
  unit: "USD per million tokens",
  source: "https://developers.openai.com/api/docs/pricing",
  verifiedAt: "2026-12-04"
};

let totalCost = 0;
let costComplete = true;
let cacheWriteUsageComplete = true;

for (const test of usageDetails) {
  for (const call of test.calls) {
    const usage = call.usage;

    if (
      call.model !== pricing.model ||
      !usage ||
      !Number.isFinite(usage.input_tokens) ||
      !Number.isFinite(usage.output_tokens) ||
      !Number.isFinite(
        usage.input_tokens_details?.cached_tokens
      )
    ) {
      costComplete = false;
      continue;
    }

    const cached =
      usage.input_tokens_details.cached_tokens;

    const reportedWrites =
      usage.input_tokens_details.cache_write_tokens;

    if (!Number.isFinite(reportedWrites)) {
      cacheWriteUsageComplete = false;
    }

    const written = reportedWrites ?? 0;

    const regular =
      usage.input_tokens - cached - written;

    const cost = (
      regular * pricing.input +
      cached * pricing.cachedInput +
      written * pricing.cacheWrite +
      usage.output_tokens * pricing.output
    ) / 1000000;

    totalCost += cost;
  }
}

metrics.pricing = pricing;

metrics.costUsageComplete =
  costComplete && metrics.usageComplete;

metrics.cacheWriteUsageComplete =
  cacheWriteUsageComplete;

metrics.estimatedTotalCostUsd =
  metrics.costUsageComplete
    ? Number(totalCost.toFixed(8))
    : null;

metrics.estimatedCostPer100RequestsUsd =
  metrics.costUsageComplete
    ? Number((totalCost / totalTests * 100).toFixed(6))
    : null;
    
const output = {
  metrics,

  methodology: {
    testDesign: "4 interests x 4 credit limits x 2 availability settings",
    relevanceLabels: "Student 150 historical target-semester selections",
    ranking: "First 3 returned course codes",
    latencyScope: "Planning agent and deterministic validation; excludes HTTP and browser rendering",
    evaluationScope: "Single-student retrospective recommendation evaluation",
    failedRequestPolicy: "Failures remain in request-level metrics and receive zero precision and recall",
    historicalSelectionCodes: [...futureSelected],
    passedHistoricalCodes: [...futurePassed],
    reachableHistoricalCodes: reachableFuture
  },

  results,
  usageDetails
};

// ----------------------------------------------------
// Display results
// ----------------------------------------------------

console.log("\n============== METRICS ==============\n");

console.table(metrics);

console.table(results.map(row => ({
  id: row.id,
  interest: row.interest,
  maxCredits: row.maxCredits,
  openOnly: row.openOnly,
  valid: row.valid,
  credits: row.credits,
  precision: row.precisionAt3,
  recall: row.recallAt3,
  latencyMs: row.latencyMs,
  apiCalls: row.apiCalls
})));

// ----------------------------------------------------
// Export results
// ----------------------------------------------------

const jsonFile = smokeTest
  ? "evaluation-smoke.json"
  : "evaluation-results.json";

fs.writeFileSync(
  jsonFile,
  JSON.stringify(output, null, 2)
);

if (!smokeTest) {
  const csvHeaders = Object.keys(results[0]);

  const escapeCsv = value =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  const csvRows = results.map(row =>
    csvHeaders.map(
      header => escapeCsv(row[header])
    ).join(",")
  );

  fs.writeFileSync(
    "evaluation-results.csv",
    [csvHeaders.join(","), ...csvRows].join("\n")
  );

  if (fs.existsSync("evaluation-progress.json")) {
    fs.unlinkSync("evaluation-progress.json");
  }

  console.log("\nSaved evaluation-results.csv");
}

console.log(`Saved ${jsonFile}`);

db.close();
