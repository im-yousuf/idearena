# IDEArena

Learn Python the fun way — lessons, games, and live classroom quizzes.

## Stack

- **Frontend:** Vite + React + TypeScript (`src/`)
- **API:** Express (`server/`) served as a Vercel serverless function (`api/idearena.ts`)
- **Database:** Supabase PostgreSQL in production; `node:sqlite` for local dev when no `DATABASE_URL` / `PG*` env vars are set

## Live

- Production: https://idearena-one.vercel.app
- Auto-deploys on push to `main` (Vercel Git integration)

## Local development

```powershell
npm install
npm run dev        # web on http://localhost:5173, API on http://localhost:3001
```

Local runs use SQLite (`data/idearena.db`). To seed demo accounts/classes/quizzes:

```powershell
node server/seed.js
```

## Environment variables

See `.env.example`.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Supabase transaction pooler URL: `postgresql://postgres.<project-ref>:<password>@aws-<n>-<region>.pooler.supabase.com:6543/postgres` |
| `PGHOST` / `PGPORT` / `PGDATABASE` / `PGUSER` / `PGPASSWORD` | Alternative to `DATABASE_URL` |
| `NODE_ENV` | `production` enables serving the built frontend from `dist/` |
| `SESSION_SECRET` | Session cookie signing secret (optional in dev) |

## Seeded demo accounts

| Role | Login | Password |
|---|---|---|
| Admin | `admin@idearena.local` | `AdminPass123!` |
| Teacher | `teacher@college.edu` | `TeachPass123!` |
| Student | `sofia` (also `mayalin`, `arjun`) | `LearnPass123!` |

Class join code: `482910` (CS 101 · Section A).
