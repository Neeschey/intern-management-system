# Intern Management System — Qubenix AI

A full-stack app where admins manage interns, assign tasks and review submissions, and interns submit their work.

**Stack:** React (Vite) + Tailwind CSS · Node.js + Express · MongoDB + Mongoose · JWT auth

**Live demo:** https://fomo-interns.vercel.app (use the "Try as admin" / "Try as intern" buttons on the login page)
API: https://intern-management-system-iota.vercel.app/api/health

Architecture and design notes: [architecture/](architecture/README.md)

![Login page](docs/screenshots/login.jpg)

| Admin dashboard | Admin dashboard (dark mode) |
|---|---|
| ![Admin dashboard](docs/screenshots/dashboard-light.png) | ![Admin dashboard in dark mode](docs/screenshots/dashboard-dark.png) |
| **Tasks (admin)** | **My tasks (intern)** |
| ![Admin task list with filters and review](docs/screenshots/tasks.png) | ![Intern task list with submission](docs/screenshots/intern.png) |

## Features
- Admin and intern login (JWT), with role-protected pages and API routes
- Intern CRUD: name, email, phone, department, joining date, active/inactive
- Tasks: assign to an intern, deadline, priority, status (Pending / In Progress / Completed), filters, overdue badge
- Interns start tasks and submit a description, GitHub URL or document link
- Admins approve (→ Completed) or reject with feedback (→ back to In Progress)
- Change own password; login limited to 5 failed attempts per 15 minutes (429)
- Admin can also set a task's status directly; the review state stays consistent
- Dashboard: total/active interns, total/completed/pending/in-progress tasks, submissions awaiting review, overdue tasks, today's goals (tasks due today and how many are done), workload per intern, and a 7-day chart of tasks assigned by status
- Light and dark mode
- Priority rises automatically as a deadline approaches (never lowers the admin's choice)

## Run locally

Needs Node.js 20+ and MongoDB (local, or a MongoDB Atlas connection string).

```bash
# 1. Backend
cd server
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm install
npm run seed              # demo data (wipes the database!)
npm run dev               # http://localhost:5050

# 2. Frontend (new terminal)
cd client
npm install
npm run dev               # http://localhost:5173
```

### Demo logins (live demo, or locally after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@qubenix.ai | admin123 |
| Intern | aarav@qubenix.ai | intern123 |
| Intern | priya@qubenix.ai | intern123 |

## Deploy (free, no card needed)
Two Vercel projects from this one repo (website and API) plus a free MongoDB Atlas database.

1. **Database, MongoDB Atlas:** create a free M0 cluster and a database user. Under Network Access add `0.0.0.0/0` (Vercel's addresses change). Copy the connection string and add the database name: `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/intern-ms`.
2. **API, Vercel:** Add New → Project → this repo, **Root Directory** `server`, framework preset **Other**. Environment variables: `MONGO_URI` (the Atlas string), `JWT_SECRET` (a long random string, e.g. `openssl rand -hex 32`), `CLIENT_URL` (fill in after step 3). [server/api/index.js](server/api/index.js) serves the Express app as one function; [server/vercel.json](server/vercel.json) sends every path to it. Check `https://<api>.vercel.app/api/health` shows `{"ok":true}`.
3. **Website, Vercel:** Add New → Project → the same repo again, **Root Directory** `client`. Environment variables: `VITE_API_URL=https://<api>.vercel.app/api`, and `VITE_DEMO_LOGINS=true` to show the "Try as admin / intern" buttons. [client/vercel.json](client/vercel.json) makes page refreshes work.
4. Back in the API project, set `CLIENT_URL` to the website URL (no trailing slash) and redeploy it (Deployments → ⋯ → Redeploy).
5. **Demo data:** from your laptop, run `cd server && MONGO_URI='<atlas string>' npm run seed`. (The seed refuses to run when `NODE_ENV=production`.)

Every push to `main` redeploys both projects.

## Tests
`cd server && npm run seed && npm test` runs 53 API checks against the running server (roles, validation, lifecycle, password change, login limiter). The seed wipes the database.

## Known limits
Old login tokens stay valid for up to 7 days after a password change. The login limiter is in memory (resets on restart; on Vercel each warm instance counts on its own). No `helmet` security headers yet.

## API
See [architecture/api.md](architecture/api.md).
