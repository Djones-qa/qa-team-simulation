# qa-team-simulation

A simulated QA team workflow from requirements to release recommendation, run against a small sample service (TaskBoard API) that ships with three seeded defects. Every artifact a QA team produces is here, and they are linked: requirements to test cases to automated tests to bug reports.

![CI](https://github.com/Djones-qa/qa-team-simulation/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)

## The workflow

| Stage | Folder | What is there |
| --- | --- | --- |
| 1. Requirements | [`requirements/`](requirements/requirements.md) | 8 numbered requirements (REQ-001 to REQ-008) with acceptance rules and resolved open questions |
| 2. Test plan | [`test-plans/`](test-plans/test-plan.md) | Scope, approach, environments, entry and exit criteria, risks, exploratory charter, test summary |
| 3. Test cases | [`test-cases/`](test-cases/test-cases.md) | 25 cases (TC-001 to TC-025), each linked to a requirement, with boundary and negative cases |
| 4. Automation | [`automation/`](automation) | The sample service under test and the traceability checker |
| 5. API tests | [`api-tests/`](api-tests) | 43 test executions, each named with its `[TC-xxx]` id |
| 6. Bug reports | [`bug-reports/`](bug-reports) | Three reports and a template |
| 7. CI | [`.github/workflows/`](.github/workflows/ci.yml) | Typecheck, traceability, tests against the defective and fixed builds |

## The seeded defects

| Bug | Severity | Requirement | Found by |
| --- | --- | --- | --- |
| [BUG-001](bug-reports/BUG-001-cross-user-task-read.md) any user can read another user's task | Critical | REQ-007 | TC-022 |
| [BUG-002](bug-reports/BUG-002-title-length-off-by-one.md) 101 character title accepted | Medium | REQ-001 | TC-005 |
| [BUG-003](bug-reports/BUG-003-page-size-not-capped.md) `limit` above 50 honoured | Medium | REQ-002 | TC-011 |

Release recommendation in the test plan: **no-go** until BUG-001 is fixed.

## Known-bug markers

Tests for an open defect use `knownBug("BUG-xxx", ...)` (`api-tests/helpers.ts`):

- `npm test` runs the defective build. These tests are expected to fail, so the suite stays green and the bug stays documented.
- `npm run test:fixed` runs the corrected build (`FIXED=1`). The same tests run as ordinary assertions and must pass.
- If a bug is fixed but the marker is left in, the suite turns red, which forces the cleanup.

## Traceability

`npm run trace` prints a requirement to test case matrix and fails if a requirement has no case, an automated case has no test, a test names an unknown case, or a case points at an unknown requirement. The same check runs inside the test suite.

## Quick start

```bash
npm install
npm run typecheck
npm test            # defective build, known bugs expected to fail
npm run test:fixed  # corrected build, everything passes
npm run trace       # requirements traceability matrix
```

Requires Node 20+. No external services; the sample API starts in-process on a random port.

## Project structure

```
requirements/requirements.md
test-plans/test-plan.md
test-cases/test-cases.md
bug-reports/            BUG-001..003 and TEMPLATE.md
automation/
  sut/server.ts         TaskBoard API with seeded defects (FIXED=1 corrects them)
  traceability.ts       requirement to case to test checker
api-tests/
  tasks.spec.ts         24 automated cases
  traceability.spec.ts  documentation consistency check
  helpers.ts            API client and knownBug helper
.github/workflows/ci.yml
```

## Author

**Darrius Jones**, QA Automation Engineer

- GitHub: [Djones-qa](https://github.com/Djones-qa)
- LinkedIn: [Darrius Jones](https://www.linkedin.com/in/darrius-jones-28226b350/)

## License

Released under the [MIT License](LICENSE).

## Topics

`qa-automation` `test-plan` `test-cases` `bug-reports` `api-testing` `traceability` `requirements` `vitest` `typescript` `qa-portfolio`
