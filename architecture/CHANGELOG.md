# Architecture changelog

Newest first. One line per change: date, what changed, why.

- **2026-12-04**: Clean-up. Inactive users' existing tokens are rejected (401). Admin task edit can no longer set `status` (keeps it in sync with `reviewStatus`). Intern edit can clear phone/department. JWT carries only the user id. `assignedTo` must be a string id. Index on tasks `{ assignedTo, deadline }`. `seed.js` refuses to run with `NODE_ENV=production`. `npm test` now 26 checks.
- **2026-12-04**: API port 5000 → 5050 (macOS AirPlay Receiver occupies 5000 and answers 403). Added `npm test` (server/test/e2e.sh, 25 API checks).
- **2026-12-04**: Prototype built. Intern route renamed `PATCH /tasks/:id/status` → `/tasks/:id/start` (it only does one thing). Dashboard also returns `inProgressTasks` and `awaitingReview`. Interns marked inactive cannot log in. Added Overdue badge, task filters, intern search.
- **2026-12-04**: Initial architecture: MERN (React + Tailwind, Express, MongoDB Atlas), JWT auth with admin/intern roles, 2 collections (users, tasks), submission stored inside the task, deploy on Vercel + Render + Atlas.
