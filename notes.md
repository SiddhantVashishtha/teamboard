## Setup problems I solved
- Gemini Pro isn't a supported Code0 agent, so I installed GitHub Copilot CLI (Free plan) and Code0 detected it.
- Windows cmd doesn't support `mkdir -p` or brace expansion, so I used plain `mkdir` with backslashes.

## Code0 usage log

### Task 1: root .gitignore
- Prompt: "Create a root .gitignore for a Node/React monorepo with server/ and client/ folders. It must ignore node_modules, .env, dist and coverage."
- What Code0 did: ran read-only checks first (git status, directory listing), proposed a 4-line .gitignore, then ran git check-ignore against example paths in server/ and client/.
- Permissions: I allowed the read-only commands and the file write after reading the diff.
- What I verified myself: the Source Control badge dropped from 9K+ files to a handful; `git check-ignore -v server/.env` printed `.gitignore:2:.env`; `git status -uall` showed no .env and no node_modules.
- Gaps I noticed: no `.env.*` or `*.log` patterns.
- Outcome: safe to make the first commit.

## Other help (not Code0)
- `app.js`, `server.js` and `db.js` were written following guidance from an Claude in a separate planning chat. I typed them myself and tested them: MongoDB connected and `GET /api/health` returned `{"status":"ok"}`.

- Auth (User model, validate middleware, zod schemas, JWT token util, auth controller, protect middleware, auth routes) was written. I typed it and verified it with 8 Thunder Client requests: register 201, duplicate 409, bad input 400, login 200, wrong password 401, `/me` without token 401, `/me` with token 200, `/me` with a garbage token 401. I also checked in Atlas that the stored password is a bcrypt hash.

- Error handling (`AppError`, `notFound`, `errorHandler`) was written following the mentor chat. I verified it: unknown route returns a JSON 404, and with `NODE_ENV=production` the `stack` field is hidden.
- After testing NODE_ENV=production in my terminal, the setting persisted in that session and dotenv didn't override it. Fixed with `set NODE_ENV=` and a restart.

### Task 2: security review of auth code
- Prompt: "Review server/src/controllers/authController.js and server/src/middleware/auth.js for security problems."
- What Code0 did: delegated to a Security Reviewer sub-agent (~23k tokens in total). It returned three findings and confirmed password hashing and response filtering were fine.
- What I verified myself: I read the code for each finding. Missing throttling and the login timing gap were real. Token revocation only partly applies, since there is no logout or password-change endpoint. The registration-enumeration fix would need email verification, which is out of scope.
- Accepted: rate limiting on login and register (express-rate-limit, 10 per 15 min); dummy bcrypt comparison for unknown emails.
- Not fixed, documented as limitations: token revocation, registration enumeration.
- Outcome: tested that the 11th login attempt returns 429 and that login still returns 200 and 401 correctly.