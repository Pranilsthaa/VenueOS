# VenueOS handoff

The local journey in README.md works. Keep the demo private. Follow progress.md for partial phases. The original brief is broader than this implementation.

1. Test password login, session refresh, logout and expiry with an authorized account. Add SSR session renewal, registration, recovery, visitor discovery, staff roles, invitations and organization switching. Demo mode bypasses hosted authentication.
2. The configured Neon database has the Drizzle baseline and no demo seed. NestJS uses the pooled connection. Run migrations with npm run db:migrate in backend. Provision real organizations and memberships using Supabase user IDs before testing organizer access. Verify concurrency on a disposable Neon branch. Provision object storage and replace local cover bytes with authorized object references. Verify upload, read and deletion of only a test object.
3. Expand event lifecycle, multiple performances, ticket classes, reusable version history and designer tools. Implement payment failure flows, refunds, customer management, advanced analytics, exports and live camera scanning. Add job processing, rate limits, audit logs and token hardening.
4. Expand the shared UI components and generate documented API contracts for the independent clients. Expand seed diversity, browser accessibility, responsive and security coverage. Run all README checks and inspect CI before deploying. The current workflow tests only the private local simulator.
