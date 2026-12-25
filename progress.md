# VenueOS progress

Local demo verified on Node 24. Checked items describe the tested local scope. Open items include partial implementations. See HANDOFF.md for the next steps.

## Phase 1 — Foundation
- [x] Repository structure
- [ ] Infrastructure
- [x] Local database and additive migrations
- [ ] Neon database
- [ ] Authentication
- [x] Organization model
- [x] Design tokens
- [ ] UI component system
- [x] Application shell

## Phase 2 — Core product
- [x] Dashboard
- [x] Event publishing
- [ ] Event editing and cancellation
- [x] Venue creation and editing
- [ ] Venue archiving
- [ ] Real database-backed CRUD operations
- [x] Local JPEG storage
- [ ] Neon Object Storage

## Phase 3 — Venue designer
- [x] Canvas editor
- [x] Seating generation
- [x] Layout persistence
- [x] Layout publishing via event snapshot
- [ ] Version control

## Phase 4 — Ticketing
- [x] Performance inventory
- [ ] Ticket categories
- [x] Reservation engine
- [x] Real-time updates
- [x] Concurrency testing

## Phase 5 — Customer experience
- [x] Public event discovery
- [x] Event details
- [x] Seat selection
- [x] Checkout
- [x] Payment simulation
- [x] Digital tickets

## Phase 6 — Operations
- [x] QR check-in (photo upload and code entry)
- [ ] Booking management
- [x] Attendees
- [x] Promotions (event-specific percentage codes)
- [x] Expense entry and net sales
- [ ] Finance exports and refunds
- [ ] Analytics

## Phase 7 — Quality
- [x] Demo data
- [x] Automated tests
- [ ] Visual refinement
- [ ] Responsive testing
- [ ] Accessibility
- [ ] Performance optimization
- [ ] Documentation
- [ ] CI


## Backend checkpoint

Local migration and seed completed twice. Five isolated tests passed, including 50 competing holds. PGlite serializes transactions. Neon CLI 9.23.0 init timed out twice. Hosted deployment and general admission concurrency remain unverified.

## Web checkpoint

Production build passed. Playwright verified layout generation and persistence after reload, event publication, discovery, checkout, digital ticket, mobile code entry and duplicate rejection. Cards use original SVG art. Local demo only. Remaining items include camera scanning, full CRUD and hosted identity.

## Admission and media checkpoint

Six isolated tests passed. General admission sold 72 of 72 places across twelve competing nine-ticket requests. Chromium verified cover upload, retrieval and QR photo decoding. Covers use local PostgreSQL bytea. Live camera streaming and Neon Object Storage remain open.

## Finance and release checkpoint

Migration 003 adds expenses and promotions. Verified event-scoped discounts, net sales inputs and the discounted order amount. Fixed Socket.IO forwarding and verified live holds and releases between two browsers. Clean npm ci, seed, ESLint, formatting, strict typecheck and production build passed. Seven database tests and two Chromium tests passed. Cloud installation and startup instructions saved as a draft. Publication and hosted integration tests are outstanding.

## Independent application setup

- [x] Replaced npm workspaces and Turbo with separate front and backend projects.
- [x] Installed both lockfiles independently and passed lint and strict type checks.
- [x] Moved SQL and local data under backend. Verified the seed and seven database tests.
- [x] Updated the setup guide and CI commands for the separate projects.
- [x] Built both production bundles. Two Chromium tests passed, including cross-browser seat updates. Verified both dev health endpoints and six events from the persistent database.

## Architecture and Turbopack checkpoint

- [x] Split NestJS HTTP, application, domain and PostgreSQL responsibilities. Existing database tests run through the application service.
- [x] Split the Next.js page into feature components and shared client utilities. Both dev and build use Turbopack.
- [x] Node 24 lint, typecheck and production build passed in both projects. All seven database tests passed.
- [x] Both Playwright journeys passed in development and production with installed Chromium revision 1254 via CHROMIUM_PATH. Verified publishing through QR check-in and live seat holds and releases across browsers.
- [x] Manual production API checks confirmed a two-seat purchase counted once, an empty selection returned 400 and a duplicate promotion returned 409.

All verification used in-memory PGlite. Hosted authentication, independent PostgreSQL connections and persistent hold recovery remain open.

## NestJS feature modules

- [x] Installed the six official NestJS skills under `backend/.agents/skills` and switched the API to Nest CLI development and production builds.
- [x] Grouped controllers, services and schemas by feature. Moved identity checks into a guard and validation into Nest's schema pipe. Added shutdown hooks for live connections and PGlite.
- [x] Verified lint, typecheck and builds in both Node 24 projects. All seven database tests and both Chromium journeys passed. Browser verification used the compiled Nest API, the existing Turbopack development server and Chromium revision 1254.
- [x] Ran migration and seed commands against temporary databases. Checked public health, missing cover (404), missing token (401) and invalid hold (400).

Hosted identity, pooled PostgreSQL concurrency and deployment remain unverified. No existing application data was migrated or reset.

## Next.js page routing

- [x] Installed the Vercel next-performance skill in front. Replaced screen and ID state with twelve typed App Router routes, shared layouts and route-level loading and error handling.
- [x] Restored unexpired holds by buyer and event. Verified checkout after reload, Back and Forward, and resuming from My tickets.
- [x] Verified venue editor direct entry and reload, missing-event UI and release. The production overview loaded 11 scripts without Konva, which loaded on editor navigation.
- [x] Both Node 24 projects passed lint, typecheck and production build. Seven database tests and both production Chromium journeys passed with disposable local data.

Hosted sign-in restoration and performance at production data volumes remain unverified.

## Drizzle ORM

- [x] Mapped all nine tables and their constraints, converted backend queries and seeds to Drizzle, and registered one NestJS Drizzle provider.
- [x] Checked the migration journal and regenerated against the snapshot with no schema changes. Migrated a disposable copy of the legacy schema and ran the seed twice. Six events, 432 seats and the preexisting test expense were preserved with one journal entry.
- [x] Node 24 backend lint, typecheck, build and seven database tests passed. Frontend typecheck, production build and both Chromium journeys passed against the compiled API.
- [x] Verified conflicts for a stale venue version, a duplicate promotion and an attempt to create a promotion for another organization.

Only disposable PGlite databases were used. Hosted PostgreSQL migrations and multi-connection locking remain unverified.

## Local Drizzle Kit migration fix

Configured Drizzle Kit to use the application's PGlite data path. On Node 24, two direct migrations followed by npm run db:migrate kept one journal entry and nine public tables in a disposable database. Backend typecheck, seven tests, build and migration history checks passed. The running API's data directory was left untouched.

## Neon PostgreSQL and Supabase Auth

- Replaced PGlite with node-postgres. The backend loads its own .env. The configured Neon direct and pooled endpoints both reported empty public and drizzle schemas before migration. Applied the baseline via the direct connection and verified all nine tables and one journal entry via the pool. No demo seed or historical data import ran on Neon.
- Node 24 local PostgreSQL 18 checks passed for migration, repeat migration via Drizzle Kit, seeding, seven pooled database tests and two Chromium journeys. Both projects passed typecheck and production builds. NestJS served health and returned 401 for anonymous state access with demo mode disabled.
- Pending work includes authenticated Supabase sign-in with a provisioned membership and hosted concurrency testing. The old local data directory is preserved.
