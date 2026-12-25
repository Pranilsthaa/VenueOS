import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { sql } from "drizzle-orm";
import { readFileSync } from "node:fs";
import {
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { z } from "zod";
export const open = (path?: string) => new PGlite(path);
type DB = ReturnType<typeof open>;
type Query = Pick<DB, "query">;
export async function rows(db: Query, q: string, ...params: unknown[]) {
  return (await db.query<Record<string, unknown>>(q, params)).rows;
}
export async function one(db: Query, q: string, ...params: unknown[]) {
  const [row] = await rows(db, q, ...params);
  if (!row) throw new ConflictException("Unavailable or already processed");
  return row;
}
const name = z.string().trim().min(2).max(90);
const layout = z
  .array(
    z.object({
      x: z.number().min(0).max(600),
      y: z.number().min(0).max(400),
      label: z.string().regex(/^[A-Z][0-9]{1,3}$/),
    }),
  )
  .min(1)
  .max(300)
  .refine((a) => new Set(a.map((s) => s.label)).size === a.length);
export const venue = z.object({
  name,
  city: name,
  layout,
  id: z.number().optional(),
  version: z.number().optional(),
});
export const event = z.object({
  title: name,
  general: z.boolean().default(false),
  cover: z
    .string()
    .max(85000)
    .regex(/^\/9j\/[a-zA-Z0-9+/=]+$/)
    .optional(),
  starts: z.iso.datetime(),
  price: z.int().min(1).max(100000000),
  venue: z.int(),
});
export async function publish(db: DB, org: number, input: unknown) {
  const e = event.parse(input);
  return db.transaction(async (t) => {
    const data = await one(
      t,
      "insert into events(org,venue,title,starts,price,layout,general) select org,id,$3,$4,$5,layout,$6 from venues where id=$1 and org=$2 returning *",
      e.venue,
      org,
      e.title,
      e.starts,
      e.price,
      e.general,
    );
    await t.query(
      "insert into seats(event,label) select id,s->>'label' from events,jsonb_array_elements(layout) s where id=$1",
      [data.id],
    );
    if (e.cover)
      await t.query("insert into covers values($1,$2)", [
        data.id,
        Buffer.from(e.cover, "base64"),
      ]);
    return data;
  });
}
export async function setup(db: DB, seed = false) {
  await db.exec(readFileSync("packages/database/001.sql", "utf8"));
  await db.exec(readFileSync("packages/database/002.sql", "utf8"));
  await db.exec(readFileSync("packages/database/003.sql", "utf8"));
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
        venue: v.id,
        title,
        starts: new Date(Date.now() + (i + 1) * 604800000).toISOString(),
        price: (i + 3) * 50000,
      });
  }
}
export async function membership(db: DB, user: string) {
  const [m] = await drizzle(db)
    .execute(sql`select org from members where identity=${user}`)
    .then((r) => r.rows);
  if (!m) throw new ForbiddenException();
  return Number(m.org);
}
export async function hold(db: DB, user: string, input: unknown) {
  const {
    id,
    promo,
    labels: requested,
    quantity,
  } = z
    .object({
      id: z.int(),
      promo: z.string().trim().toUpperCase().max(30).optional(),
      labels: z.array(z.string().max(5)).min(1).max(10).optional(),
      quantity: z.int().min(1).max(10).optional(),
    })
    .parse(input);
  return db.transaction(async (t) => {
    const event = await one(
      t,
      "select general from events where id=$1 for update",
      id,
    );
    if (event.general ? !quantity : !requested) throw new BadRequestException();
    const labels = event.general
      ? (
          await rows(
            t,
            "select label from seats where event=$1 and (booking is null or booking in(select id from orders where paid is null and expires<=now())) order by label limit $2",
            id,
            quantity,
          )
        ).map((r) => r.label)
      : requested!;
    if (event.general && labels.length !== quantity)
      throw new ConflictException("Insufficient capacity");
    const discount = promo
      ? (
          await one(
            t,
            "select discount from promotions where event=$1 and code=$2",
            id,
            promo,
          )
        ).discount
      : 0;
    const o = await one(
      t,
      "insert into orders(id,event,buyer,expires,total,promotion) select $1,id,$2,now()+interval '10 minutes',round(price::numeric*$3*(100-$5::int)/100),$6 from events where id=$4 and starts>now() returning *",
      crypto.randomUUID(),
      user,
      labels.length,
      id,
      discount,
      promo || null,
    );
    const seats = await rows(
      t,
      "update seats set booking=$1 where event=$2 and label=any($3::text[]) and (booking is null or booking in(select id from orders where paid is null and expires<=now())) returning label",
      o.id,
      id,
      labels,
    );
    if (seats.length !== labels.length)
      throw new ConflictException("Seat unavailable. Please reselect.");
    return o;
  });
}
export async function pay(db: DB, user: string, input: unknown) {
  const { id, email } = z
    .object({ id: z.uuid(), email: z.email() })
    .parse(input);
  return db.transaction(async (t) => {
    const o = await one(
      t,
      "select * from orders where id=$1 and buyer=$2 for update",
      id,
      user,
    );
    if (!o.paid) {
      await one(
        t,
        "update orders set paid=now(),email=$2 where id=$1 and expires>now() returning id",
        id,
        email,
      );
      await t.query(
        "update seats set code=gen_random_uuid() where booking=$1",
        [id],
      );
    }
    return rows(t, "select label,code from seats where booking=$1", id);
  });
}
export function scan(db: DB, org: number, code: unknown) {
  return one(
    db,
    "update seats s set scanned=now() from events e where e.id=s.event and e.org=$1 and s.code=$2 and scanned is null returning s.label,e.title",
    org,
    z.uuid().parse(code),
  );
}
