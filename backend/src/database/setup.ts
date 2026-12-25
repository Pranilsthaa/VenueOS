import { type DB, one, rows } from "./database";
import { readFileSync } from "node:fs";
import { publish } from "../organizer/events.queries";
export async function setup(db: DB, seed = false) {
  await db.exec(readFileSync("database/001.sql", "utf8"));
  await db.exec(readFileSync("database/002.sql", "utf8"));
  await db.exec(readFileSync("database/003.sql", "utf8"));
  if (!seed) return;
  const names = [
    "Afterglow Music Festival",
    "Kathmandu Design Week",
    "Midnight Echoes",
    "Himalayan Tech Summit",
    "Sundown Sessions",
    "Mountain Film Festival",
  ];
  for (const [i, title] of names.entries()) {
    const org = (
      await one(
        db,
        "insert into organizations(name) values($1) on conflict(name) do update set name=excluded.name returning id",
        i === 5 ? "Summit Studio" : "Valley Collective",
      )
    ).id;
    await db.query("insert into members values($1,$2) on conflict do nothing", [
      "demo" + Number(i === 5),
      org,
    ]);
    const grid = Array.from({ length: 72 }, (_, j) => ({
      label: String.fromCharCode(65 + Math.floor(j / 12)) + ((j % 12) + 1),
      x: 50 + (j % 12) * 42 + (j % 12 >= 6 ? 38 : 0),
      y: 84 + Math.floor(j / 12) * 48,
    }));
    const v = await one(
      db,
      "insert into venues(org,name,city,layout) values($1,$2,$3,$4) on conflict(org,name) do update set name=excluded.name returning id",
      org,
      [
        "Echo Grounds",
        "Form Hall",
        "Lunar Club",
        "Peak Centre",
        "Lake Pavilion",
        "Ridge Theatre",
      ][i],
      ["Kathmandu", "Lalitpur", "Pokhara"][i % 3],
      JSON.stringify(grid),
    );
    if (
      !(
        await rows(
          db,
          "select id from events where org=$1 and title=$2",
          org,
          title,
        )
      ).length
    )
      await publish(db, Number(org), {
        general: false,
        venue: Number(v.id),
        title,
        starts: new Date(Date.now() + (i + 1) * 604800000).toISOString(),
        price: (i + 3) * 50000,
      });
  }
}
