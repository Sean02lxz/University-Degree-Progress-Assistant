import { evaluationData } from "./evaluation-data.js";

const { metrics: m, results } = evaluationData;

const escape = value => String(value).replace(
  /[&<>"']/g,
  c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c])
);

const percent = value =>
  Number.isFinite(value)
    ? `${Number(value.toFixed(2))}%`
    : "N/A";

const number = value =>
  Number.isFinite(value)
    ? value.toLocaleString("en-US")
    : "N/A";

const money = value =>
  Number.isFinite(value)
    ? `$${value.toFixed(6)} USD`
    : "N/A";

// Reuse the existing UDPA progress bar design
function metricBar(label, value) {
  return `
    <div class="requirement-row">
      <div>
        <strong>${escape(label)}</strong>
        <span>${percent(value)}</span>
      </div>

      <div class="progress"
           role="progressbar"
           aria-label="${escape(label)}"
           aria-valuemin="0"
           aria-valuemax="100"
           aria-valuenow="${value ?? 0}">
        <span style="width:${
          Math.max(0, Math.min(100, value ?? 0))
        }%"></span>
      </div>
    </div>
  `;
}

export function evaluationPage() {

  const compliance = [
    ["Request success rate", m.requestSuccessRate],
    ["Valid plan rate", m.validPlanRate],
    ["Nonempty valid plans", m.nonemptyValidPlanRate],
    ["Credit limit compliance", m.creditLimitCompliance],
    ["Eligibility compliance", m.eligibilityCompliance],
    ["Open-seat compliance", m.openSeatCompliance],
    ["Prerequisite compliance", m.prerequisiteCompliance]
  ];

  const relevance = [
    ["Precision@3", m.precisionAt3],
    ["Recall@3", m.recallAt3],
    ["Historical selection overlap", m.historicalSelectionOverlap],
    ["Passed future-course overlap", m.passedFutureCourseOverlap]
  ];

  return `
    <div class="page-heading">
      <div>
        <p class="eyebrow">MEASURING WHAT MATTERS</p>

        <h1>
          Measuring our performance<span class="heading-dot">.</span>
        </h1>

        <p class="subtitle">
          Evaluating recommendation quality, academic constraints,
          and operational performance.
        </p>
      </div>
    </div>

    <div class="summary-strip">
      <div>
        <strong>${m.totalTests}</strong>
        <span>AI planning scenarios</span>
      </div>

      <div>
        <strong>${m.totalRecommendations}</strong>
        <span>course recommendations</span>
      </div>

      <div>
        <strong>${percent(m.nonemptyValidPlanRate)}</strong>
        <span>valid, nonempty plans</span>
      </div>
    </div>

    <div class="overview-grid">

      <section class="panel">
        <div class="section-heading">
          <div>
            <h2>Academic constraint compliance</h2>
            <p>Deterministic validation of AI recommendations.</p>
          </div>
        </div>

        ${compliance.map(([label, value]) =>
          metricBar(label, value)
        ).join("")}

        <p class="muted">
          Open-seat compliance is measured only for
          requests requiring open seats.
        </p>
      </section>

      <section class="panel">
        <div class="section-heading">
          <div>
            <h2>Recommendation relevance</h2>
            <p>Comparison with historical DORIS selections.</p>
          </div>
        </div>

        ${relevance.map(([label, value]) =>
          metricBar(label, value)
        ).join("")}

        <p class="muted">
          Historical relevance is not prediction accuracy.
          Multiple valid academic plans may exist.
        </p>
      </section>

    </div>

    <section class="panel spaced">

      <p class="eyebrow">OPERATIONAL PERFORMANCE</p>

      <h2>Latency and API efficiency</h2>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Metric</th>
              <th>Measured result</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>Mean latency</td>
              <td>${number(m.averageLatencyMs)} ms</td>
            </tr>

            <tr>
              <td>Median latency</td>
              <td>${number(m.medianLatencyMs)} ms</td>
            </tr>

            <tr>
              <td>P95 latency</td>
              <td>${number(m.p95LatencyMs)} ms</td>
            </tr>

            <tr>
              <td>Total API calls</td>
              <td>${number(m.totalApiCalls)}</td>
            </tr>

            <tr>
              <td>Input tokens</td>
              <td>${number(m.inputTokens)}</td>
            </tr>

            <tr>
              <td>Cached input tokens</td>
              <td>${number(m.cachedInputTokens)}</td>
            </tr>

            <tr>
              <td>Output tokens</td>
              <td>${number(m.outputTokens)}</td>
            </tr>

            <tr>
              <td>Total tokens</td>
              <td>${number(m.totalTokens)}</td>
            </tr>

            <tr>
              <td>Estimated total evaluation cost</td>
              <td>${money(m.estimatedTotalCostUsd)}</td>
            </tr>

            <tr>
              <td>Estimated cost per 100 requests</td>
              <td>${money(m.estimatedCostPer100RequestsUsd)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="muted">
        Latency measures local agent execution and validation.
        Costs are estimates based on recorded model pricing
        and measured token consumption.
      </p>

    </section>

    <section class="panel spaced">

      <p class="eyebrow">EXPERIMENTAL DESIGN</p>

      <h2>How we evaluated UDPA</h2>

      <p>
        The evaluation covers four planning interests,
        four credit limits, and two availability preferences,
        producing ${m.totalTests} distinct planning scenarios.
      </p>

      <p>
        Student ${escape(m.studentId)}'s actual course selections
        from ${escape(m.planningTerm)} serve as historical
        relevance labels.
      </p>

      <div class="summary-strip">
        <div>
          <strong>${m.candidatePoolSize}</strong>
          <span>eligible candidates</span>
        </div>

        <div>
          <strong>${m.historicalLabelCount}</strong>
          <span>historical selections</span>
        </div>

        <div>
          <strong>${m.reachableHistoricalLabelCount}</strong>
          <span>reachable historical selections</span>
        </div>
      </div>

      <h3>Precision and recall</h3>

      <p>
        Precision@3 measures historical matches among the
        first three recommendation positions, divided by three.
      </p>

      <p>
        Recall@3 measures those matches against all
        ${m.historicalLabelCount} historical course selections.
        Unfilled positions count as non-matches.
      </p>

      <p>
        The returned course order is used as the ranking
        convention.
      </p>

      <h3>Evaluation limitations</h3>

      <p>
        This is a single-student retrospective evaluation.
        Same-semester peer evidence and historical offering
        information are used. Indirect data influence through
        derived statistics has not been fully ruled out.
        Historical selections are relevance proxies rather
        than definitive optimal academic choices.
      </p>

    </section>

    <section class="panel spaced">

      <div class="section-heading">
        <div>
          <h2>Detailed test results</h2>
          <p>All ${m.totalTests} frozen evaluation scenarios.</p>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Test</th>
              <th>Interest</th>
              <th>Maximum credits</th>
              <th>Open only</th>
              <th>Recommended courses</th>
              <th>Credits</th>
              <th>Valid</th>
              <th>Precision@3</th>
              <th>Recall@3</th>
              <th>Latency (ms)</th>
            </tr>
          </thead>

          <tbody>
            ${results.map(row => `
              <tr>
                <td>${row.id}</td>
                <td>${escape(row.interest)}</td>
                <td>${row.maxCredits}</td>
                <td>${row.openOnly ? "Yes" : "No"}</td>
                <td>${escape(row.codes)}</td>
                <td>${row.credits}</td>

                <td>
                  <span class="pill ${
                    row.valid ? "green" : "amber"
                  }">
                    ${row.valid ? "Pass" : "Fail"}
                  </span>
                </td>

                <td>${percent(row.precisionAt3)}</td>
                <td>${percent(row.recallAt3)}</td>
                <td>${number(row.latencyMs)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

    </section>

    <div class="source-note">
      Frozen evaluation version ${m.evaluationVersion}
      · ${escape(m.generatedAt.slice(0, 10))}
      · DORIS-backed retrospective evaluation.
      Viewing this page makes no AI API requests.
    </div>
  `;
}
