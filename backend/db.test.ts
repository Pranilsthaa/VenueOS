import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { open, setup, membership, hold, pay, scan, publish, one } from "./db";
const db = open();
before(() => setup(db, true));
after(() => db.close());
const reserve = (...labels: string[]) => hold(db, "buyer", { id: 1, labels });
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
  await db.query("update orders set expires=now() where id=$1", [id]);
  await reserve("C1");
  await assert.rejects(pay(db, "buyer", { id, email: "a@example.org" }));
});
test("payment retries preserve codes and scans are atomic and scoped", async () => {
  const { id } = await reserve("D1");
  const retry = () => pay(db, "buyer", { id, email: "a@example.org" });
  const [a, b] = await Promise.all([retry(), retry()]);
  assert.deepEqual(a, b);
  assert.equal(a.length, 1);
  await assert.rejects(scan(db, await membership(db, "demo1"), a[0].code));
  const results = await Promise.allSettled([
    scan(db, 1, a[0].code),
    scan(db, 1, a[0].code),
  ]);
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
});
test("cannot publish another tenant’s venue", async () => {
  await assert.rejects(
    publish(db, await membership(db, "demo1"), {
      venue: 1,
      title: "Invalid",
      starts: new Date().toISOString(),
      price: 100,
    }),
  );
});
test("concurrent general admission purchases cannot exceed venue capacity", async () => {
  const event = await publish(db, 1, {
    title: "Open floor",
    general: true,
    starts: "2040-01-02T10:00:00Z",
    price: 1200,
    venue: 1,
  });
  const results = await Promise.allSettled(
    Array.from({ length: 12 }, async () => {
      const o = await hold(db, "visitor", { id: event.id, quantity: 9 });
      return pay(db, "visitor", { id: o.id, email: "guest@example.org" });
    }),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 8);
  assert.equal(
    (
      await one(
        db,
        "select count(*)::int as n from seats where event=$1 and code is not null",
        event.id,
      )
    ).n,
    72,
  );
});
test("promotion scoped to one event, server calculates total", async () => {
  await db.query("insert into promotions values(1,'EARLY',25)");
  await assert.rejects(
    hold(db, "buyer", { id: 2, labels: ["F1"], promo: "early" }),
  );
  const order = await hold(db, "buyer", {
    id: 1,
    labels: ["F1", "F2"],
    promo: "early",
  });
  assert.equal(order.total, 225000);
});
