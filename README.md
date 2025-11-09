# Flowbit Submission — Ready Package

This package is a fully implemented scaffold tailored to the Flowbit assignment.
It includes:
- Fully implemented backend API endpoints (Next.js API routes) using Prisma with JSON fallback.
- Frontend Next.js app (App Router style simulated via pages/) with:
  - Dashboard: Overview cards + Invoice trends + Top vendors + Category spend + Cash outflow
  - Invoices table: searchable, sortable
  - Chat with Data: prompt, shows generated SQL and results
- Prisma schema + seed script that ingests the provided `data/Analytics_Test_Data.json`.
- services/vanna: Mocked FastAPI that generates SQL based on prompt.
- docker-compose.yml to run Postgres + Vanna locally.
- ER diagram (Mermaid) and API documentation.

## How to run locally (recommended)
1. Install dependencies (pnpm or npm):
   - `pnpm install` at repo root
   - `cd apps/api && pnpm install`
   - `cd apps/web && pnpm install`
2. Start Postgres + Vanna:
   - `docker-compose up --build -d`
3. Set DATABASE_URL in environment (or prisma/.env) to `postgresql://postgres:postgres@localhost:5432/flowbit_dev?schema=public`
4. Generate Prisma client & migrate:
   - `cd apps/api`
   - `npx prisma generate`
   - `npx prisma db push`  (creates schema)
5. Seed DB:
   - From repo root: `node prisma/seed_from_flowbit.js`
6. Run apps:
   - `cd apps/api && pnpm dev` (Next.js API)
   - `cd apps/web && pnpm dev` (Frontend)

If Prisma is not configured, the backend endpoints will fall back to reading `data/Analytics_Test_Data.json` for demo purposes.

