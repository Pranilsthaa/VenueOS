# VenueOS

A local event workspace and ticket office for Nepal. See [progress](progress.md), [architecture](architecture.md) and [remaining work](HANDOFF.md).

![Organizer overview](front/screens/dashboard.png)

## Run locally

Use Node 24. Each folder is an independent npm project with its own dependencies and lockfile. From the repository root, use two terminals.

**Terminal 1 — NestJS API**

```sh
cd backend
npm ci
npm run demo
```

The backend uses the Nest CLI. `npm run demo` starts watch mode with local organizer access. `npm run start:dev` starts watch mode using the configured identity settings. `npm run build` compiles the API and `npm run start:prod` runs the compiled server. See the [feature map](architecture.md#code-boundaries) for the project layout.

**Terminal 2 — Next.js frontend**

```sh
cd front
npm ci
npm run dev
```

Next.js uses Turbopack for development and production builds. It serves port 3000 and proxies /api to NestJS on port 4000. Wait for GET /api/health to return {"ready":true}. The demo starts both on loopback. It uses embedded PostgreSQL in the ignored backend/.data folder. Run one API process per data directory. Startup applies additive SQL and seeds two organizations and six venues. From backend with the API stopped, npm run db:migrate and npm run db:seed also work separately.

**Keep demo mode private.** Each visitor gets organizer permissions in Valley Collective. Simulated payments move no money. Use fictional addresses. A local HTTP-only cookie identifies a buyer and their tickets for 30 days. Clearing the cookie loses access.

1. Open Venues, generate a grid, adjust seats and save. Publish an event using the saved venue. Dates use Nepal time and prices use NPR.
2. Open Finance & promotions from Overview to record costs and create discounts.
3. Use Discover to reserve seats or general admission. Confirm the discounted total and simulate payment within ten minutes.
4. Open My tickets and print a pass. Check-in accepts a QR photo or the copied ticket code. Only the organizer for that event can admit a guest.

Each workspace screen has a [direct URL](architecture.md#frontend-routes). Open `/discover` to browse events, or visit `/tickets` to resume a hold before it expires. Use the same browser profile or signed-in account.

## Drizzle workflow

Run these commands in `backend` with Node 24. NestJS uses Drizzle ORM with the PGlite driver. The schema lives in [schema.ts](backend/src/database/schema.ts). The local API applies pending migrations on startup.

| Command | Purpose |
|---|---|
| `npm run db:generate -- --name add_feature` | Generate a migration after editing the schema |
| `npm run db:check` | Check Drizzle migration history for conflicts |
| `npm run db:migrate` | Apply pending migrations to the local database |
| `npm run db:seed` | Apply migrations and add missing demo records |

Review generated SQL for additive changes before applying it. Keep the SQL and metadata in `backend/database/drizzle` together. Stop the API before running migration or seed commands against the same data directory. Use `VENUE_DATA=memory://` for disposable runs.

The first Drizzle migration incorporates the original idempotent migrations 001–003. Existing local databases can adopt it without a reset. The original SQL files remain as history. New migrations belong in the Drizzle journal.

## Verification and deployment

Run `npm run lint`, `npm run typecheck` and `npm run build` in each folder. Run `npm test` in backend for the database suite. Stop development servers before testing production builds. Run the following from the repository root in three separate terminals.

```sh
# Terminal 1
VENUE_DEMO=1 VENUE_DATA=memory:// npm --prefix backend run start:prod
# Terminal 2
npm --prefix front start
# Terminal 3, once /api/health responds
CHROMIUM_PATH=/usr/bin/chromium npm --prefix front run test:e2e
```

If system Chromium is unavailable, run npx playwright install chromium from front and omit CHROMIUM_PATH. Playwright creates records, so use only the disposable instance. The database suite uses independent in-memory PostgreSQL. Screenshots appear in front/test-results.

## Authentication and configuration

Export variables before starting both processes. VENUE_DEMO enables the explicit local override. VENUE_DATA selects the embedded PostgreSQL directory. For the unfinished hosted flow leave demo mode off and configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY before building. Run npm run dev separately in each folder for this mode. The client uses the Supabase SSR browser client for password sign-in. Nest verifies Supabase claims and resolves members.identity to the organization. No local password database exists. Hosted sessions, provisioning and object storage still require work. Do not deploy this build to public users.
