# UDPA External Test Cases

## Purpose

These test cases are designed for an external group to evaluate
the University Degree Progress Assistant (UDPA).

The evaluation covers two areas:

1. AI planning and recommendation quality.
2. Application functionality and persistence.

The evaluator does not need to inspect source code or the database
to perform the basic external tests.

---

## Demonstration Scenario

- Student: DORIS Student 150
- Major: Computer Science and Technology
- Historical snapshot: End of 2017-18 Semester 3
- Planning semester: 2018-19 Semester 1
- Completed credits: 77.5
- Simulated degree target: 140
- Remaining credits: 62.5
- Eligible planning candidates: 27

---

## Part A - AI Planning Evaluation

### Test Instructions

For each test case:

1. Open the Planning Assistant.
2. Select the specified interest and maximum credit load.
3. Enable or disable the Open Seats Only option as specified.
4. Click **Find my starting point**.
5. Record the recommended courses and total credits.
6. Check whether the plan follows the requested constraints.
7. Record any errors or unexpected behavior.

All tests use:

**Semester:** 2018-19 Semester 1

The evaluator does not need to save or enrol in the recommended
courses when conducting Part A.

---

## Test Design

The test set uses a full factorial design:

- 4 planning interests
- 4 maximum credit limits
- 2 availability preferences

Total test scenarios: 4 x 4 x 2 = 32.

### Test Cases

| Test | Interest | Maximum Credits | Open Seats Only |
|---|---|---:|---|
| 1 | Balanced | 6 | Yes |
| 2 | Balanced | 6 | No |
| 3 | Balanced | 9 | Yes |
| 4 | Balanced | 9 | No |
| 5 | Balanced | 12 | Yes |
| 6 | Balanced | 12 | No |
| 7 | Balanced | 15 | Yes |
| 8 | Balanced | 15 | No |
| 9 | Data | 6 | Yes |
| 10 | Data | 6 | No |
| 11 | Data | 9 | Yes |
| 12 | Data | 9 | No |
| 13 | Data | 12 | Yes |
| 14 | Data | 12 | No |
| 15 | Data | 15 | Yes |
| 16 | Data | 15 | No |
| 17 | Software | 6 | Yes |
| 18 | Software | 6 | No |
| 19 | Software | 9 | Yes |
| 20 | Software | 9 | No |
| 21 | Software | 12 | Yes |
| 22 | Software | 12 | No |
| 23 | Software | 15 | Yes |
| 24 | Software | 15 | No |
| 25 | Web | 6 | Yes |
| 26 | Web | 6 | No |
| 27 | Web | 9 | Yes |
| 28 | Web | 9 | No |
| 29 | Web | 12 | Yes |
| 30 | Web | 12 | No |
| 31 | Web | 15 | Yes |
| 32 | Web | 15 | No |

---

## External Results Recording Sheet

| Test | Recommended Courses | Credits | Credit Limit Pass | Availability Pass | Errors / Notes |
|---|---|---:|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |
| 6 | | | | | |
| 7 | | | | | |
| 8 | | | | | |
| 9 | | | | | |
| 10 | | | | | |
| 11 | | | | | |
| 12 | | | | | |
| 13 | | | | | |
| 14 | | | | | |
| 15 | | | | | |
| 16 | | | | | |
| 17 | | | | | |
| 18 | | | | | |
| 19 | | | | | |
| 20 | | | | | |
| 21 | | | | | |
| 22 | | | | | |
| 23 | | | | | |
| 24 | | | | | |
| 25 | | | | | |
| 26 | | | | | |
| 27 | | | | | |
| 28 | | | | | |
| 29 | | | | | |
| 30 | | | | | |
| 31 | | | | | |
| 32 | | | | | |

Availability compliance is only required when Open Seats Only
is enabled. When disabled, recommendations for full courses
are permitted and may require waitlisting.

External results should be recorded independently and should
not overwrite the frozen automated evaluation results.

---

## Part B - Functional Testing

Functional tests are separate from the 32 AI planning scenarios.

Because UDPA uses a shared demonstration workspace, coordinate
with other testers before changing or resetting saved state.

| Test | Function | Test Procedure | Expected Result |
|---|---|---|---|
| F01 | Degree progress | Open Overview | Displays 77.5 of 140 completed credits |
| F02 | Generate plan | Submit planning preferences | A recommendation is displayed |
| F03 | Apply AI plan | Click Use this plan | Selected courses appear in Semester Planner |
| F04 | Save plan | Click Save plan and refresh | Saved courses remain |
| F05 | Review enrolment | Request enrolment actions | Proposed actions reflect simulated availability |
| F06 | Approve enrolment | Confirm proposed actions | Recorded enrolment statuses appear |
| F07 | Enrolment persistence | Refresh after approval | Recorded statuses remain |
| F08 | Drop course | Drop an enrolled course | Course and its enrolment status are removed |
| F09 | Drop waitlisted course | Drop a waitlisted course if available | Course and its waitlist status are removed |
| F10 | Preserve other courses | Drop one course from a multi-course plan | Other courses remain unchanged |
| F11 | Preserve unsaved selections | Add an unsaved course, then drop an enrolled course | Unrelated unsaved selections remain |
| F12 | Cancel drop | Open drop confirmation and cancel | No changes occur |
| F13 | Reset semester | Confirm Reset semester | Plan and recorded enrolment actions are cleared |
| F14 | Cancel reset | Open reset confirmation and cancel | No changes occur |
| F15 | Reset persistence | Refresh after resetting | Semester remains empty |
| F16 | Historical record protection | Open Overview after resetting | Completed credits remain 77.5 |
| F17 | Repeat planning | Generate another plan after reset | Planning remains functional |
| F18 | Export plan | Export a populated semester plan | A readable plan file is downloaded |

### Functional Test Results

| Test | Pass / Fail / Not Tested | Notes |
|---|---|---|
| F01 | | |
| F02 | | |
| F03 | | |
| F04 | | |
| F05 | | |
| F06 | | |
| F07 | | |
| F08 | | |
| F09 | | |
| F10 | | |
| F11 | | |
| F12 | | |
| F13 | | |
| F14 | | |
| F15 | | |
| F16 | | |
| F17 | | |
| F18 | | |

---

## Automated Evaluation Methodology

The automated evaluation is implemented in:

`evaluate-batch.mjs`

It executes the 32 planning scenarios and independently checks
the returned recommendations using deterministic validation.

### Historical Ground Truth

Student 150's actual course selections from 2018-19 Semester 1
are used as historical relevance labels.

- Historical course selections: 8
- Successfully passed historical courses: 5
- Historical selections within the eligible candidate pool: 4

Student 150's target-semester selections are excluded from
direct peer-selection calculations.

The system still uses retrospective offering information and
same-semester peer evidence.

### Recommendation Metrics

**Precision@3**

The number of unique historical course matches within the first
three returned recommendation positions, divided by three.

Unfilled recommendation positions count as non-matches.

**Recall@3**

The number of unique historical course matches within the first
three recommendation positions, divided by the eight historical
course-selection labels.

The returned course order is used as a ranking convention.

**Historical Selection Overlap**

Historical selection matches divided by the total number of
course recommendations.

**Passed Future-Course Overlap**

Matches with subsequently passed historical courses divided by
the total number of course recommendations.

### Operational Metrics

Latency is measured in milliseconds and includes planning-agent
execution and deterministic evaluation checks.

It does not include AWS network latency or browser rendering.

API token consumption is recorded across all planning-agent
API calls, including tool-calling rounds.

Estimated API costs are calculated using measured token usage
and the model pricing recorded in evaluation-results.json.

These estimates are not actual billing invoices.

---

## Frozen Automated Evaluation Results

Evaluation version: 2

Evaluation date: December 4, 2026

| Metric | Result |
|---|---:|
| Test scenarios | 32 |
| Total course recommendations | 111 |
| Successful requests | 32/32 |
| Failed requests | 0 |
| Request success rate | 100% |
| Valid plan rate | 100% |
| Nonempty valid plan rate | 100% |
| Credit limit compliance | 100% |
| Eligibility compliance | 100% |
| Open-seat constraint compliance | 100% |
| Open-seat recommendation rate | 99.10% |
| Prerequisite compliance | 100% |
| Precision@3 | 33.33% |
| Recall@3 | 12.50% |
| Historical selection overlap | 31.53% |
| Passed future-course overlap | 21.62% |
| Mean latency | 5,545.89 ms |
| Median latency | 5,338.26 ms |
| P95 latency | 8,430.03 ms |
| Total API calls | 97 |
| Total input tokens | 261,367 |
| Cached input tokens | 121,496 |
| Total output tokens | 14,997 |
| Total tokens | 276,364 |
| Estimated total evaluation cost | $0.02592606 USD |
| Estimated cost per 100 planning requests | $0.081019 USD |

### Evaluation Artifacts

- `evaluate-batch.mjs`
- `evaluation-results.json`
- `evaluation-results.csv`
- `plot-evaluation.py`
- `docs/udpa_evaluation_metrics.png`

---

## Evaluation Limitations

The evaluation covers 32 different planning requests for one
demonstration student, not 32 independent students.

Historical course selections are used as proxies for relevance
rather than definitive optimal academic choices.

Only four of the eight historical selections appear in the
eligible candidate pool.

With a ranking cutoff of three, the theoretical maximum
Recall@3 against the full historical label set is 37.5%.

The evaluation is retrospective because target-semester
offering information and same-semester peer evidence are used.

Indirect influence through derived offering statistics and
the degree requirement model has not been fully ruled out.

AI recommendations may vary between repeated requests.

The frozen results represent measured performance for this
specific evaluation run and do not guarantee identical
performance in future requests.

UDPA performs simulated academic planning and enrolment only.

---

## Important Note

External testing evaluates whether the generated recommendations
respect academic and operational constraints rather than whether
they reproduce one exact historical course list.

Any unexpected behavior, incorrect recommendation, error message,
or usability issue should be recorded.

Functional test results must be based on actual observations.
Tests that have not been performed should be marked Not Tested.