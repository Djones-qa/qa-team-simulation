# BUG-003 `limit` above 50 is honoured, so the page size is unbounded

| Field | Value |
| --- | --- |
| Status | Confirmed |
| Severity | Medium |
| Priority | P2 |
| Component | `GET /tasks` pagination |
| Requirement | REQ-002 |
| Found in | TaskBoard API, release candidate 1, test environment |
| Found by | Darrius Jones, sprint 14 |
| Test case | TC-011 |

## Summary
`GET /tasks?limit=1000` returns up to 1000 items. REQ-002 sets a maximum page size of 50.

## Steps to reproduce
1. As alice, create 57 tasks.
2. `GET /tasks?limit=1000`.

## Expected result
`200` with 50 items and `total` = 57.

## Actual result
`200` with all 57 items.

## Evidence
Automated case `[TC-011]`. The default page size (TC-010) and offset handling (TC-012) behave correctly.

## Impact
A client can request an arbitrarily large response, which raises latency and memory use for every other user as lists grow.

## Suggested fix
Clamp `limit` to `min(limit, 50)` before slicing.

## Verification
`npm run test:fixed`; remove the `knownBug` marker from `[TC-011]`.
