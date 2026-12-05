# Reference projects

Found 2026-12-04. Use these for **ideas** (screens, flows, route naming), not for copy-pasting. The brief says you must understand and explain your own code. Check each repo's license before reusing anything.

## Closest to our brief

| Project | Why it's useful |
|---|---|
| [InternHQ](https://github.com/omkadu8767/InternHQ) | Closest match. MERN; admins create tasks, interns submit GitHub links, admins give feedback and stars; leaderboard. README lists its API routes. |
| [Tech-Task](https://github.com/hiprav/Tech-Task) | Same workflow: admin assigns tasks with deadlines, user submits GitHub link and description, admin accepts or declines. Stack unconfirmed. |
| [TaskSwift](https://github.com/tushar21014/TaskSwift) | MERN intern management: mentors, task tracking, reports. |
| [intern-tracker](https://github.com/Rajdeepc/intern-tracker) | Admin assigns tasks to individuals. Idea: a task can only be deleted before the intern starts it. |

## Same shape, "employee" instead of "intern"

| Project | Why it's useful |
|---|---|
| [taskflow-api](https://github.com/bilal-rauf-dev/taskflow-api) | MERN with JWT, role-based access and task CRUD, on React, Vite and Tailwind. Very close to our stack. |
| [Employee-Management-System (MERN)](https://github.com/rohitkadu/Employee-Management-System-MERN-Full-Stack-Web-Application) | Admin dashboard for assigning and employee dashboard for tracking, in React and Tailwind. Good for UI layout ideas. |
| [TaskMaster](https://github.com/TakshPatel02/TaskMaster) | React and Tailwind admin/employee UI (no real backend). UI reference only. |

## Auth / dashboard starters

| Project | Why it's useful |
|---|---|
| [CodingStars](https://github.com/ram8528/CodingStars) | React, Tailwind, Express, MongoDB, JWT, admin/user roles |
| [React-Dashboard-Template](https://github.com/harshalself/React-Dashboard-Template) | Tailwind admin panel layout (sidebar, cards) |
| [JWT-Authentication (Vite MERN)](https://github.com/Git-Code-Home/JWT-Authentication) | Minimal login and protected route. Easy to read. |

## Where we will do better than these

1. **A clear review loop**: approve or reject with feedback, and a rejected task goes back to In Progress.
2. **Overdue badge**: tasks whose deadline has passed and are not Completed get highlighted (cheap to build, looks good in the demo).
3. **Filters** on the task list (status, priority, intern).
4. **A clean README** with screenshots, demo login details, an API table and an architecture diagram (this folder).
5. **Backend-enforced security**: an intern can't touch another intern's task, even by calling the API directly.

- Open Peeps by Pablo Stanley (CC0, public domain): the people in the login crowd, `client/public/peeps.png`. https://openpeeps.com
- Mona Sans (login headline): GitHub, SIL Open Font License 1.1, via @fontsource-variable/mona-sans.
