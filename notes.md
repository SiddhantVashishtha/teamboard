## Setup problems I solved
- Gemini Pro isn't a supported Code0 agent, so I installed GitHub Copilot CLI (Free plan) and Code0 detected it.
- Windows cmd doesn't support `mkdir -p` or brace expansion, so I used plain `mkdir` with backslashes.
- Atlas rejected the connection after my PC restarted because my IP had changed. Fixed by adding my current IP under Network Access.
- A route returned 404 even though the code was correct, because the running server had old code loaded. I added a temporary `console.log` printing the router's layer count (7) to confirm the new route was registered, restarted the server, and removed the log.
- `PUT /api/tasks/:id/status` returned 404 because the route is `PATCH`. Fixed the method in the request.

## Code0 usage log

### Task 1: root .gitignore
- Prompt: "Create a root .gitignore for a Node/React monorepo with server/ and client/ folders. It must ignore node_modules, .env, dist and coverage."
- What Code0 did: ran read-only checks first (git status, directory listing), proposed a 4-line .gitignore, then ran git check-ignore against example paths in server/ and client/.
- Permissions: I allowed the read-only commands and the file write after reading the diff.
- What I verified myself: the Source Control badge dropped from 9K+ files to a handful; `git check-ignore -v server/.env` printed `.gitignore:2:.env`; `git status -uall` showed no .env and no node_modules.
- Gaps I noticed: no `.env.*` or `*.log` patterns.
- Outcome: safe to make the first commit.

### Task 2: security review of auth code
- Prompt: "Review server/src/controllers/authController.js and server/src/middleware/auth.js for security problems."
- What Code0 did: delegated to a Security Reviewer sub-agent (~23k tokens in total). It returned three findings and confirmed password hashing and response filtering were fine.
- What I verified myself: I read the code for each finding. Missing throttling and the login timing gap were real. Token revocation only partly applies, since there is no logout or password-change endpoint. The registration-enumeration fix would need email verification, which is out of scope.
- Accepted: rate limiting on login and register (express-rate-limit, 10 per 15 min); dummy bcrypt comparison for unknown emails.
- Not fixed, documented as limitations: token revocation, registration enumeration.
- Outcome: tested that the 11th login attempt returns 429 and that login still returns 200 and 401 correctly.

### Task 3: authorization review of task middleware and controller
- Prompt: "Review server/src/middleware/taskAccess.js and server/src/controllers/taskController.js against the permission matrix in docs/PLAN.md. Can any role do something the matrix forbids?"
- What Code0 did: delegated the initial audit to a sub-agent, ran read-only `git status` and `rg` searches across models, routes, and schemas (`taskRoutes.js`, `projectAccess.js`, `Task.js`, `Project.js`, `taskSchemas.js`), and cross-checked `taskAccess.js` and `taskController.js` directly against `docs/PLAN.md`.
- Permissions: read-only file views, ripgrep searches, and non-mutating PowerShell status/file checks only; no file writes or edits requested.
- What I verified myself: confirmed Viewer write/delete blocks in `taskRoutes.js:14-17`, Member `createdBy` ownership checks on delete in `taskController.js:70-77`, and Owner overrides across both files.
- Gaps I noticed: `docs/PLAN.md` says "own tasks" without specifying whether ownership means task creator (`createdBy`) or assignee (`assignedTo`); code currently enforces `createdBy`.
- Outcome: authorization logic matches the matrix with no privilege-escalation paths; noted the "own tasks" terminology in `docs/PLAN.md` for clarification.

### Task 4: automated API integration tests
- Prompt: "Inspect server/package.json, server/src/app.js, server/src/config/db.js, and the auth/project/task routes. Create an automated integration test suite at server/tests/api.test.js using node:test, node:assert/strict, and Supertest against the imported Express app without app.listen(), covering health, auth, project membership, and task RBAC, with cleanup in after() and an npm test script."
- What Code0 did: inspected the app, DB config, and route files (~41k tokens), initially proposed `mongodb-memory-server` (which I overruled to avoid heavy binary downloads on Windows), then generated `server/tests/api.test.js` (4 subtests covering health, auth, project membership/404 isolation, and viewer/member task RBAC) and added `"test": "node --test tests/api.test.js"` to `server/package.json`.
- Permissions: approved the revised plan on `main`, file edits to `server/package.json` and `server/tests/api.test.js`, and running `npm test --prefix server`.
- What I verified myself: inspected `server/tests/api.test.js` to confirm `connectDB` uses `server/.env` with uniquely prefixed test user emails and deletes created `Task`, `Project`, and `User` records before calling `mongoose.connection.close()`; ran `npm test --prefix server` and confirmed all 4 subtests pass and the Node process exits cleanly without hanging.
- Outcome: automated API regression tests are in place and passing alongside the manual Thunder Client test log.

## Other help (not Code0)
- `app.js`, `server.js` and `db.js` were written following guidance from Claude in a separate planning chat. I typed them myself and tested them: MongoDB connected and `GET /api/health` returned `{"status":"ok"}`.

- Auth (User model, validate middleware, zod schemas, JWT token util, auth controller, protect middleware, auth routes) was written. I typed it and verified it with 8 Thunder Client requests: register 201, duplicate 409, bad input 400, login 200, wrong password 401, `/me` without token 401, `/me` with token 200, `/me` with a garbage token 401. I also checked in Atlas that the stored password is a bcrypt hash.

- Error handling (`AppError`, `notFound`, `errorHandler`) was written following the mentor chat. I verified it: unknown route returns a JSON 404, and with `NODE_ENV=production` the `stack` field is hidden.
- After testing NODE_ENV=production in my terminal, the setting persisted in that session and dotenv didn't override it. Fixed with `set NODE_ENV=` and a restart.

- Projects and members (Project model with embedded members and roles, zod schemas, `projectAccess(...roles)` middleware, controller, routes) were written following the mentor chat. I typed them. They were exercised through the task tests below (create project, add a viewer, promote to member); I did not run a separate full test pass on the project routes.
- Tasks (Task model, zod schemas, `taskAccess(...roles)` middleware, controller, task routes, nested project routes, cascade delete of tasks in `deleteProject`) were written following the mentor chat. I typed them and verified them in Thunder Client with two users, A (owner) and B (viewer, later member):
  - viewer cannot create a task (403) or change status (403); viewer can list tasks (200)
  - owner creates a task (201), changes status (200), edits a task (200)
  - invalid status returns 400; invalid id returns 400; no token returns 401
  - assigning a non-member returns 400; assigning a member returns 200
  - a member cannot delete another user's task (403), can delete their own (204); the owner can delete any task (204)
  - Not tested: filters and search, and the cascade delete of tasks.