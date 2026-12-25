# Architecture

Next.js App Router proxies same-origin requests to a NestJS modular monolith. Server-side membership checks scope writes. PostgreSQL transactions own ticket allocation and check-in. Use local PostgreSQL or pooled Neon PostgreSQL through DATABASE_URL. NestJS verifies Supabase tokens. Hosted object storage remains outstanding. Keep credentials outside source control.

## Code boundaries

The two npm projects build independently. The HTTP contract below connects them.

| Location | Responsibility |
|---|---|
| `backend/src/main.ts` and `app.module.ts` | Bootstrap Nest, apply the API prefix and register feature modules, the guard, validation pipe and refresh interceptor |
| `backend/src/auth` | Identify buyers and staff on every protected request. Only health and JPEG reads are public |
| `backend/src/booking` | Reserve inventory, calculate discounted prices, release holds and issue tickets |
| `backend/src/organizer` | Check membership, save venues, publish events, manage promotions and expenses, and admit guests |
| `backend/src/workspace` | Read scoped workspace state, summarize sales, serve covers and report database readiness |
| `backend/src/database` | Define the Drizzle schema, initialize the PostgreSQL pool, apply migrations and seed the local demo |
| `front/app` | Define App Router pages, layouts, metadata, loading states and error boundaries |
| `front/features` | Own each workflow's forms, rendering and local state |
| `front/shared` | Provide the shell, client models, HTTP client, live state hook, formatting and media helpers |

Each Nest feature keeps its controller, service and request schemas together. Controllers handle HTTP and delegate to services. The global StandardSchemaValidationPipe checks the Zod schemas declared on request bodies. AppModule registers DrizzleModule once. Each service receives the typed PostgreSQL database through `@InjectDrizzle()`. Nest closes the client at shutdown. Feature services use the Drizzle query builder and transactions directly. PostgreSQL expressions handle time, UUIDs and inventory aggregates.

The application, seed command and database tests use the same [Drizzle schema](backend/src/database/schema.ts). The migration command and tests share the migration runner. Drizzle Kit reads `backend/drizzle.config.ts` and writes SQL and snapshots to `backend/database/drizzle`. See the [migration workflow](README.md#drizzle-workflow).

For checkout, follow `front/features/booking/Checkout.tsx` through `shared/api.ts` to `BookingController.hold` and `BookingService.hold`. The service locks the event, calculates the group price and assigns all seats in one transaction. A successful POST triggers a refresh. The client ignores stale responses and polls every 15 seconds as a fallback.

## Frontend routes

The URL selects the page. Each route has a server `page.tsx` under `front/app/(workspace)`. Parenthesized route groups organize directories without adding URL segments. TypeScript checks links using Next.js typed routes.

| Group | URLs |
|---|---|
| Organizer | `/`, `/events`, `/events/new`, `/venues`, `/venues/new`, `/venues/[id]/edit`, `/finance`, `/attendees`, `/check-in` |
| Box office | `/discover`, `/discover/[id]`, `/tickets` |

The workspace layout keeps one live subscription across navigations. Client features read the authenticated snapshot through `useWorkspace`. The organizer layout redirects nonmembers to discovery. NestJS enforces access on every protected request. The app checks venue and event availability against the client snapshot, so an unknown numeric ID can render the not-found screen after HTTP 200.

The API returns the current buyer's unpaid, unexpired holds with their seat labels. Checkout looks up the active hold for the event in the URL. Reloading preserves the server expiry. My tickets links back to unfinished purchases. No order IDs or credentials are placed in the URL.

## Current data model

```mermaid
erDiagram
 organizations ||--o{ members : authorizes
 organizations ||--o{ venues : manages
 venues ||--o{ events : snapshots
 events ||--o| covers : displays
 events ||--o{ promotions : discounts
 events ||--o{ expenses : costs
 events ||--o{ seats : allocates
 events ||--o{ orders : receives
 orders o|--o{ seats : reserves
```

The event snapshot and seat rows are created together. A version predicate prevents lost venue updates. The hold transaction locks the event and assigns either every requested seat or none. General admission allocates available inventory internally. Only unpaid expired inventory can be reclaimed. A paid order produces a unique QR identifier per seat. A conditional update scopes scans to the event organization and rejects repeated admission. Money uses integer paisa. Sales reports count each order once.

## HTTP contract

All routes below use /api. POST bodies are JSON. The local API sets a buyer cookie. In hosted mode send a Supabase bearer token. The API derives staff membership from the identity. State responses are private and uncached. Payment, release and scan actions return HTTP 200. Creation requests return 201. Missing covers return 404. Conflicts return 409. Socket.IO on /api/live emits refresh after successful mutations and carries no ticket data.

| Method and path | Input or output |
|---|---|
| GET health | Database readiness |
| GET state | Published events and busy labels, own active holds and tickets, member venues, attendee records, expenses, promotions and finance totals |
| GET cover/:id | JPEG for one event |
| POST venue | name, city, layout of x, y, label objects. Supply id and version for updates |
| POST publish | title, venue, starts as UTC ISO timestamp, price, optional general and JPEG base64 cover. Returns the event ID |
| POST hold | Event id, labels or general admission quantity, optional promo. Returns order id, total and expires |
| POST release | Unpaid order id |
| POST pay | Order id and email. Returns seat labels and ticket codes |
| POST scan | Ticket code. Returns title and label |
| POST expense | event, description, amount |
| POST promo | event, code, discount percentage |

The state response includes `finance` with `orders`, `sales`, `costs`, `net` and a sparse `byEvent` map keyed by event ID. Missing entries represent zero activity. Amounts are integer paisa. The server counts each paid order once across its attendee rows.

## Design

Inter Variable is served locally. front/app/style.css defines light and dark surface, border, foreground, muted text and violet accent tokens. The desktop rail collapses to icons and becomes bottom navigation at 760px. Event cards use generated SVG prints unless a cover was uploaded. The Konva editor and seat picker share a 600 by 400 coordinate space. Input dates use Nepal time.
