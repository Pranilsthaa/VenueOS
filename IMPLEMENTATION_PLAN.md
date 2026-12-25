# Implementation plan

Deliver the seven phases in [progress.md](progress.md) in order, testing the cross-cutting organizer, buyer and door staff journey before broadening each module. The checklist is the source of truth.
Local backend checkpoint passed. Hosted setup remains open.
Browser journey passed on local PostgreSQL. See progress.md for partial phases.
General admission, image covers and QR decoding passed local verification.
Local release checkpoint passed. The next priorities are hosted persistence, verified authentication and production hardening. See HANDOFF.md.

## Independent applications

Keep Next.js under front and NestJS under backend. Install, build and validate each from its own folder. Keep migrations and database tests with NestJS and browser tests with Next.js. Verify both services together through the frontend proxy.
Both standalone builds, both browser journeys and the local development proxy passed verification.
