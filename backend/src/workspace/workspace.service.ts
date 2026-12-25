import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import {
  and,
  count,
  desc,
  eq,
  gt,
  isNotNull,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import { config } from "../config";
import { one, organization, type DB } from "../database/database";
import {
  covers,
  events,
  expenses,
  orders,
  organizations,
  promotions,
  seats,
  venues,
} from "../database/schema";
import { summarizeFinance } from "./finance";

@Injectable()
export class WorkspaceService {
  constructor(@InjectDrizzle() private readonly db: DB) {}

  async health() {
    await this.db.execute(sql`select 1`);
    return { ready: true };
  }

  async cover(id: number) {
    const [cover] = await this.db
      .select({ jpeg: covers.jpeg })
      .from(covers)
      .where(eq(covers.event, id));
    if (!cover) throw new NotFoundException("Cover not found");
    return Buffer.from(cover.jpeg);
  }

  private listings(org: number | null) {
    const active = or(isNotNull(orders.paid), gt(orders.expires, sql`now()`));
    const inventory = this.db
      .select({
        event: seats.event,
        busy: sql<
          string[] | null
        >`json_agg(${seats.label}) filter (where ${active})`.as("busy"),
        sold: count(seats.code).as("sold"),
      })
      .from(seats)
      .leftJoin(orders, eq(orders.id, seats.booking))
      .groupBy(seats.event)
      .as("inventory");
    return this.db
      .select({
        id: events.id,
        title: events.title,
        starts: events.starts,
        price: events.price,
        general: events.general,
        layout: events.layout,
        name: venues.name,
        city: venues.city,
        cover: sql<boolean>`${covers.event} is not null`,
        mine: sql<boolean>`coalesce(${events.org}=${org},false)`,
        busy: inventory.busy,
        sold: sql<number>`coalesce(${inventory.sold},0)`.mapWith(Number),
      })
      .from(events)
      .innerJoin(venues, eq(venues.id, events.venue))
      .leftJoin(covers, eq(covers.event, events.id))
      .leftJoin(inventory, eq(inventory.event, events.id))
      .orderBy(events.starts);
  }

  private async organizerState(org: number | null) {
    if (org === null)
      return {
        org: null,
        venues: [],
        bookings: [],
        expenses: [],
        promotions: [],
      };
    const db = this.db;
    const owned = eq(events.org, org);
    const { name } = await one(
      db
        .select({ name: organizations.name })
        .from(organizations)
        .where(eq(organizations.id, org)),
    );
    const locations = await db
      .select({
        id: venues.id,
        name: venues.name,
        city: venues.city,
        layout: venues.layout,
        version: venues.version,
      })
      .from(venues)
      .where(eq(venues.org, org))
      .orderBy(venues.id);
    const bookings = await db
      .select({
        event: events.id,
        email: orders.email,
        paid: orders.paid,
        total: sql<number>`coalesce(${orders.total},0)`,
        title: events.title,
        label: seats.label,
        scanned: seats.scanned,
        id: orders.id,
      })
      .from(orders)
      .innerJoin(events, eq(events.id, orders.event))
      .innerJoin(seats, eq(seats.booking, orders.id))
      .where(and(owned, isNotNull(orders.paid)))
      .orderBy(desc(orders.paid));
    const costs = await db
      .select({
        id: expenses.id,
        event: events.id,
        description: expenses.description,
        amount: sql<number>`coalesce(${expenses.amount},0)`,
      })
      .from(expenses)
      .innerJoin(events, eq(events.id, expenses.event))
      .where(owned);
    const discounts = await db
      .select({
        event: events.id,
        code: promotions.code,
        discount: promotions.discount,
      })
      .from(promotions)
      .innerJoin(events, eq(events.id, promotions.event))
      .where(owned);
    return {
      org: name,
      venues: locations,
      bookings,
      expenses: costs,
      promotions: discounts,
    };
  }

  async state(staff: string, buyer: string) {
    const org = await organization(this.db, staff);
    const owned = eq(orders.buyer, buyer);
    const holds = await this.db
      .select({
        id: orders.id,
        event: orders.event,
        expires: orders.expires,
        total: orders.total,
        labels: sql<
          string[]
        >`array_agg(${seats.label} order by ${seats.label})`,
      })
      .from(orders)
      .innerJoin(seats, eq(seats.booking, orders.id))
      .where(and(owned, isNull(orders.paid), gt(orders.expires, sql`now()`)))
      .groupBy(orders.id)
      .orderBy(orders.expires);
    const tickets = await this.db
      .select({
        code: seats.code,
        label: seats.label,
        event: seats.event,
        scanned: seats.scanned,
      })
      .from(seats)
      .innerJoin(orders, eq(orders.id, seats.booking))
      .where(and(owned, isNotNull(orders.paid)));
    const organizer = await this.organizerState(org);
    return {
      ...organizer,
      events: await this.listings(org),
      tickets,
      holds,
      demo: config.demo,
      finance: summarizeFinance(organizer.bookings, organizer.expenses),
    };
  }
}
