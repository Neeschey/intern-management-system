# Intern Management System — Qubenix AI

A full-stack app where admins manage interns, assign tasks and review submissions, and interns submit their work.

**Stack:** React (Vite) + Tailwind CSS · Node.js + Express · MongoDB + Mongoose · JWT auth

Architecture and design notes: [architecture/](architecture/README.md)

## Features
- Admin and intern login (JWT), with role-protected pages and API routes
- Intern CRUD: name, email, phone, department, joining date, active/inactive
- Tasks: assign to an intern, deadline, priority, status (Pending / In Progress / Completed), filters, overdue badge
- Interns start tasks and submit a description, GitHub URL or document link
- Admins approve (→ Completed) or reject with feedback (→ back to In Progress)
- Change own password; login limited to 5 failed attempts per 15 minutes (429)
- Admin can also set a task's status directly; the review state stays consistent
- Dashboard: total/active interns, total/completed/pending/in-progress tasks, submissions awaiting review, overdue tasks, and a 7-day chart of tasks assigned by status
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

### Demo logins (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@qubenix.ai | admin123 |
| Intern | aarav@qubenix.ai | intern123 |
| Intern | priya@qubenix.ai | intern123 |

## Deploy (free tiers)
1. **Database, MongoDB Atlas:** create a free M0 cluster and a database user. Under Network Access allow `0.0.0.0/0` (Render's IPs change). Copy the connection string and add a database name: `mongodb+srv://USER:PASS@cluster.mongodb.net/intern-ms`.
2. **API, Render:** New → Blueprint → pick this repo (it reads [render.yaml](render.yaml)). Set `MONGO_URI` to the Atlas string. Leave `CLIENT_URL` for step 4. `JWT_SECRET` is generated for you.
3. **Frontend, Vercel:** import the repo, set **Root Directory** to `client`, and add the env var `VITE_API_URL=https://<your-render-service>.onrender.com/api`. [client/vercel.json](client/vercel.json) makes page refreshes work.
4. Back in Render, set `CLIENT_URL` to your Vercel URL (no trailing slash) and let it redeploy.
5. **Demo data:** from your laptop, run `cd server && MONGO_URI='<atlas string>' npm run seed`. (The seed refuses to run when `NODE_ENV=production`, so it can't wipe a live database from Render.)

6. **Optional demo buttons:** set `VITE_DEMO_LOGINS=true` on Vercel to show "Try as admin / intern" buttons on the login page.

The free Render service sleeps when idle, so the first request after a pause takes about 30 seconds. Open the site before a demo.

## Tests
`cd server && npm run seed && npm test` runs 53 API checks against the running server (roles, validation, lifecycle, password change, login limiter). The seed wipes the database.

## Known limits
Old login tokens stay valid for up to 7 days after a password change. The login limiter is in memory (resets on restart, one server only). No `helmet` security headers yet.

## API
See [architecture/api.md](architecture/api.md).
