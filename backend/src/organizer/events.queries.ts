import { and, eq, sql } from "drizzle-orm";
import { type DB, one } from "../database/database";
import { covers, events, seats, venues } from "../database/schema";
import type { Venue, Publication } from "./organizer.schemas";

export function saveVenue(
  db: DB,
  org: number,
  { id, version, ...venue }: Venue,
) {
  if (id === undefined)
    return one(
      db
        .insert(venues)
        .values({ org, ...venue })
        .returning({ id: venues.id }),
    );
  return one(
    db
      .update(venues)
      .set({ ...venue, version: sql`${venues.version}+1` })
      .where(
        and(
          eq(venues.org, org),
          eq(venues.id, id),
          eq(venues.version, version ?? 0),
        ),
      )
      .returning({ id: venues.id }),
  );
}

export function publish(
  db: DB,
  org: number,
  { cover, starts, ...event }: Publication,
) {
  return db.transaction(async (tx) => {
    const { layout } = await one(
      tx
        .select({ layout: venues.layout })
        .from(venues)
        .where(and(eq(venues.id, event.venue), eq(venues.org, org)))
        .for("share"),
    );
    const { id } = await one(
      tx
        .insert(events)
        .values({ ...event, org, layout, starts: new Date(starts) })
        .returning({ id: events.id }),
    );
    await tx
      .insert(seats)
      .values(layout.map(({ label }) => ({ event: id, label })));
    if (cover)
      await tx
        .insert(covers)
        .values({ event: id, jpeg: Buffer.from(cover, "base64") });
    return { id };
  });
}
