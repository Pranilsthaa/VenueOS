# VenueOS

A local event workspace and ticket office for Nepal. See [progress](progress.md), [architecture](docs/architecture.md) and [remaining work](HANDOFF.md).

![Organizer overview](docs/screens/dashboard.png)

## Run locally

Use Node 24 and npm from the repository root.

```sh
npm ci
npm run demo
```

Next.js serves port 3000 and proxies /api to NestJS on port 4000. Wait for GET /api/health to return {"ready":true}. The demo starts both on loopback. It uses embedded PostgreSQL in the ignored .data folder. Run one API process per data directory. Startup applies additive SQL and seeds two organizations and six venues. With the API stopped, npm run db:migrate and npm run db:seed also work separately.

**Keep demo mode private.** Each visitor gets organizer permissions in Valley Collective. Simulated payments move no money. Use fictional addresses. A local HTTP-only cookie identifies a buyer and their tickets for 30 days. Clearing the cookie loses access.

1. Open Venues, generate a grid, adjust seats and save. Publish an event using the saved venue. Dates use Nepal time and prices use NPR.
2. Open Finance & promotions from Overview to record costs and create discounts.
3. Use Discover to reserve seats or general admission. Confirm the discounted total and simulate payment within ten minutes.
4. Open My tickets and print a pass. Check-in accepts a QR photo or the copied ticket code. Only the organizer for that event can admit a guest.

## Verification and deployment

Run npm run lint, npm run typecheck, npm test and npm run build. The build compiles NestJS to dist and produces a Next.js production bundle. Test this bundle in isolation with the following commands in separate terminals.

```sh
VENUE_DEMO=1 VENUE_DATA=memory:// npm start
# Wait for /api/health in the second terminal
CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e
```

If system Chromium is unavailable, run npx playwright install chromium and omit CHROMIUM_PATH. Playwright creates records, so use only the disposable instance. The database suite uses independent in-memory PostgreSQL. Screenshots appear in test-results.

## Authentication and configuration

Export variables before starting both processes. VENUE_DEMO enables the explicit local override. VENUE_DATA selects the embedded PostgreSQL directory. For the unfinished hosted flow leave demo mode off and configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY before building. npm run dev starts both apps without forcing demo mode. The client uses the Supabase SSR browser client for password sign-in. Nest verifies Supabase claims and resolves members.identity to the organization. No local password database exists. Hosted sessions, provisioning and object storage still require work. Do not deploy this build to public users.
