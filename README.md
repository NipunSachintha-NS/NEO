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

Add backend features with `npx nest g resource <name>` inside `backend/`.
