# Architecture

Next.js App Router proxies same-origin requests to a NestJS modular monolith. Server-side membership checks scope writes. PostgreSQL transactions own ticket allocation and check-in. Use local embedded PostgreSQL (PGlite) in a single API process for offline development. Hosted deployments require independent Supabase token verification, pooled Neon PostgreSQL and object storage. Keep credentials outside source control.
