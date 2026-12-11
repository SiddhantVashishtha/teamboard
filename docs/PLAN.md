# TeamBoard: Project Plan

## Scope
Tier 1 (must-have): JWT auth (register/login, hashed passwords); projects with
members and roles (owner/member/viewer); tasks (title, description, status,
priority, assignee, due date); kanban statuses (todo, in_progress, in_review,
done); comments on tasks; role-based permissions enforced on the backend;
validation and a central error handler.

Tier 2 (signature): activity log per project; filters/search/pagination
(status, priority, assignee, text); dashboard (counts by status, overdue tasks,
tasks assigned to me).

Tier 3 (only if time remains): drag-and-drop (dnd-kit), Swagger docs, Docker
Compose, GitHub Actions running tests, deployment (Render + Vercel).

## Data models (Mongoose)
- User: name, email (unique), passwordHash, createdAt
- Project: name, description, owner (ref User), members [{ user, role }], createdAt
- Task: project (ref), title, description, status, priority, assignee (ref User),
  createdBy, dueDate, timestamps
- Comment: task (ref), author (ref User), text, createdAt
- Activity: project (ref), actor (ref User), action, task (ref), meta, createdAt

## Permission matrix
- View project/tasks/comments: owner, member, viewer
- Create/edit tasks, comment: owner, member
- Delete tasks: owner; member (own tasks only)
- Manage members, delete project: owner only

## API endpoints
Auth: POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
Projects: POST /api/projects, GET /api/projects, GET/PUT/DELETE /api/projects/:id
Members: POST /api/projects/:id/members,
         PATCH /api/projects/:id/members/:userId,
         DELETE /api/projects/:id/members/:userId
Tasks: POST /api/projects/:id/tasks,
       GET /api/projects/:id/tasks?status=&priority=&assignee=&q=&page=,
       GET/PUT/DELETE /api/tasks/:taskId,
       PATCH /api/tasks/:taskId/status
Comments: POST /api/tasks/:taskId/comments, GET /api/tasks/:taskId/comments
Activity/stats: GET /api/projects/:id/activity, GET /api/projects/:id/stats

## Folder structure
teamboard/
  server/src/ config/ models/ controllers/ routes/ middleware/ utils/ tests/
  client/src/ api/ components/ pages/ context/ hooks/
  docs/ (PLAN.md, screenshots)
  notes.md (Code0 usage log)
  README.md

## 72-hour plan
Hours 0-4: setup (Code0, repo, scaffolding, MongoDB Atlas)
Day 1: backend (models, auth, projects + role middleware, tasks, comments,
       activity), test endpoints in Thunder Client/Postman
Day 2: frontend (Vite + React, Router, Axios + token interceptor, AuthContext,
       login/register, projects list, board page, task modal, members)
Day 3: filters/pagination/dashboard, Jest + Supertest tests, bug fixes,
       known limitations, screenshots/demo, README, submit with 4-6 hours spare