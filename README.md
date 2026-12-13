# TeamBoard

A small project-management tool (a mini Jira) built with the MERN stack. Users register, create projects, invite members with roles, and manage tasks on a kanban board. Permissions are enforced on the backend.

## Features
- JWT authentication (register, login, current user) with bcrypt-hashed passwords
- Projects with members and three roles: owner, member, viewer
- Role-based permissions enforced by backend middleware (not just hidden in the UI)
- Tasks with title, description, status, priority, assignee and due date
- Kanban status flow: todo, in_progress, in_review, done
- Task list filtering by priority, status and title search, with pagination support in the API
- Validation (zod) and a central error handler with consistent JSON errors
- Rate limiting on login and register

### Permission matrix
| Action | Owner | Member | Viewer |
|---|---|---|---|
| View project, tasks | yes | yes | yes |
| Create, edit tasks, change status | yes | yes | no |
| Delete tasks | any task | own tasks only | no |
| Manage members, edit or delete project | yes | no | no |

## Tech stack
- **Frontend:** React 19 (Vite), React Router, Axios
- **Backend:** Node.js, Express 5, Mongoose
- **Database:** MongoDB Atlas
- **Security and validation:** bcryptjs, jsonwebtoken, helmet, cors, zod, express-rate-limit
- **Tooling:** nodemon, ESLint
- **AI Tooling:** Code0 VS Code Extension (GitHub Copilot CLI agent)

## Architecture
```
teamboard/
  server/src/
    config/       database connection
    models/       User, Project (embedded members), Task
    controllers/  request handling (no permission logic)
    routes/       route definitions
    middleware/   auth (protect), projectAccess, taskAccess, validate, rateLimiter, errorHandler, notFound
    validators/   zod schemas
    utils/        AppError, token helper
  client/src/
    api/          axios instance with token interceptor
    context/      AuthContext
    hooks/        useAuth
    components/   Navbar, ProtectedRoute
    pages/        Login, Projects, ProjectBoard
  docs/           PLAN.md, screenshots
  notes.md        development and AI usage log
```

Request flow: `route -> protect (JWT) -> projectAccess / taskAccess (role check) -> validate (zod) -> controller -> errorHandler`. Controllers never check roles; the middleware decides first. Non-members receive 404 instead of 403 so the API does not reveal whether a project exists.

## API
| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Projects | `POST/GET /api/projects`, `GET/PUT/DELETE /api/projects/:id` |
| Members | `POST /api/projects/:id/members`, `PATCH/DELETE /api/projects/:id/members/:userId` |
| Tasks | `POST/GET /api/projects/:id/tasks` (filters: `status`, `priority`, `assignee`, `q`, `page`), `GET/PUT/DELETE /api/tasks/:taskId`, `PATCH /api/tasks/:taskId/status` |
| Health | `GET /api/health` |

## Setup
Requirements: Node.js 22+, a MongoDB Atlas cluster (free M0 is enough).

```bash
git clone https://github.com/SiddhantVashishtha/teamboard.git
cd teamboard

# server
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: set MONGO_URI and JWT_SECRET

# client
cd ../client
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

`server/.env` values:
| Variable | Example |
|---|---|
| `PORT` | `5000` |
| `NODE_ENV` | `development` |
| `MONGO_URI` | `mongodb+srv://<user>:<password>@<cluster>/teamboard` |
| `JWT_SECRET` | a long random string |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_ORIGIN` | `http://localhost:5173` |

`client/.env`: `VITE_API_URL=http://localhost:5000/api`

In Atlas, add your IP under Network Access so the server can connect.

## Run
```bash
# terminal 1
cd server
npm run dev        # http://localhost:5000

# terminal 2
cd client
npm run dev        # http://localhost:5173
```
Open http://localhost:5173, register an account, create a project, add tasks, and invite another registered user by email to try the roles.

## Screenshots
| | |
|---|---|
| Login | ![Login](docs/screenshots/login.png) |
| Projects | ![Projects](docs/screenshots/projects.png) |
| Board | ![Board](docs/screenshots/board.png) |
| Viewer role (no edit controls) | ![Viewer](docs/screenshots/viewer.png) |
| Viewer board | ![Viewer Board](docs/screenshots/viewerboard.png) |

## Testing
Testing was done manually with Thunder Client against the running API, using two users (an owner and a viewer who was later promoted to member), plus clicking through the UI. Covered: registration and login (success, duplicate, invalid input, wrong password, rate limit), protected routes (no token, invalid token), role enforcement on projects and tasks (viewer cannot create, edit or delete; member can delete only their own tasks; owner can delete any), invalid ids, status validation and assignee validation. The full log is in [notes.md](notes.md).

Automated API integration tests are also included in `server/tests/api.test.js` (using Node's built-in `node:test` runner and Supertest against the Express app) and can be run with:

```bash
npm test --prefix server 
```


## AI development experience (Code0)
I used the Code0 VS Code extension with GitHub Copilot CLI (Free plan) as its agent. A separate AI assistant (Claude) was used as a mentor for planning, architecture and debugging guidance, and I typed and tested that code myself. That is not Code0 usage, and it is logged separately in `notes.md`. Gemini Pro is not a supported Code0 agent, which is why I used Copilot CLI.

Code0 tasks, with full prompts and what I verified in [notes.md](notes.md):

1. **Root `.gitignore`.** Code0 inspected the repo with read-only commands, proposed the file, and I approved the write after reading the diff. I verified it with `git status -uall` and `git check-ignore -v server/.env`.
2. **Security review of the auth code.** Code0 was used as a security-review sub-agent that raised 4 findings. I checked each against the code. Two were real and I fixed them (login rate limiting, equal-time password comparison for unknown emails). The other two were documented as limitations. I confirmed the fix with an 11th-request 429 test.
3. **Authorization review of task routes and controller.** Code0 delegated to a sub-agent to audit `taskAccess.js` and `taskController.js` against the permission matrix in `docs/PLAN.md`, then directly inspected the routes, models, and schemas to confirm line-level behavior. It verified no role can bypass the matrix, while flagging an ambiguity in how "own tasks" is defined (currently enforced as `createdBy` rather than assignee).
4. **Automated API integration tests (`server/tests/api.test.js`).** Code0 inspected `server/package.json`, `app.js`, `db.js`, and the route files, proposed a test plan (which I adjusted to avoid installing `mongodb-memory-server`), and generated a 4-suite `node:test` + Supertest integration file plus the `npm test` script. I verified the test code, confirmed cleanup hooks removed test-prefixed records without touching real data, and ran `npm test --prefix server` to confirm all 4 suites pass and exit cleanly.


## Known limitations
- JWTs are valid until expiry (7 days). There is no logout, password change or token revocation.
- Registration reveals whether an email already exists (account enumeration); preventing it needs email verification.
- Rate limiting uses an in-memory store, so limits reset on restart and are not shared across instances.
- Ownership cannot be transferred and the owner cannot leave a project. Members are added directly by email with no invite step.
- The token is stored in `localStorage`, which scripts on the page can read.
- Task pagination exists in the API but the UI shows the first page only.
- Atlas network access and the database user privileges are broader than production would use.