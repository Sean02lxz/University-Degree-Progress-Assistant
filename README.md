# University Degree Progress Assistant (UDPA)

**ITEC 4020 – Fall 2026**

**Team Members**

- Xiaozhan Liu – 220803748
- Jason Wu – 219977438
- Yuki Ni – 223279607

## Overview

The **University Degree Progress Assistant (UDPA)** is an AI-assisted academic planning system that helps a university student review degree progress, explore eligible courses, build a semester plan, and review simulated enrolment or waitlist actions.

The project integrates:

- a responsive HTML/CSS/JavaScript frontend;
- a Node.js and Express backend;
- a SQLite database;
- the DORIS educational dataset;
- an AI planning agent using tool/function calling;
- deterministic validation of AI-generated plans;
- AWS Elastic Beanstalk deployment.

The system is designed so that the AI proposes plans, while deterministic application logic verifies academic and operational constraints before a recommendation is accepted.

---

## Current Demonstration Scenario

The current demonstration uses an anonymized DORIS student:

- **Student ID:** 150
- **Education level:** Undergraduate
- **Major:** Computer Science and Technology
- **Enrollment year:** 2016
- **Historical snapshot:** End of 2017-18 Semester 3
- **Planning term:** 2018-19 Semester 1

At the snapshot:

- **77.5 credits completed**
- **140-credit simulated degree target**
- **62.5 credits remaining**

Future course selections after the snapshot are excluded from the planning agent and are used separately for historical evaluation.

---

## Technology Stack

### Frontend

- HTML
- CSS
- Vanilla JavaScript

The frontend includes:

- Overview
- Degree Requirements
- Course Explorer
- Semester Planner
- Planning Assistant
- Evaluation

### Backend

- Node.js 22
- Express
- SQLite
- `better-sqlite3`

### AI

The planning assistant uses an OpenAI model through backend tool/function calling.

The agent can access controlled tools for:

- student profile information;
- degree progress;
- eligible planning courses;
- course availability.

AI-generated plans are passed through deterministic validation before being returned to the user.

### Deployment

The application is deployed using **AWS Elastic Beanstalk** on:

- Node.js 22
- Amazon Linux 2023
- Single EC2 instance
- nginx proxy

The deployment includes the frontend, Express backend, SQLite database, DORIS-derived data, and AI integration.

---

## DORIS Dataset

The project uses the DORIS dataset as its primary academic data source.

Imported source files include:

- `StudentInformationTable.xlsx`
- `CourseInformationTable.xlsx`
- `CourseSelectionTable.xlsx`

The local database contains approximately:

- **4,568 students**
- **5,591 courses**
- **208,941 imported course-selection records**

Eight source course-selection records with missing required identifiers were skipped during import.

### Dataset Source and Attribution

The DORIS dataset used in this project was obtained from the supporting materials of:

Ma, Y., Ouyang, R., Long, X., Gao, Z., Lai, T., & Fan, C. (2023). DORIS: Personalized course recommendation system based on deep learning. PLOS ONE, 18(6), e0284687.

- [Original research publication](https://doi.org/10.1371/journal.pone.0284687)
- [Original dataset (S2)](https://doi.org/10.1371/journal.pone.0284687.s002)
- [Creative Commons Attribution 4.0 License](https://creativecommons.org/licenses/by/4.0/)

The original dataset files are retained in `data/doris/`. UDPA independently processes these records to construct academic snapshots, derive prerequisite relationships, model degree requirements, and simulate operational enrolment information.

We acknowledge the original authors and Peking University for making this research dataset available.

### Course Completion Rule

For this project:

- score **60 or above** = passed / credit earned;
- score **below 60** = failed;
- missing score = unknown and not counted as completed credit.

Repeated courses count toward completed credit once after a successful pass.

---

## Real vs. Simulated Data

The project intentionally separates historical DORIS data from operational values that are not available in the dataset.

### DORIS-backed data

The following are derived from the DORIS dataset:

- students;
- majors;
- historical course selections;
- historical scores;
- course information;
- course types;
- historical course offerings;
- course prerequisite text;
- peer course-selection patterns.

### UDPA-simulated data

DORIS does not provide all information required for a live planning and enrolment system.

The following values are therefore simulated:

- course capacities;
- remaining seats;
- meeting days;
- meeting times;
- hard prerequisite enforcement;
- degree requirement credit targets.

Simulated values are deterministic where appropriate so that repeated system runs remain consistent.

---

## Degree Requirement Model

A simulated **140-credit degree model** was derived from comparable Computer Science and Technology students in the DORIS cohort.

The current requirement model is:

| Requirement Area | Target Credits |
|---|---:|
| Required major | 60 |
| School-wide compulsory | 24 |
| Restricted | 15 |
| General elective | 15 |
| Other electives | 26 |
| **Total** | **140** |

These targets are not presented as official university degree requirements. They are a project model derived from historical DORIS cohort patterns.

---

## Prerequisite Model

DORIS contains natural-language prerequisite information but does not provide a complete machine-readable hard-prerequisite graph.

UDPA therefore performs conservative prerequisite extraction.

Only high-confidence prerequisite relationships are converted into simulated hard rules.

The current database contains **218 high-confidence prerequisite relationships** derived from DORIS prerequisite text.

Each derived relationship records:

- target course;
- required course;
- original DORIS prerequisite text;
- derivation method;
- source.

Ambiguous prerequisite text remains advisory rather than being enforced as a hard restriction.

---

## Course Recommendation Logic

For the current Student 150 scenario, planning candidates are derived from comparable students who:

- share the same major;
- entered in the same enrollment year;
- selected courses during the target planning semester.

Courses are ranked using information including:

- remaining degree requirement gaps;
- peer selection frequency;
- course availability;
- prerequisite eligibility;
- previous course completion.

The current curated planning pool contains approximately **27 relevant candidate courses** for the demonstration scenario.

---

## AI Planning Workflow

The planning process follows this general sequence:

1. User selects planning preferences.
2. The AI agent retrieves degree progress.
3. The agent retrieves eligible courses.
4. The agent checks course availability.
5. The agent proposes a set of course codes.
6. The backend validates the proposed plan.
7. Invalid recommendations are rejected.
8. Valid recommendations are shown to the user.
9. The user may choose whether to use the proposed plan.

The AI does not directly control authoritative academic validation.

---

## Plan Validation

Generated plans are checked for:

- valid course identifiers;
- course eligibility;
- duplicate recommendations;
- credit-limit compliance;
- simulated-hard prerequisites;
- seat availability when `openOnly` is enabled.

The semester planner and enrolment workflow therefore use deterministic application rules in addition to AI reasoning.

---

## Enrolment Workflow

After selecting a plan, the user may request proposed enrolment actions.

The AI can recommend:

- `enrolled`
- `waitlisted`

The backend validates the recommendation against simulated course availability before the user can approve it.

Approved actions are stored in SQLite and persist between page refreshes and server restarts.

No real university enrolment occurs.

---
### Course Dropping and Semester Reset

Users can manage their recorded semester selections through two additional actions:

- **Drop Course:** Remove an individual course from the semester plan and cancel its recorded enrolment or waitlist action.
- **Reset Semester:** Clear the entire semester plan and all recorded enrolment and waitlist actions, allowing the user to start planning again.

Both actions require user confirmation before execution.

Changes are recorded in SQLite and reflected in the frontend without requiring a page refresh.

Historical DORIS coursework, completed credits, and degree progress remain unaffected.

These features also support repeated demonstration and testing scenarios without requiring manual database modifications.

## Running the Project Locally

### Requirements

- Node.js 22
- npm
- OpenAI API key

Install dependencies:

```sh
npm install
```

On Windows PowerShell, if script execution blocks `npm.ps1`, use:

```powershell
npm.cmd install
```

Create a local `.env` file:

```text
OPENAI_API_KEY=your_api_key_here
```

The `.env` file must not be committed to GitHub.

A populated `udpa.db` database is also required for the current demonstration scenario.

Start the application:

```sh
npm start
```

or on Windows:

```powershell
npm.cmd start
```

Then open:

```text
http://localhost:3000
```

---

## Database Setup

The repository includes scripts used to rebuild the DORIS-backed database, including:

- `import-doris.mjs`
- `import-doris-courses.mjs`
- `import-course-selections.mjs`
- `import-prerequisite-rules.mjs`
- `setup-demo-scenario.mjs`
- `setup-course-offerings.mjs`
- `setup-degree-model.mjs`

The generated `udpa.db` file is intentionally excluded from Git.

---

## AWS Deployment

The application has been successfully deployed to AWS Elastic Beanstalk.

The deployment verifies an end-to-end cloud workflow:

```text
Browser
→ AWS-hosted frontend
→ Express backend
→ SQLite / DORIS data
→ OpenAI planning agent
→ deterministic validation
→ enrolment action
→ SQLite persistence
```

The current Elastic Beanstalk environment uses HTTP for the course demonstration. HTTPS and production-grade persistent database infrastructure are outside the current project scope.

---

## Evaluation

UDPA was evaluated using a frozen automated evaluation conducted
on December 4, 2026, containing:

- **32 AI planning scenarios**
- **111 total course recommendations**
- **97 OpenAI API calls**

### Experimental Design

The evaluation uses a full factorial testing design covering
every combination of:

- 4 planning interests: Balanced, Data, Software, and Web;
- 4 maximum credit limits: 6, 9, 12, and 15;
- 2 availability preferences: open seats only or waitlist allowed.

This produces 4 x 4 x 2 = 32 distinct planning scenarios.

### Frozen Evaluation Metrics

| Metric | Result |
|---|---:|
| Successful Requests | 32/32 |
| Request Success Rate | **100%** |
| Valid Plan Rate | **100%** |
| Nonempty Valid Plan Rate | **100%** |
| Credit Limit Compliance | **100%** |
| Eligibility Compliance | **100%** |
| Open-Seat Constraint Compliance | **100%** |
| Prerequisite Compliance | **100%** |
| Open-Seat Recommendation Rate | 99.10% |
| Precision@3 | 33.33% |
| Recall@3 | 12.50% |
| Historical Selection Overlap | 31.53% |
| Passed Future-Course Overlap | 21.62% |
| Mean Latency | 5,545.89 ms |
| Median Latency | 5,338.26 ms |
| P95 Latency | 8,430.03 ms |
| Estimated Cost per 100 Requests | $0.081019 USD |

### Evaluation Chart

![UDPA AI Planning Evaluation](docs/udpa_evaluation_metrics.png)

### Historical Ground Truth

The recommendation evaluation uses Student 150's actual course
selections from the target semester as historical relevance labels.

- Historical course selections: 8
- Subsequently passed courses: 5
- Eligible planning candidates: 27
- Historical selections within the candidate pool: 4

Precision@3 measures historical matches within the first three
returned recommendation positions, divided by three.

Recall@3 measures historical matches within the first three
positions, divided by the eight historical course-selection labels.

The returned recommendation order is used as a ranking convention.
Unfilled positions count as non-matches.

Because only four historical selections are within the candidate
pool, and the ranking cutoff is three, the theoretical maximum
Recall@3 is 37.5%.

Historical relevance metrics should not be interpreted as prediction
accuracy or proof of academic optimality.

### Operational Performance

The evaluation recorded:

| API Usage Metric | Result |
|---|---:|
| Total API calls | 97 |
| Input tokens | 261,367 |
| Cached input tokens | 121,496 |
| Output tokens | 14,997 |
| Total tokens | 276,364 |
| Estimated total evaluation cost | $0.02592606 USD |
| Estimated cost per 100 requests | $0.081019 USD |

Token consumption is measured across all planning-agent API calls,
including intermediate tool-calling rounds.

Cost estimates use measured token consumption and the model pricing
recorded in the evaluation results. They are not billing invoices.

Latency includes local planning-agent execution and deterministic
evaluation checks, excluding AWS network latency and browser rendering.

### Evaluation Limitations

The evaluation covers 32 distinct planning requests for one
demonstration student rather than 32 independent students.

Student 150's target-semester selections are excluded from direct
peer-selection calculations, and future coursework is excluded
from the student's historical academic snapshot.

However, the system uses retrospective course-offering information
and same-semester peer evidence. Indirect influence through derived
offering statistics and the degree model has not been fully ruled out.

Multiple valid academic plans may exist without reproducing the
student's historical course selections.

The reported results represent one frozen evaluation run and do
not guarantee identical performance in subsequent requests.

### Evaluation Artifacts

- `evaluate-batch.mjs`
- `evaluation-results.json`
- `evaluation-results.csv`
- `plot-evaluation.py`
- `docs/udpa_evaluation_metrics.png`
- `external-test-cases.md`

The evaluation chart can be regenerated from the frozen results
without making additional AI requests:

```sh
python plot-evaluation.py
```

---

## External Testing

The external testing document contains:

- **32 AI planning test scenarios**
- **18 functional application test cases**

These are provided in:

`external-test-cases.md`

Independent evaluators can test recommendation validity,
credit-limit compliance, availability constraints, usability,
enrolment actions, persistence, course dropping, and semester
resetting.

External testing results are recorded separately from the frozen
automated AI evaluation.

Functional tests that have not been performed must be marked
Not Tested rather than reported as successful.

AI recommendations may vary between runs. External testing focuses
primarily on constraint compliance rather than reproduction of an
exact course list.


---

## Important Limitations

UDPA is an academic prototype.

It does not:

- access an official university student information system;
- perform real course enrolment;
- use official York University degree requirements;
- provide authoritative academic advising;
- guarantee future course availability;
- treat historical student behavior as an optimal academic plan.

Operational fields and degree rules that are absent from DORIS are transparently simulated for the project.

The current deployment uses a single shared demonstration workspace rather than individual authenticated user accounts. Therefore, dropping courses or resetting the semester affects the shared demonstration state.

Course availability is simulated and does not represent a live university seat allocation system.
---

## Security

Secrets such as the OpenAI API key remain on the backend and must not be committed to GitHub.

The following should remain excluded from Git:

- `.env`
- `udpa.db`
- `node_modules/`
- temporary deployment bundles

---

## AI Assistance Disclosure

AI tools were used during development for activities including debugging, architecture discussion, documentation, and project refinement.

The development team is responsible for reviewing, understanding, testing, validating, and presenting the final implementation.

The project evaluation uses recorded system outputs and deterministic validation rather than treating AI-generated claims as evidence of correctness.