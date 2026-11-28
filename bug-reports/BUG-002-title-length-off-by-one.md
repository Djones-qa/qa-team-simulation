# BUG-002 Title of 101 characters is accepted

| Field | Value |
| --- | --- |
| Status | Confirmed |
| Severity | Medium |
| Priority | P2 |
| Component | `POST /tasks`, `PATCH /tasks/:id` validation |
| Requirement | REQ-001 (and REQ-004, which reuses its title rules) |
| Found in | TaskBoard API, release candidate 1, test environment |
| Found by | Darrius Jones, sprint 14 |
| Test case | TC-005 (boundary pair with TC-004) |

## Summary
The maximum title length is enforced as 101 instead of 100, an off-by-one in the upper boundary check.

## Steps to reproduce
1. `POST /tasks` as alice with a title of exactly 101 `x` characters.

## Expected result
`400 { "error": "validation_error" }` (REQ-001: 1 to 100 characters).

## Actual result
`201 Created`; the 101 character title is stored.

## Evidence
`[TC-004]` (100 characters, accepted) passes; `[TC-005]` (101 characters) fails against this build. Known-bug marker applied.

## Impact
Data longer than the contract allows can reach clients and storage that assume 100. Low user harm today, but it breaks the documented contract.

## Suggested fix
Change the comparison to `<= 100`. Both `POST` and `PATCH` share the check.

## Verification
`npm run test:fixed`; remove the `knownBug` marker from `[TC-005]`.
