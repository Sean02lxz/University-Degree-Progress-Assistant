# UDPA API Contract

The UDPA frontend communicates with the backend through `public/api.js`.

The API is implemented by the Express server in `server.mjs` and is used by both the local application and the AWS Elastic Beanstalk deployment.

The current demonstration scenario is based on DORIS Student 150 and plans for:

```text
2018-19 Semester 1
```

The backend is responsible for academic validation, AI integration, persistence, and simulated enrolment logic.

---

## GET `/api/workspace`

Returns the complete workspace required by the frontend.

### Response

```json
{
  "student": {
    "id": "150",
    "name": "Student 150",
    "program": "Computer Science and Technology",
    "degree": "Undergraduate",
    "year": 3,
    "target": 140
  },
  "completed": [],
  "requirements": [],
  "courses": [],
  "plan": {
    "term": "2018-19 Semester 1",
    "codes": []
  },
  "enrolments": {},
  "source": {}
}
```

### `student`

Shape:

```text
{
  id,
  name,
  program,
  degree,
  year,
  target
}
```

The current demonstration student is derived from the DORIS dataset.

---

### `completed`

Array of completed courses:

```text
{
  code,
  title,
  credits,
  area,
  term
}
```

Only successfully passed courses at or before the historical snapshot are counted as completed.

For this project:

- score >= 60 → passed;
- score < 60 → failed;
- missing score → unknown and not counted as completed credit.

---

### `requirements`

Array of degree requirement areas:

```text
{
  id,
  label,
  target
}
```

Current requirement areas include:

```text
major_required
school_compulsory
restricted
general_elective
other_electives
```

The current 140-credit model is simulated from comparable DORIS cohort patterns and is not an official university degree audit.

---

### `courses`

Returns the curated planning catalogue for the current scenario.

Shape:

```text
{
  code,
  title,
  description,
  credits,
  term,
  days,
  time,
  area,
  seats,
  capacity,
  prereqs
}
```

The current candidate pool is derived from comparable Computer Science and Technology students in the same DORIS cohort.

Historical course offerings are DORIS-backed.

Operational fields including capacity, remaining seats, days, and times are simulated by UDPA.

---

### `plan`

Current saved semester plan:

```json
{
  "term": "2018-19 Semester 1",
  "codes": ["4580", "4736"]
}
```

The plan is stored in SQLite.

---

### `enrolments`

Object mapping course IDs to recorded simulated actions.

Example:

```json
{
  "4580": "enrolled",
  "4603": "waitlisted"
}
```

No real university enrolment occurs.

---

## PUT `/api/plans`

Saves a semester plan.

### Request

```json
{
  "term": "2018-19 Semester 1",
  "codes": ["4580", "4736", "4593"]
}
```

The backend stores the selected plan in SQLite.

Plan generation and validation remain separate from saving. The frontend does not automatically enrol a student when a plan is saved.

---

## POST `/api/enrolments`

Records a confirmed simulated enrolment or waitlist action.

### Request

```json
{
  "code": "4580",
  "action": "enrolled"
}
```

or:

```json
{
  "code": "4603",
  "action": "waitlisted"
}
```

Supported actions are:

```text
enrolled
waitlisted
```

The action is stored in SQLite and persists across page refreshes and server restarts.

The current project performs simulated enrolment only.

---
## DELETE `/api/enrolments/:code`

Drops an individual course from the saved semester plan and removes its recorded simulated enrolment or waitlist action.

### Request

Example:

```text
DELETE /api/enrolments/4580
```

No request body is required.

### Response

```json
{
  "message": "4580 successfully dropped.",
  "plan": {
    "term": "2018-19 Semester 1",
    "codes": ["4603", "4593"]
  },
  "enrolments": {
    "4603": "waitlisted"
  }
}
```

The operation:

- removes the specified course from the saved semester plan;
- removes its recorded enrolment or waitlist action;
- preserves other saved courses and enrolment records;
- persists the changes in SQLite;
- does not modify historical coursework or completed credits.

The database operation is performed within a transaction.

### Error Handling

If the course is not in the saved plan and has no recorded enrolment action, the backend returns HTTP 404.

```json
{
  "message": "Course is not in the current semester plan."
}
```

An unexpected database or server failure returns HTTP 500.

---

## DELETE `/api/plans/reset`

Resets the current demonstration semester and allows the user to start planning again.

### Request

```text
DELETE /api/plans/reset
```

No request body is required.

### Response

```json
{
  "message": "Semester successfully reset.",
  "plan": {
    "term": "2018-19 Semester 1",
    "codes": []
  },
  "enrolments": {}
}
```

The operation:

- clears the saved semester plan;
- removes all recorded simulated enrolment and waitlist actions;
- restores the default planning semester;
- preserves historical DORIS records;
- preserves completed credits and degree progress.

The database operation is performed within a transaction.

The frontend requires user confirmation before submitting the reset request and clears previous AI planning and enrolment proposals after a successful reset.

An unexpected database or server failure returns HTTP 500.

---
# AI Planning API

## POST `/api/assistant/plans`

Requests an AI-generated semester plan.

### Request

```json
{
  "term": "2018-19 Semester 1",
  "interest": "balanced",
  "maxCredits": 12,
  "openOnly": true
}
```

Supported interest values include:

```text
balanced
web
data
software
```

### Response

The response includes AI-selected course codes together with deterministic validation information.

The core recommendation shape is:

```json
{
  "codes": ["4580", "4736", "4583"]
}
```

The server validates the recommendation using `validateDorisPlan()` before returning an accepted plan.

Validation includes:

- course exists in the curated planning pool;
- no duplicate recommendations;
- requested maximum credits are respected;
- simulated-hard prerequisite rules are satisfied;
- seat availability is respected when `openOnly` is enabled.

The AI does not determine whether its own answer is valid.

Deterministic backend logic performs final validation.

---

## POST `/api/assistant/enrolment-actions`

Requests AI-proposed enrolment or waitlist actions for courses in the current semester plan.

The AI may propose:

```text
enrolled
waitlisted
```

Before returning the recommendation, the backend verifies each proposed action against the current simulated course availability.

Examples:

```text
course has remaining seats
→ enrolled
```

```text
course is full
→ waitlisted
```

Previously recorded enrolment actions are excluded from new recommendations.

Generating enrolment actions does not itself modify the database.

The user must explicitly approve the proposed actions before they are saved.

---

# Agent Tool Endpoints

The backend currently exposes development/testing routes used to inspect agent data.

These routes are useful during development and evaluation but may be removed from the final production-style version.

---

## GET `/api/tools/profile`

Returns the current DORIS-backed student profile.

Example information:

```text
Student ID: 150
Education: Undergraduate
Major: Computer Science and Technology
Enrollment year: 2016
Snapshot: 2017-18 Semester 3
```

---

## GET `/api/tools/progress`

Returns the current degree-progress calculation.

Current demonstration values:

```text
Completed credits: 77.5
Target credits: 140
Remaining credits: 62.5
```

The response also contains progress by requirement area.

---

## GET `/api/tools/eligible`

Returns the curated eligible planning-course pool for the current scenario.

The current course pool is based on:

- same major;
- same enrollment year;
- historical selection patterns;
- remaining requirement areas;
- prerequisite eligibility;
- current planning term.

Peer evidence may also be included for each candidate.

---

## GET `/api/tools/availability/:code`

Returns course availability for a specific course.

Example:

```json
{
  "code": "4580",
  "title": "Data Structure and Algorithm (A)",
  "term": "2018-19 Semester 1",
  "seats": 15,
  "capacity": 40,
  "available": true,
  "waitlist": false
}
```

Course offering existence is DORIS-backed.

Capacity and remaining-seat values are UDPA-simulated.

---

# Agent Architecture

The planning agent does not receive unrestricted access to the SQLite database.

Instead, it uses controlled tools including:

```text
getStudentProfile
getDegreeProgress
getEligibleCourses
getCourseAvailability
```

This creates the following workflow:

```text
Frontend request
      ↓
Express API
      ↓
Planning agent
      ↓
Controlled agent tools
      ↓
DORIS / SQLite data
      ↓
AI recommendation
      ↓
Deterministic validation
      ↓
Frontend response
```

This separation reduces the risk of allowing model output to directly control academic or enrolment decisions.

---

# Data Sources

## DORIS-backed

The API uses DORIS-derived data for:

- student information;
- course information;
- historical course selections;
- historical scores;
- historical offerings;
- course types;
- prerequisite text;
- peer selection patterns.

---

## UDPA-simulated

The API simulates operational information that is not available in DORIS, including:

- capacity;
- remaining seats;
- meeting days;
- meeting times;
- hard prerequisite enforcement;
- degree requirement credit targets.

These values are used only for the academic project prototype.

---

# Persistence

The current application uses SQLite.

The following information is persisted:

- saved semester plans;
- approved simulated enrolment actions;
- DORIS imported data;
- derived course offerings;
- derived prerequisite rules;
- simulated degree requirement model;
- demonstration scenario configuration.

The local database file is:

```text
udpa.db
```

It is excluded from Git because it is generated locally.

Course dropping and semester resetting also persist through SQLite.

Both operations use database transactions to ensure that changes to saved plans and recorded enrolment actions are applied together.

Historical academic data remains unchanged.
---

# Validation and Evaluation

AI-generated recommendations are evaluated independently using
deterministic validation and historical DORIS relevance labels.

## Evaluation Design

The frozen evaluation conducted on December 4, 2026, contains:

- 32 distinct planning scenarios;
- 111 course recommendations;
- 97 OpenAI API calls.

The test design covers four planning interests, four credit
limits, and two availability preferences.

## Results

| Metric | Result |
|---|---:|
| Successful Requests | 32/32 |
| Failed Requests | 0 |
| Request Success Rate | 100% |
| Valid Plan Rate | 100% |
| Nonempty Valid Plan Rate | 100% |
| Credit Limit Compliance | 100% |
| Eligibility Compliance | 100% |
| Open-Seat Constraint Compliance | 100% |
| Prerequisite Compliance | 100% |
| Open-Seat Recommendation Rate | 99.10% |
| Precision@3 | 33.33% |
| Recall@3 | 12.50% |
| Historical Selection Overlap | 31.53% |
| Passed Future-Course Overlap | 21.62% |
| Mean Latency | 5,545.89 ms |
| Median Latency | 5,338.26 ms |
| P95 Latency | 8,430.03 ms |
| Estimated Cost per 100 Requests | $0.081019 USD |

Open-seat constraint compliance is evaluated only for requests
where openOnly is true.

When openOnly is false, recommendations for full courses are
permitted.

## API Usage Tracking

The planning agent supports an optional telemetry parameter for
recording model identifiers and token usage across API calls.

This includes intermediate responses generated during tool calling.

The frozen evaluation recorded:

- 261,367 input tokens;
- 121,496 cached input tokens;
- 14,997 output tokens;
- 276,364 total tokens.

Estimated total evaluation cost: $0.02592606 USD.

Telemetry is collected internally during evaluation and does not
change the existing frontend planning API contract.

Latency measures local agent execution and deterministic evaluation
checks rather than complete cloud-hosted HTTP response times.

## Historical Relevance

Precision@3 and Recall@3 compare the first three returned
recommendations against Student 150's historical selections.

The historical label set contains eight courses, of which four
appear within the eligible candidate pool.

Historical overlap measures retrospective recommendation relevance,
not prediction accuracy.

The evaluation covers one student and uses retrospective offering
information and same-semester peer evidence.

## Evaluation Artifacts

- `evaluate-batch.mjs`
- `evaluation-results.json`
- `evaluation-results.csv`
- `plot-evaluation.py`
- `docs/udpa_evaluation_metrics.png`
- `external-test-cases.md`

---

# Error Handling

The frontend expects API failures to return an appropriate non-success HTTP status and a useful JSON message where possible.

Example:

```json
{
  "message": "Unable to generate a valid plan."
}
```

The backend should reject invalid or unsupported requests rather than silently substituting fictional frontend data.

---

# Security

The OpenAI API key is stored only on the backend through:

```text
OPENAI_API_KEY
```

The local development key is loaded from `.env`.

The AWS deployment uses an Elastic Beanstalk environment property.

Secrets must never be stored in frontend JavaScript or committed to Git.

The following files should remain excluded from source control:

```text
.env
udpa.db
node_modules/
temporary AWS deployment bundles
```

---

# Project Boundaries

UDPA is a university project prototype.

The current API does not provide:

- real institutional authentication;
- real York University enrolment;
- official York University degree auditing;
- real institutional course withdrawal;
- individual authenticated student workspaces;
- production payment or identity systems;
- guaranteed production-grade database durability;
- authoritative academic advising.

All enrolment actions are simulated.
Simulated course dropping and semester resetting are supported.

The current API operates on a single shared demonstration workspace. Changes to saved plans and enrolment records therefore affect all visitors using the same deployment.

Course availability is simulated rather than managed through a live institutional seat allocation system.

The system is intended to demonstrate an agentic AI workflow combining historical academic data, deterministic validation, persistence, and cloud deployment.