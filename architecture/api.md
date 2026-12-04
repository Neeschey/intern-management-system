# REST API

## What these words mean

- **API**: the list of things the frontend is allowed to ask the backend to do.
- **REST**: a convention for naming those things. The *thing* goes in the URL (`/api/tasks`) and the *action* is the HTTP **method**.
- **Route**: one entry in that list: a method plus a path.
- **`:id`**: a placeholder. `/api/interns/:id` means `/api/interns/665f1c...`, i.e. one specific intern.
- **Body**: the data you send along (JSON), e.g. the new intern's name and email.
- **Status code**: the backend's short answer. 200 OK, 201 Created, 400 bad input, 401 not logged in, 403 logged in but not allowed, 404 not found, 500 server bug.

| Method | Plain meaning | Like… |
|---|---|---|
| GET | Read | Looking at the menu |
| POST | Create something new | Placing a new order |
| PUT | Replace / edit the whole thing | Changing your order |
| PATCH | Change one small part | "No onions, please" |
| DELETE | Remove | Cancelling the order |

## Routes

🔓 = no login needed · 🔑 = any logged-in user · 👑 = admin only · 🎓 = intern only

### Auth
| Method | Route | Who | Body | Returns |
|---|---|---|---|---|
| POST | `/api/auth/login` | 🔓 | `{ email, password }` | `{ token, user }` |
| GET | `/api/auth/me` | 🔑 | — | the logged-in user (used when the page reloads) |
| PATCH | `/api/auth/password` | 🔑 | `{ currentPassword, newPassword }` | 200 `{ message }`. 400 if `newPassword` is under 6 chars. 400 `Current password is wrong` if `currentPassword` is wrong (not 401: the frontend treats any 401 as an expired login) |

Login is rate limited: after 5 failed attempts for the same IP + email within 15 minutes, `POST /api/auth/login` answers **429** `{ message }`. A successful login resets the count.

### Interns (Task 2)
| Method | Route | Who | Body | Returns |
|---|---|---|---|---|
| GET | `/api/interns` | 👑 | — | list of all interns |
| POST | `/api/interns` | 👑 | `{ name, email, password, phone, department, joiningDate, status }` | the new intern |
| GET | `/api/interns/:id` | 👑 | — | one intern and their tasks |
| PUT | `/api/interns/:id` | 👑 | fields to update (`''` clears a field; a blank password keeps the old one) | the updated intern |
| DELETE | `/api/interns/:id` | 👑 | — | `{ message }` (also deletes their tasks) |

### Tasks (Tasks 3 & 4)
| Method | Route | Who | Body | Returns |
|---|---|---|---|---|
| GET | `/api/tasks` | 👑 | — (optional `?status=&priority=&assignedTo=`) | all tasks, with intern names. Each task has a computed `effectivePriority` (see below); `?priority=` filters on that |
| POST | `/api/tasks` | 👑 | `{ title, description, assignedTo, deadline, priority }` | the new task (status Pending) |
| PUT | `/api/tasks/:id` | 👑 | fields to update, including `status`. When the body has `status`: new `Completed` while `reviewStatus` is `submitted` or `rejected` → `reviewStatus='approved'`, `feedback=''`. New `Pending` / `In Progress` while `reviewStatus` is `approved` → `reviewStatus='none'`, `feedback=''` | the updated task |
| DELETE | `/api/tasks/:id` | 👑 | — | `{ message }` |
| PATCH | `/api/tasks/:id/review` | 👑 | `{ decision: 'approved' \| 'rejected', feedback }` | approve → Completed. Reject → stays In Progress, feedback saved |
| GET | `/api/tasks/mine` | 🎓 | — | only my tasks |
| PATCH | `/api/tasks/:id/start` | 🎓 | — | Pending → In Progress (only if it is mine) |
| POST | `/api/tasks/:id/submit` | 🎓 | `{ description, githubUrl, docUrl }` (at least one) | the task, reviewStatus = submitted |

### Dashboard (Task 5)
| Method | Route | Who | Returns |
|---|---|---|---|
| GET | `/api/dashboard/stats` | 👑 | `{ totalInterns, activeInterns, totalTasks, completedTasks, pendingTasks, inProgressTasks, awaitingReview, overdueTasks }` |

## One request, start to finish

An admin clicks **Save** on the "Add intern" form:

1. React calls `api.post('/interns', formData)`.
2. Axios adds the header `Authorization: Bearer eyJhbGci...`.
3. Express receives `POST /api/interns`.
4. `auth` middleware: is the token valid, and is the user still active? If not → **401**.
5. `requireRole('admin')`: is the role admin? If not → **403**.
6. Mongoose validates the input (schema rules in `models/`: email format, phone, max lengths). A failure goes to the error handler in `index.js` → **400**.
7. Mongoose hashes the password and saves the new user to MongoDB.
8. The backend responds **201** with the new intern (no password).
9. React adds the intern to the table.

## Automatic priority (`effectivePriority`)

Computed on every read, never stored, so extending a deadline lowers it again. The admin's `priority` is a floor: it is only ever raised, never lowered. Completed tasks keep their priority.
Deadlines are dates only, so "time left" counts to the end of the due day minus a 3-hour buffer (aim to finish early).

| Time left | Pending | In Progress |
|---|---|---|
| 24h or less / overdue | High | High |
| 24-72h | High | at least Medium |
| more | admin's priority | admin's priority |
