# NEO

```
NEO/
├── frontend/   Next.js (App Router, TypeScript, Tailwind CSS) — http://localhost:3000
│   └── src/
│       ├── app/    routes and layouts
│       └── lib/    api.ts — fetch helper for the backend
├── backend/    NestJS (TypeScript) — http://localhost:4000/api
│   └── src/    main.ts, app.module.ts, feature modules
└── package.json  root convenience scripts
```

## Setup

```bash
npm run install:all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

## Run (two terminals)

```bash
npm run dev:backend    # http://localhost:4000/api
npm run dev:frontend   # http://localhost:3000
```

Both must be running: every PDF tool requires login, and accounts live in the backend.

## Login

- `frontend/src/proxy.ts` sends logged-out visitors to `/login`. Every page needs login unless it is listed there as public.
- `backend/src/auth/` handles signup, login, logout and sessions (7 days, HTTP-only cookie).
- Accounts are stored in SQLite at `backend/data/neo.db` (not committed). Needs Node 22.13 or later.
- The browser calls `/api/*` on the frontend, which forwards to `BACKEND_URL`.

Add backend features with `npx nest g resource <name>` inside `backend/`.
