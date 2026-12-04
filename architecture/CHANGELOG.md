# Architecture changelog

Newest first. One line per change: date, what changed, why.

- **2026-12-04**: Automatic priority: tasks get a computed `effectivePriority` that rises near the deadline (table in api.md); the UI shows it with a "↑ auto" tag. Dashboard stats gain `overdueTasks`; dashboard gets an Overdue card (links to the filtered task list) and a 7-day "tasks assigned by status" chart. `npm test`: 49 checks.

- **2026-12-04**: Polish wave, reviewed by 4 reviewers and fixed. Added `PATCH /auth/password` (wrong current password → 400, not 401, because the frontend logs out on any 401) and a login limiter: 5 failures per IP+email in 15 min → 429; the attempt is counted before the first `await`, so parallel guesses can't slip through. `trust proxy` is on in production only. Admin can set a task status again via `PUT /tasks/:id`; the `reviewStatus` rule keeps both fields consistent (see api.md). Phone needs 7+ digits. Frontend: phone-width header, native dialogs return focus to the opener, task edit sends `status` only if changed. `npm test`: 42 checks.
- **Known limits (left on purpose)**: old tokens stay valid after a password change (up to 7 days); login timing differs slightly for unknown emails; no security headers (`helmet`); limiter is in memory (one instance).

- **2026-12-04**: Clean-up. Inactive users' existing tokens are rejected (401). Admin task edit can no longer set `status` (keeps it in sync with `reviewStatus`). Intern edit can clear phone/department. JWT carries only the user id. `assignedTo` must be a string id. Index on tasks `{ assignedTo, deadline }`. `seed.js` refuses to run with `NODE_ENV=production`. `npm test` now 26 checks.
- **2026-12-04**: API port 5000 → 5050 (macOS AirPlay Receiver occupies 5000 and answers 403). Added `npm test` (server/test/e2e.sh, 25 API checks).
- **2026-12-04**: Prototype built. Intern route renamed `PATCH /tasks/:id/status` → `/tasks/:id/start` (it only does one thing). Dashboard also returns `inProgressTasks` and `awaitingReview`. Interns marked inactive cannot log in. Added Overdue badge, task filters, intern search.
- **2026-12-04**: Initial architecture: MERN (React + Tailwind, Express, MongoDB Atlas), JWT auth with admin/intern roles, 2 collections (users, tasks), submission stored inside the task, deploy on Vercel + Render + Atlas.
