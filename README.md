# VenueOS

A local event workspace and ticket office for Nepal. See [progress](progress.md), [architecture](architecture.md) and [remaining work](HANDOFF.md).

![Organizer overview](front/screens/dashboard.png)

## Run locally

Use Node 24 and PostgreSQL. NestJS and Drizzle read `backend/.env` automatically. Shell variables take precedence. Keep `DATABASE_URL` exclusively in the backend.

- For Neon, set `DATABASE_URL` to the pooled URI from the Neon Connect panel. The app uses the pooler and migrations derive the direct Neon hostname. Set `VENUE_DEMO=0`, run `npm run db:migrate` in backend and use `npm run dev` instead of the demo commands. Configure Supabase Auth as described below.
- For local development, start PostgreSQL and create databases with `createdb venueos` and `createdb venueos_test` once. Set `DATABASE_URL=postgresql://localhost:5432/venueos` and `TEST_DATABASE_URL=postgresql://localhost:5432/venueos_test` in `backend/.env`. Adjust credentials and port for your installation.
- To switch databases, edit only `DATABASE_URL`, run `npm run db:migrate` and restart NestJS. Migrations apply schema changes. Existing records stay in the original database.

Each folder is an independent npm project with its own dependencies and lockfile. From the repository root, use two terminals.

**Terminal 1 — NestJS API**

```sh
cd backend
npm ci
npm run db:seed
npm run demo
```

The backend uses the Nest CLI. `npm run demo` starts watch mode with local organizer access. `npm run start:dev` starts watch mode using the configured identity settings. `npm run build` compiles the API and `npm run start:prod` runs the compiled server. See the [feature map](architecture.md#code-boundaries) for the project layout.

**Terminal 2 — Next.js frontend**

```sh
cd front
npm ci
npm run dev
```

Next.js uses Turbopack for development and production builds. It serves port 3000 and proxies /api to NestJS on port 4000. Wait for GET /api/health to return {"ready":true}. The demo starts both on loopback. The demo requires local PostgreSQL. The seed command migrates and adds two organizations and six venues. Startup checks the schema without changing data.

**Keep demo mode private.** Each visitor gets organizer permissions in Valley Collective. Simulated payments move no money. Use fictional addresses. A local HTTP-only cookie identifies a buyer and their tickets for 30 days. Clearing the cookie loses access.

1. Open Venues, generate a grid, adjust seats and save. Publish an event using the saved venue. Dates use Nepal time and prices use NPR.
2. Open Finance & promotions from Overview to record costs and create discounts.
3. Use Discover to reserve seats or general admission. Confirm the discounted total and simulate payment within ten minutes.
4. Open My tickets and print a pass. Check-in accepts a QR photo or the copied ticket code. Only the organizer for that event can admit a guest.

Each workspace screen has a [direct URL](architecture.md#frontend-routes). Open `/discover` to browse events, or visit `/tickets` to resume a hold before it expires. Use the same browser profile or signed-in account.

## Drizzle workflow

Run these commands in `backend` with Node 24. NestJS uses Drizzle ORM with node-postgres. The schema lives in [schema.ts](backend/src/database/schema.ts). Run migrations before starting the API.

| Command | Purpose |
|---|---|
| `npm run db:generate -- --name add_feature` | Generate a migration after editing the schema |
| `npm run db:check` | Check Drizzle migration history for conflicts |
| `npm run db:migrate` | Apply pending migrations to the configured database |
| `npx drizzle-kit migrate` | Apply the same migrations directly with Drizzle Kit |
| `npm run db:seed` | Apply migrations and add missing demo records |

Review generated SQL for additive changes before applying it. Keep the SQL and metadata in `backend/database/drizzle` together. Demo mode and seeding require a loopback database URL.

The first Drizzle migration incorporates the original idempotent migrations 001–003. Existing local databases can adopt it without a reset. The original SQL files remain as history. New migrations belong in the Drizzle journal.

## Verification and deployment

Run `npm run lint`, `npm run typecheck` and `npm run build` in each folder. Run `npm test` in backend for the database suite. Stop development servers before testing production builds. Run the following from the repository root in three separate terminals.

```sh
# Terminal 1, with DATABASE_URL set to a disposable local database
npm --prefix backend run db:seed
VENUE_DEMO=1 npm --prefix backend run start:prod
# Terminal 2
npm --prefix front start
# Terminal 3, once /api/health responds
CHROMIUM_PATH=/usr/bin/chromium npm --prefix front run test:e2e
```

If system Chromium is unavailable, run npx playwright install chromium from front and omit CHROMIUM_PATH. Playwright creates records, so use only the disposable instance. The database suite creates and removes its own schema in the local TEST_DATABASE_URL database. Screenshots appear in front/test-results.

## Authentication and configuration

VENUE_DEMO enables the explicit local override. For the unfinished hosted flow leave demo mode off and configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in both backend/.env and front/.env.local before building. Run npm run dev separately in each folder for this mode. The client uses the Supabase SSR browser client for password sign-in. Nest verifies Supabase claims and resolves members.identity to the organization. No local password database exists. Hosted sessions, provisioning and object storage still require work. Do not deploy this build to public users.
