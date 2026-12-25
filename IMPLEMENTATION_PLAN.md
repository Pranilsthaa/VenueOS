# Implementation plan

Deliver the seven phases in [progress.md](progress.md) in order, testing the cross-cutting organizer, buyer and door staff journey before broadening each module. The checklist is the source of truth.
Local backend checkpoint passed. Hosted setup remains open.
Browser journey passed on local PostgreSQL. See progress.md for partial phases.
General admission, image covers and QR decoding passed local verification.
Local release checkpoint passed. The next priorities are hosted persistence, verified authentication and production hardening. See HANDOFF.md.

## Independent applications

Keep Next.js under front and NestJS under backend. Install, build and validate each from its own folder. Keep migrations and database tests with NestJS and browser tests with Next.js. Verify both services together through the frontend proxy.
Both standalone builds, both browser journeys and the local development proxy passed verification.

## Architecture milestone

Completed the [layer and feature split](architecture.md#code-boundaries) and switched both frontend scripts to Turbopack. Node 24 lint, typecheck, builds, seven database tests and both browser journeys passed locally. See [progress](progress.md#architecture-and-turbopack-checkpoint) for the verification scope.

## NestJS feature modules

Replaced the intermediate Workspace and Store wrappers with BookingModule, OrganizerModule and WorkspaceModule. DatabaseModule provides one local database. The Nest CLI builds the production entry point, and CI runs the compiled API. Both browser journeys and seven service tests passed with local data. See [architecture](architecture.md#code-boundaries) for the request flow.

Next, verify hosted sessions and implement pooled PostgreSQL access. Repeat competing reservations across independent connections before enabling hosted sales. Keep the existing HTTP routes stable.

## Next.js page routing

All twelve screens now use [App Router pages](architecture.md#frontend-routes). Verified checkout recovery through reload and browser history against production builds. The editor loads its canvas dependency on demand.

Before deployment, verify hosted session restoration on direct entry and measure the workspace payload with a large event catalog. The local API currently returns the full authorized snapshot.

## Drizzle ORM milestone

DrizzleModule now manages the local connection. The typed schema and journal cover the original migrations. Verified fresh setup, adoption of legacy data, repeat seeding, database tests and both production browser journeys. See the [database workflow](README.md#drizzle-workflow).

Next, validate the schema against the intended hosted database and verify booking and payment transactions using independent PostgreSQL connections.

### Local migration commands

Verified that Drizzle Kit and the npm migration script share the PGlite journal on a disposable database. Hosted PostgreSQL remains unverified.

## PostgreSQL provider switch

Completed the Neon schema migration and verified pooled reads. DATABASE_URL selects Neon or local PostgreSQL. Supabase remains the identity provider. Verified concurrent holds, general admission capacity and payment retries against local PostgreSQL. Next verify hosted member access and repeat concurrency checks on a disposable branch.
