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

## API
See [architecture/api.md](architecture/api.md).
