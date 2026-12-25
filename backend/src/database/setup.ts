import { migrate } from "drizzle-orm/pglite/migrator";
import { and, eq } from "drizzle-orm";
import { type DB, one, open } from "./database";
import { events, members, organizations, venues } from "./schema";
import { publish } from "../organizer/events.queries";

export async function connect(path: string, seed = false) {
  const db = open(path);
  try {
    await setup(db, seed);
    return db;
  } catch (error) {
    await db.$client.close();
    throw error;
  }
}

export async function setup(db: DB, seed = false) {
  await migrate(db, { migrationsFolder: "database/drizzle" });
  if (!seed) return;
  const shows = [
    ["Afterglow Music Festival", "Echo Grounds", "Kathmandu"],
    ["Kathmandu Design Week", "Form Hall", "Lalitpur"],
    ["Midnight Echoes", "Lunar Club", "Pokhara"],
    ["Himalayan Tech Summit", "Peak Centre", "Kathmandu"],
    ["Sundown Sessions", "Lake Pavilion", "Lalitpur"],
    ["Mountain Film Festival", "Ridge Theatre", "Pokhara"],
  ];
  const layout = Array.from({ length: 72 }, (_, i) => ({
    label: String.fromCharCode(65 + Math.floor(i / 12)) + ((i % 12) + 1),
    x: 50 + (i % 12) * 42 + (i % 12 >= 6 ? 38 : 0),
    y: 84 + Math.floor(i / 12) * 48,
  }));
  for (const [i, [title, name, city]] of shows.entries()) {
    const orgName = i === 5 ? "Summit Studio" : "Valley Collective";
    await db
      .insert(organizations)
      .values({ name: orgName })
      .onConflictDoNothing();
    const { id: org } = await one(
      db
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.name, orgName)),
    );
    await db
      .insert(members)
      .values({ identity: i === 5 ? "demo1" : "demo0", org })
      .onConflictDoNothing();
    await db
      .insert(venues)
      .values({ org, name, city, layout })
      .onConflictDoNothing();
    const { id: venue } = await one(
      db
        .select({ id: venues.id })
        .from(venues)
        .where(and(eq(venues.org, org), eq(venues.name, name))),
    );
    const [existing] = await db
      .select({ id: events.id })
      .from(events)
      .where(and(eq(events.org, org), eq(events.title, title)));
    if (!existing)
      await publish(db, org, {
        venue,
        title,
        general: false,
        starts: new Date(Date.now() + (i + 1) * 604800000).toISOString(),
        price: (i + 3) * 50000,
      });
  }
}
