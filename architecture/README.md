# Intern Management System — Architecture

Living document. Update it whenever a decision changes, and log the change in [CHANGELOG.md](CHANGELOG.md).

Files in this folder:
- **README.md** (this file): the big picture, in plain language
- [api.md](api.md): every REST route, explained
- [database.md](database.md): what we store and how
- [references.md](references.md): existing projects we borrow ideas from
- [CHANGELOG.md](CHANGELOG.md): what changed and why

---

## 1. The app in one paragraph

An **admin** logs in, adds interns, gives them tasks (with a deadline and a priority), and sees a dashboard of numbers. An **intern** logs in, sees only their own tasks, marks a task as started, and submits their work as a description, a GitHub link or a document link. The admin then reviews the submission: **approve** marks the task Completed, and **reject** sends it back with feedback.

## 2. The three layers (restaurant analogy)

```
 ┌──────────────┐   HTTP request (JSON)   ┌──────────────┐   queries    ┌──────────────┐
 │   FRONTEND   │ ──────────────────────► │   BACKEND    │ ───────────► │   DATABASE   │
 │ React + TW   │ ◄────────────────────── │ Node+Express │ ◄─────────── │   MongoDB    │
 │ (the dining  │   HTTP response (JSON)  │ (the kitchen)│              │ (the pantry) │
 │    room)     │                         │              │              │              │
 └──────────────┘                         └──────────────┘              └──────────────┘
   Vercel                                   Render                        MongoDB Atlas
```

| Layer | Restaurant | What it does | Tech |
|---|---|---|---|
| Frontend | Dining room and menu | The screens the user sees and clicks. It stores no data itself. | React, Tailwind CSS, React Router, Axios |
| Backend (API) | Kitchen | Receives orders (requests), checks who is ordering, reads and writes data, and sends back a result | Node.js, Express.js |
| Database | Pantry | Keeps the data permanently | MongoDB (Atlas cloud), Mongoose |

The **REST API** is the menu: a fixed list of orders the frontend is allowed to place, such as "give me all interns" or "create a task". Each order has a **method** (the verb) and a **route** (the address). See [api.md](api.md).

## 3. How login works (JWT)

1. The user types an email and password on `/login`.
2. The frontend sends `POST /api/auth/login`.
3. The backend finds the user and checks the password against the stored **hash** (bcrypt; we never store plain passwords).
4. If it matches, the backend returns a **JWT token**, a signed "wristband" that says *user id = X, role = admin*.
5. The frontend saves the token (localStorage) and attaches it to every later request as the header `Authorization: Bearer <token>`.
6. On every protected route, the backend's `auth` middleware checks the wristband is genuine and not expired. `requireRole('admin')` then checks the role.

**Middleware** works like the bouncer standing between the door and the kitchen: it runs before the route code and can turn the request away.

The frontend also hides pages: `ProtectedRoute` sends you to `/login` if you have no token, and to the right home page for your role. This is only for user convenience. **The real security is in the backend**, because anyone can edit frontend code in their browser.

## 4. Two roles

| | Admin | Intern |
|---|---|---|
| Dashboard stats | ✅ | ❌ |
| Add / edit / delete interns | ✅ | ❌ |
| Create / assign / edit / delete tasks | ✅ | ❌ |
| Review submissions | ✅ | ❌ |
| See own tasks | — | ✅ |
| Start a task, submit work | — | ✅ |

The first admin is created by a **seed script** (`npm run seed`). When the admin adds interns, they set each intern's starting password.

## 5. Task lifecycle

```
 Pending ──(intern: Start)──► In Progress ──(intern: Submit)──► In Progress + reviewStatus=submitted
                                  ▲                                         │
                                  └──────(admin: Reject + feedback)─────────┤
                                                                            └──(admin: Approve)──► Completed
```
The brief requires exactly 3 statuses: **Pending, In Progress, Completed**. We track "waiting for review" separately with `reviewStatus`, so we don't invent a 4th status.

## 6. Folder layout (planned)

```
Task/
├── architecture/          ← this folder
├── server/                ← backend
│   ├── models/            User.js, Task.js (database shapes)
│   ├── routes/            auth.js, interns.js, tasks.js, dashboard.js
│   ├── middleware/        auth.js (JWT check + role check)
│   ├── seed.js            creates the first admin + demo data
│   ├── index.js           starts Express, connects MongoDB
│   └── .env               secrets (never committed)
├── client/                ← frontend (Vite + React + Tailwind)
│   └── src/
│       ├── api.js         Axios instance that attaches the token
│       ├── components/    ProtectedRoute, Navbar, Modal, StatCard…
│       └── pages/         Login, AdminDashboard, Interns, InternDetail, Tasks, MyTasks
└── README.md              submission README
```

## 7. Pages

| URL | Who | What's on it |
|---|---|---|
| `/login` | anyone | Email and password form |
| `/admin` | admin | 5 stat cards: total interns, active interns, total tasks, completed, pending |
| `/admin/interns` | admin | Interns table, with Add / Edit / Delete |
| `/admin/interns/:id` | admin | One intern's profile and their tasks |
| `/admin/tasks` | admin | All tasks, filters (status/priority/intern), create/edit, review submissions |
| `/intern` | intern | My tasks: Start button, Submit form, admin feedback |

## 8. Build plan (40 hours)

| Hours | Block | Done when |
|---|---|---|
| 0–2 | Setup: folders, Vite, Express, Atlas, `.env` | Both apps run and talk to each other |
| 2–7 | Auth: User model, login, JWT, middleware, seed, login page, ProtectedRoute | Admin and intern log in and land on the right page |
| 7 | **Early deploy** of the skeleton | Live URL works (catches CORS/env issues early) |
| 7–13 | Intern CRUD (API + UI) | Add/view/edit/delete interns |
| 13–20 | Task CRUD | Assign, deadline, priority, status, filters |
| 20–26 | Intern view, submit, review | Full lifecycle works |
| 26–29 | Dashboard | Real numbers |
| 29–33 | Polish | Validation, errors, empty states, mobile layout |
| 33–36 | Final deploy | Live link stable |
| 36–40 | README, demo data, video, buffer | Ready to submit |

## 9. Decisions and why

| Decision | Why |
|---|---|
| MongoDB over Supabase | Matches the MERN stack the brief describes, and is simpler to explain |
| One `users` collection with a `role` | One login system for both admin and intern |
| Submission stored inside the task | One intern per task, so a separate collection adds nothing |
| Links instead of file uploads | The brief allows links. Uploads would need file storage (S3 etc.) |
| JWT in localStorage | Simplest. `shortcut:` cookies would be more secure; worth mentioning in the interview |

## 10. Out of scope (on purpose)

File uploads, email notifications, password reset, comment threads, multiple admins management UI.
