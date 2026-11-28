# Requirements: TaskBoard API v1

Product owner: Priya (simulated). Status: approved for sprint 14.
The TaskBoard API lets signed-in users manage a personal list of tasks.

## REQ-001 Create a task
- `POST /tasks` with JSON `{ "title": string }`.
- Title is required, trimmed, 1 to 100 characters.
- Success returns `201` with the task: `id`, `title`, `status` = `todo`, `owner`, `createdAt`.
- Invalid title returns `400` with `{ "error": "validation_error" }`.

## REQ-002 List tasks
- `GET /tasks` returns only the caller's tasks, newest first.
- Optional `status` filter (`todo`, `in_progress`, `done`). An unknown status returns `400`.
- Pagination: `limit` (default 10, **maximum 50**) and `offset` (default 0).
- Response: `{ "items": [...], "total": number }`, where `total` ignores pagination.

## REQ-003 Read a task
- `GET /tasks/:id` returns the task with `200`.
- An unknown id returns `404`.

## REQ-004 Update a task
- `PATCH /tasks/:id` accepts `title` and/or `status`.
- Allowed status transitions: `todo -> in_progress`, `in_progress -> todo`, `in_progress -> done`.
- `done` is terminal. Any other transition returns `409` with `{ "error": "invalid_transition" }`.
- Title rules from REQ-001 apply.

## REQ-005 Delete a task
- `DELETE /tasks/:id` returns `204`. A later `GET` returns `404`.
- Deleting an unknown id returns `404`.

## REQ-006 Authentication
- Every endpoint requires `Authorization: Bearer <token>`.
- Missing or invalid token returns `401` with a `WWW-Authenticate: Bearer` header.

## REQ-007 Data isolation
- A user can never read, change or delete another user's task.
- Accessing another user's task must be indistinguishable from a missing task (`404`).

## REQ-008 Malformed requests
- A body that is not valid JSON returns `400` with `{ "error": "invalid_json" }`.
- Unknown routes return `404`.

## Out of scope for v1
Task sharing, due dates, attachments, rate limiting.

## Open questions (resolved in refinement)
| # | Question | Decision |
| --- | --- | --- |
| Q1 | Can a `done` task be reopened? | No, `done` is terminal for v1. |
| Q2 | Is the title unique per user? | No. |
| Q3 | Is deletion soft or hard? | Hard delete. |
