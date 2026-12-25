import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { orders, promotions, seats } from "../src/database/schema";
import { open } from "../src/database/database";
import { setup } from "../src/database/setup";
import { BookingService } from "../src/booking/booking.service";
import { OrganizerService } from "../src/organizer/organizer.service";
import { reservation } from "../src/booking/booking.schemas";
import { databaseUrl } from "../src/config";
const namespace = "venue_test_" + crypto.randomUUID().replaceAll("-", "");
const db = open(databaseUrl({ test: true }), "-c search_path=" + namespace);
const booking = new BookingService(db);
const organizer = new OrganizerService(db);
const buyer = "buyer";
const outsider = "visitor";
before(() => setup(db, true, namespace));
after(async () => {
  try {
    await db.$client.query(`DROP SCHEMA IF EXISTS "${namespace}" CASCADE`);
  } finally {
    await db.$client.end();
  }
});
const reserve = (...labels: string[]) => booking.hold(buyer, { id: 1, labels });
test("50 simultaneous holds have one winner", async () => {
  const results = await Promise.allSettled(
    Array.from({ length: 50 }, () => reserve("A1")),
  );
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
});
test("group conflict rolls back", async () => {
  await reserve("B1");
  await assert.rejects(reserve("B2", "B1"));
  await reserve("B2");
});
test("expired hold cannot pay after reassignment", async () => {
  const { id } = await reserve("C1");
  await db
    .update(orders)
    .set({ expires: sql`now()` })
    .where(eq(orders.id, id));
  await reserve("C1");
  await assert.rejects(booking.pay(buyer, { id, email: "a@example.org" }));
});
test("payment retries preserve codes and scans are atomic and scoped", async () => {
  const { id } = await reserve("D1");
  const retry = () => booking.pay(buyer, { id, email: "a@example.org" });
  const [a, b] = await Promise.all([retry(), retry()]);
  assert.deepEqual(a, b);
  assert.equal(a.length, 1);
  assert.ok(a[0].code);
  await assert.rejects(organizer.scan("demo1", { code: a[0].code }));
  const results = await Promise.allSettled([
    organizer.scan("demo0", { code: a[0].code }),
    organizer.scan("demo0", { code: a[0].code }),
  ]);
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
});
test("cannot publish another tenant’s venue", async () => {
  await assert.rejects(
    organizer.publish("demo1", {
      general: false,
      venue: 1,
      title: "Invalid",
      starts: new Date().toISOString(),
      price: 100,
    }),
  );
});
test("concurrent general admission purchases cannot exceed venue capacity", async () => {
  const event = await organizer.publish("demo0", {
    title: "Open floor",
    general: true,
    starts: "2040-01-02T10:00:00Z",
    price: 1200,
    venue: 1,
  });
  const results = await Promise.allSettled(
    Array.from({ length: 12 }, async () => {
      const o = await booking.hold(outsider, { id: event.id, quantity: 9 });
      return booking.pay(outsider, { id: o.id, email: "guest@example.org" });
    }),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 8);
  assert.equal(
    await db.$count(
      seats,
      and(eq(seats.event, event.id), isNotNull(seats.code)),
    ),
    72,
  );
});
test("promotion scoped to one event, server calculates total", async () => {
  await db.insert(promotions).values({ event: 1, code: "EARLY", discount: 25 });
  await assert.rejects(
    booking.hold(
      buyer,
      reservation.parse({ id: 2, labels: ["F1"], promo: "early" }),
    ),
  );
  const order = await booking.hold(
    buyer,
    reservation.parse({
      id: 1,
      labels: ["F1", "F2"],
      promo: "early",
    }),
  );
  assert.equal(order.total, 225000);
});
