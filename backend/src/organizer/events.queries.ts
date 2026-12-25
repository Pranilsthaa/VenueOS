import { type DB, one } from "../database/database";
import type { Venue, Publication } from "./organizer.schemas";
export function saveVenue(db: DB, org: number, venue: Venue) {
  const args = [org, venue.name, venue.city, JSON.stringify(venue.layout)];
  return venue.id
    ? one<{ id: number }>(
        db,
        "update venues set name=$2,city=$3,layout=$4,version=version+1 where org=$1 and id=$5 and version=$6 returning id",
        ...args,
        venue.id,
        venue.version,
      )
    : one<{ id: number }>(
        db,
        "insert into venues(org,name,city,layout) values($1,$2,$3,$4) returning id",
        ...args,
      );
}
export async function publish(db: DB, org: number, event: Publication) {
  return db.transaction(async (t) => {
    const data = await one<{ id: number }>(
      t,
      `insert into events(org,venue,title,starts,price,layout,general)
       select org,id,$3,$4,$5,layout,$6 from venues
       where id=$1 and org=$2 returning id`,
      event.venue,
      org,
      event.title,
      event.starts,
      event.price,
      event.general,
    );
    await t.query(
      "insert into seats(event,label) select id,s->>'label' from events,jsonb_array_elements(layout) s where id=$1",
      [data.id],
    );
    if (event.cover)
      await t.query("insert into covers values($1,$2)", [
        data.id,
        Buffer.from(event.cover, "base64"),
      ]);
    return data;
  });
}
