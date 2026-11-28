# Test Plan: TaskBoard API v1

| Field | Value |
| --- | --- |
| Document ID | TP-001 |
| Author | Darrius Jones (QA) |
| Sprint | 14 |
| Related requirements | `requirements/requirements.md` (REQ-001 to REQ-008) |

## 1. Objective
Confirm the TaskBoard API meets REQ-001 to REQ-008 and is safe to release, with particular attention to data isolation and input validation.

## 2. Scope
**In scope:** all `/tasks` endpoints, authentication, validation, status transitions, pagination.
**Out of scope:** UI, performance and load, task sharing, due dates (not in v1).

## 3. Test approach
| Level | Technique | Where |
| --- | --- | --- |
| Requirement review | Static review for gaps and ambiguity | `requirements/` |
| Functional API | Black-box tests per requirement, positive and negative | `api-tests/` |
| Boundary | Title 100 and 101 characters; page size 10 and 50; offset beyond total | `api-tests/` |
| Security | Authentication and cross-user access (IDOR) | `api-tests/` |
| State | Status transition matrix | `api-tests/` |
| Exploratory | 60 minute session per release candidate, charter in section 8 | manual |

## 4. Test design
Cases live in `test-cases/test-cases.md`. Each case names the requirement it covers (`Covers: REQ-xxx`) and whether it is automated. `npm run trace` checks that every requirement has a case and every automated case has a test.

## 5. Environments and data
- Reference implementation started in-process on a random port by the test suite.
- Two seeded users: `alice` (`token-alice`) and `bob` (`token-bob`). Tokens are test fixtures, not secrets.
- Each test creates its own tasks, so tests do not depend on each other. Pagination cases run on a dedicated server instance so counts are exact.

## 6. Entry and exit criteria
**Entry:** requirements approved, build deployed to the test environment, smoke test (create then read a task) passes.
**Exit:**
- 100% of requirements have at least one executed case.
- All automated cases pass, except defects with an open bug report and a documented waiver.
- No open Critical or High defects.
- Traceability check passes.

## 7. Risks
| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Cross-user data exposure | Medium | Critical | Dedicated isolation cases, run on every build |
| Validation boundary off-by-one | Medium | Medium | Explicit boundary pairs (TC-004 and TC-005) |
| Unbounded list response | Medium | Medium | Page-size cap case (TC-011) |
| Requirements change mid-sprint | Low | Medium | Traceability shows affected cases |

## 8. Exploratory charter
Explore PATCH with unusual payloads (empty object, unknown fields, wrong types, very large body) to discover validation gaps, using two accounts. Timebox 60 minutes. Record findings as bug reports. Tracked as TC-025.

## 9. Defect management
- Reports in `bug-reports/` using `TEMPLATE.md`.
- Severity: Critical (security or data loss), High (core flow broken), Medium (wrong behaviour with workaround), Low (cosmetic).
- Automated tests for an open defect are marked `knownBug`, so the suite stays green and turns red if the defect is fixed without the marker being removed. `npm run test:fixed` runs the same tests against the corrected build.

## 10. Deliverables
Test plan, test cases, automated suite, bug reports, traceability matrix, test summary (below).

## 11. Test summary (release candidate 1)
| Metric | Result |
| --- | --- |
| Cases designed | 25 |
| Cases automated | 24 (43 test executions including parameterised cases) |
| Cases manual | 1 (TC-025, exploratory) |
| Requirements covered | 8 of 8 |
| Defects found | 3 (1 Critical, 2 Medium) |
| Release recommendation | **No-go** until BUG-001 (Critical) is fixed |
