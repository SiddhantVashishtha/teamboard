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

- Error handling (`AppError`, `notFound`, `errorHandler`) was written following the mentor chat. I verified it: unknown route returns a JSON 404, and with `NODE_ENV=production` the `stack` field is hidden.
- After testing NODE_ENV=production in my terminal, the setting persisted in that session and dotenv didn't override it. Fixed with `set NODE_ENV=` and a restart.