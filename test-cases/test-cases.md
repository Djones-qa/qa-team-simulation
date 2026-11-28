# Test Cases: TaskBoard API v1

Format per case: `Covers` (requirement), `Automated` (yes/no), priority, preconditions, steps, expected result.
Automated cases appear in `api-tests/` with the case id in brackets in the test name, for example `[TC-005]`.
Users: alice (`token-alice`), bob (`token-bob`).

### TC-001 Create a task with a valid title
- Covers: REQ-001
- Automated: yes
- Priority: P1
- Steps: `POST /tasks` as alice with `{ "title": "Write test plan" }`.
- Expected: `201`; body has `id`, `title` = "Write test plan", `status` = `todo`, `owner` = `alice`, `createdAt`.

### TC-002 Title is trimmed
- Covers: REQ-001
- Automated: yes
- Priority: P2
- Steps: `POST /tasks` with `{ "title": "  padded  " }`.
- Expected: `201`; `title` = "padded".

### TC-003 Empty or whitespace-only title is rejected
- Covers: REQ-001
- Automated: yes
- Priority: P1
- Steps: `POST /tasks` with `""` and with `"   "`.
- Expected: `400`, `error` = `validation_error`.

### TC-004 Title of exactly 100 characters is accepted (boundary)
- Covers: REQ-001
- Automated: yes
- Priority: P1
- Steps: `POST /tasks` with a 100 character title.
- Expected: `201`.

### TC-005 Title of 101 characters is rejected (boundary)
- Covers: REQ-001
- Automated: yes
- Priority: P1
- Steps: `POST /tasks` with a 101 character title.
- Expected: `400`, `error` = `validation_error`.
- Known defect: BUG-002.

### TC-006 Missing or non-string title is rejected
- Covers: REQ-001
- Automated: yes
- Priority: P2
- Steps: `POST /tasks` with `{}`, `{ "title": 42 }`, `{ "title": null }`.
- Expected: `400` for each.

### TC-007 List returns only the caller's tasks, newest first
- Covers: REQ-002
- Automated: yes
- Priority: P1
- Steps: alice creates A then B; bob creates C. alice calls `GET /tasks`.
- Expected: items contain B then A and not C.

### TC-008 Filter by status
- Covers: REQ-002
- Automated: yes
- Priority: P2
- Steps: create two tasks, move one to `in_progress`, call `GET /tasks?status=in_progress`.
- Expected: only the moved task is returned.

### TC-009 Unknown status filter is rejected
- Covers: REQ-002
- Automated: yes
- Priority: P3
- Steps: `GET /tasks?status=blocked`.
- Expected: `400`.

### TC-010 Default page size is 10 and `total` ignores pagination
- Covers: REQ-002
- Automated: yes
- Priority: P1
- Steps: create 12 tasks, `GET /tasks`.
- Expected: 10 items, `total` = 12.

### TC-011 Page size is capped at 50 (boundary)
- Covers: REQ-002
- Automated: yes
- Priority: P1
- Steps: create 55 tasks, `GET /tasks?limit=1000`.
- Expected: 50 items, `total` = 55.
- Known defect: BUG-003.

### TC-012 Offset beyond total returns an empty page
- Covers: REQ-002
- Automated: yes
- Priority: P3
- Steps: create 2 tasks, `GET /tasks?offset=5`.
- Expected: `200`, empty `items`, `total` = 2.

### TC-013 Read own task
- Covers: REQ-003
- Automated: yes
- Priority: P1
- Steps: create a task, `GET /tasks/:id`.
- Expected: `200`, same task.

### TC-014 Read unknown task
- Covers: REQ-003
- Automated: yes
- Priority: P2
- Steps: `GET /tasks/does-not-exist`.
- Expected: `404`.

### TC-015 Update title
- Covers: REQ-004
- Automated: yes
- Priority: P2
- Steps: `PATCH /tasks/:id` with `{ "title": "New" }`, then an empty title.
- Expected: `200` with new title, then `400`.

### TC-016 Valid status transitions
- Covers: REQ-004
- Automated: yes
- Priority: P1
- Steps: `todo -> in_progress -> todo -> in_progress -> done`.
- Expected: `200` at every step.

### TC-017 Skipping a state is rejected
- Covers: REQ-004
- Automated: yes
- Priority: P1
- Steps: new task, `PATCH` status `done`.
- Expected: `409`, `error` = `invalid_transition`.

### TC-018 `done` is terminal
- Covers: REQ-004
- Automated: yes
- Priority: P1
- Steps: move a task to `done`, then `PATCH` status `todo` and `in_progress`.
- Expected: `409` both times.

### TC-019 Delete a task
- Covers: REQ-005
- Automated: yes
- Priority: P1
- Steps: create, `DELETE`, then `GET`.
- Expected: `204`, then `404`.

### TC-020 Delete an unknown task
- Covers: REQ-005
- Automated: yes
- Priority: P3
- Steps: `DELETE /tasks/does-not-exist`.
- Expected: `404`.

### TC-021 Authentication is required on every endpoint
- Covers: REQ-006
- Automated: yes
- Priority: P1
- Steps: call each method and route with no token, a malformed header and an unknown token.
- Expected: `401` with `WWW-Authenticate: Bearer`.

### TC-022 Cannot read another user's task
- Covers: REQ-007
- Automated: yes
- Priority: P1
- Steps: alice creates a task, bob calls `GET /tasks/:id`.
- Expected: `404`, same body as an unknown id.
- Known defect: BUG-001.

### TC-023 Cannot modify or delete another user's task
- Covers: REQ-007
- Automated: yes
- Priority: P1
- Steps: alice creates a task, bob calls `PATCH` and `DELETE` on it, alice reads it.
- Expected: `404` for bob; alice's task is unchanged.

### TC-024 Malformed JSON and unknown routes
- Covers: REQ-008
- Automated: yes
- Priority: P2
- Steps: `POST /tasks` with body `{bad`; `GET /nope`.
- Expected: `400` `invalid_json`; `404`.

### TC-025 Exploratory: PATCH with unusual payloads
- Covers: REQ-004
- Automated: no
- Priority: P2
- Steps: follow the charter in the test plan (empty object, unknown fields, wrong types, very large body).
- Expected: no `500` responses, no state corruption. Findings are logged as bug reports.
