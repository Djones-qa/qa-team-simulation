# BUG-001 Any signed-in user can read another user's task by id

| Field | Value |
| --- | --- |
| Status | Confirmed |
| Severity | **Critical** (broken access control, OWASP API1: Broken Object Level Authorization) |
| Priority | P1, blocks release |
| Component | `GET /tasks/:id` |
| Requirement | REQ-007 |
| Found in | TaskBoard API, release candidate 1, test environment |
| Found by | Darrius Jones, sprint 14 |
| Test case | TC-022 |

## Summary
`GET /tasks/:id` returns a task to any authenticated user, not only its owner. `PATCH` and `DELETE` enforce ownership correctly, so the owner check is missing only on the read path.

## Steps to reproduce
1. As alice (`token-alice`): `POST /tasks` with `{ "title": "private" }`. Note the returned `id`.
2. As bob (`token-bob`): `GET /tasks/<id from step 1>`.

## Expected result
`404 { "error": "not_found" }`, identical to the response for a task that does not exist (REQ-007).

## Actual result
`200` with alice's full task, including `owner: "alice"`.

## Evidence
Automated case `[TC-022]` in `api-tests/tasks.spec.ts`. It is marked as a known bug while this defect is open.

## Impact
Task titles are personal data. Task ids are random UUIDs, which limits guessing, but any leaked or logged id exposes the task to every user. This is a data-protection issue.

## Suggested fix
Apply the same owner check to `GET` as to `PATCH` and `DELETE`, and return `404` (not `403`) so ids cannot be probed.

## Verification
Run `npm run test:fixed`. `[TC-022]` must pass as a normal test, then remove the `knownBug` marker.
