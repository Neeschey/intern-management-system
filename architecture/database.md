# Database (MongoDB)

MongoDB stores **documents** (JSON-like objects) inside **collections** (like tables). **Mongoose** is the library that defines each document's shape (a **schema**) and checks it before saving.

We have 2 collections.

## `users` (admins and interns)

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Created automatically |
| `name` | String | required |
| `email` | String | required, unique, lowercase |
| `password` | String | bcrypt hash, never returned by the API |
| `role` | `'admin'` \| `'intern'` | default `intern` |
| `phone` | String | intern only |
| `department` | String | intern only (e.g. Engineering, Design, Marketing) |
| `joiningDate` | Date | intern only |
| `status` | `'active'` \| `'inactive'` | used for "Active interns" on the dashboard |
| `createdAt`, `updatedAt` | Date | automatic (`timestamps: true`) |

## `tasks`

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | automatic |
| `title` | String | required |
| `description` | String | |
| `assignedTo` | ObjectId → users | required. A link to the intern |
| `deadline` | Date | required |
| `priority` | `'Low'` \| `'Medium'` \| `'High'` | default Medium |
| `status` | `'Pending'` \| `'In Progress'` \| `'Completed'` | default Pending |
| `submission` | `{ description, githubUrl, docUrl, submittedAt }` | filled in when the intern submits |
| `startedAt` | Date | set automatically the first time status leaves Pending |
| `completedAt` | Date | set when status becomes Completed, cleared if reopened |
| `reviewStatus` | `'none'` \| `'submitted'` \| `'approved'` \| `'rejected'` | default none |
| `feedback` | String | admin's comment on review |
| `createdAt`, `updatedAt` | Date | automatic |

## How they connect

```
users (intern)  1 ────────< many  tasks
     _id  ◄──────────────────────  assignedTo
```
One intern can have many tasks, and each task belongs to one intern. When we list tasks, Mongoose's `.populate('assignedTo', 'name email')` swaps the id for the intern's name and email.

Index: `tasks` has `{ assignedTo, deadline }`, so an intern's task list is found and sorted without scanning every task.

The dashboard counts are listed in [api.md](api.md) (`/api/dashboard/stats`).
