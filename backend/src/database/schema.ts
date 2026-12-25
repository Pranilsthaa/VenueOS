import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

type Layout = { label: string; x: number; y: number }[];
const jpeg = customType<{ data: Uint8Array }>({ dataType: () => "bytea" });
const instant = (name: string) => timestamp(name, { withTimezone: true });

export const organizations = pgTable("organizations", {
  id: serial().primaryKey(),
  name: text().notNull().unique("organizations_name_key"),
});
export const members = pgTable(
  "members",
  {
    identity: text().primaryKey(),
    org: integer(),
  },
  (t) => [
    foreignKey({
      name: "members_org_fkey",
      columns: [t.org],
      foreignColumns: [organizations.id],
    }),
  ],
);
export const venues = pgTable(
  "venues",
  {
    id: serial().primaryKey(),
    org: integer(),
    name: text().notNull(),
    city: text().notNull(),
    layout: jsonb().$type<Layout>().notNull(),
    version: integer().default(1),
  },
  (t) => [
    foreignKey({
      name: "venues_org_fkey",
      columns: [t.org],
      foreignColumns: [organizations.id],
    }),
    unique("venues_org_name_key").on(t.org, t.name),
    unique("venues_org_id_key").on(t.org, t.id),
  ],
);
export const events = pgTable(
  "events",
  {
    id: serial().primaryKey(),
    org: integer(),
    venue: integer(),
    title: text().notNull(),
    starts: instant("starts").notNull(),
    price: integer(),
    layout: jsonb().$type<Layout>().notNull(),
    general: boolean().default(false).notNull(),
  },
  (t) => [
    foreignKey({
      name: "events_org_fkey",
      columns: [t.org],
      foreignColumns: [organizations.id],
    }),
    foreignKey({
      name: "events_org_venue_fkey",
      columns: [t.org, t.venue],
      foreignColumns: [venues.org, venues.id],
    }),
    unique("events_org_title_key").on(t.org, t.title),
    check("events_price_check", sql`${t.price} > 0`),
  ],
);
export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey(),
    event: integer(),
    buyer: text(),
    expires: instant("expires"),
    paid: instant("paid"),
    email: text(),
    total: integer(),
    promotion: text(),
  },
  (t) => [
    foreignKey({
      name: "orders_event_fkey",
      columns: [t.event],
      foreignColumns: [events.id],
    }),
  ],
);
export const seats = pgTable(
  "seats",
  {
    event: integer().notNull(),
    label: text().notNull(),
    booking: uuid(),
    code: uuid().unique("seats_code_key"),
    scanned: instant("scanned"),
  },
  (t) => [
    primaryKey({ name: "seats_pkey", columns: [t.event, t.label] }),
    foreignKey({
      name: "seats_event_fkey",
      columns: [t.event],
      foreignColumns: [events.id],
    }),
    foreignKey({
      name: "seats_booking_fkey",
      columns: [t.booking],
      foreignColumns: [orders.id],
    }),
    index("seats_booking").on(t.booking),
  ],
);
export const covers = pgTable(
  "covers",
  {
    event: integer().primaryKey(),
    jpeg: jpeg().notNull(),
  },
  (t) => [
    foreignKey({
      name: "covers_event_fkey",
      columns: [t.event],
      foreignColumns: [events.id],
    }),
  ],
);
export const expenses = pgTable(
  "expenses",
  {
    id: serial().primaryKey(),
    event: integer(),
    description: text().notNull(),
    amount: integer(),
  },
  (t) => [
    foreignKey({
      name: "expenses_event_fkey",
      columns: [t.event],
      foreignColumns: [events.id],
    }),
    check("expenses_amount_check", sql`${t.amount} > 0`),
  ],
);
export const promotions = pgTable(
  "promotions",
  {
    event: integer().notNull(),
    code: text().notNull(),
    discount: integer(),
  },
  (t) => [
    primaryKey({ name: "promotions_pkey", columns: [t.event, t.code] }),
    foreignKey({
      name: "promotions_event_fkey",
      columns: [t.event],
      foreignColumns: [events.id],
    }),
    check("promotions_discount_check", sql`${t.discount} between 1 and 100`),
  ],
);
