# Architecture

Next.js App Router proxies same-origin requests to a NestJS modular monolith. Server-side membership checks scope writes. PostgreSQL transactions own ticket allocation and check-in. Use local embedded PostgreSQL (PGlite) in a single API process for offline development. Hosted deployments require independent Supabase token verification, pooled Neon PostgreSQL and object storage. Keep credentials outside source control.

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

All routes below use /api. POST bodies are JSON. The local API sets a buyer cookie. In hosted mode send a Supabase bearer token. The API derives staff membership from the identity. State responses are private and uncached. Conflicts return HTTP 409. Socket.IO on /api/live emits refresh after successful mutations and carries no ticket data.

| Method and path | Input or output |
|---|---|
| GET health | Database readiness |
| GET state | Published events and busy labels, own tickets, member venues, attendee records, expenses and promotions |
| GET cover/:id | JPEG for one event |
| POST venue | name, city, layout of x, y, label objects. Supply id and version for updates |
| POST publish | title, venue, starts as UTC ISO timestamp, price, optional general and JPEG base64 cover |
| POST hold | Event id, labels or general admission quantity, optional promo. Returns order id, total and expires |
| POST release | Unpaid order id |
| POST pay | Order id and email. Returns seat labels and ticket codes |
| POST scan | Ticket code. Returns title and label |
| POST expense | event, description, amount |
| POST promo | event, code, discount percentage |

## Design

Inter Variable is served locally. apps/web/app/style.css defines light and dark surface, border, foreground, muted text and violet accent tokens. The desktop rail collapses to icons and becomes bottom navigation at 760px. Event cards use generated SVG prints unless a cover was uploaded. The Konva editor and seat picker share a 600 by 400 coordinate space. Input dates use Nepal time.
