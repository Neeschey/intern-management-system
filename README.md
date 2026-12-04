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
- Dashboard: total/active interns, total/completed/pending/in-progress tasks, submissions awaiting review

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

## Tests
`cd server && npm run seed && npm test` runs 42 API checks against the running server (roles, validation, lifecycle, password change, login limiter). The seed wipes the database.

## Known limits
Old login tokens stay valid for up to 7 days after a password change. The login limiter is in memory (resets on restart, one server only). No `helmet` security headers yet.

## API
See [architecture/api.md](architecture/api.md).
