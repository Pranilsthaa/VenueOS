import { Injectable, ConflictException } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq, gt, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { type DB, one } from "../database/database";
import { events, orders, promotions, seats } from "../database/schema";
import type { Reservation, Payment, Release } from "./booking.schemas";
import { selection, orderTotal } from "./pricing";

const now = sql`now()`;

@Injectable()
export class BookingService {
  constructor(@InjectDrizzle() private readonly db: DB) {}

  async hold(buyer: string, input: Reservation) {
    const { id, promo } = input;
    return this.db.transaction(async (tx) => {
      const event = await one(
        tx
          .select({ general: events.general, price: events.price })
          .from(events)
          .where(and(eq(events.id, id), gt(events.starts, now)))
          .for("update"),
      );
      if (event.price === null)
        throw new ConflictException("Ticket price unavailable");
      const choice = selection(event.general, input);

      // General admission and assigned seats must reclaim exactly the same inventory.
      const expired = tx
        .select({ id: orders.id })
        .from(orders)
        .where(and(isNull(orders.paid), lte(orders.expires, now)));
      const available = and(
        eq(seats.event, id),
        or(isNull(seats.booking), inArray(seats.booking, expired)),
      );
      let labels: string[];
      if (choice.kind === "reserved") labels = choice.labels;
      else {
        const free = await tx
          .select({ label: seats.label })
          .from(seats)
          .where(available)
          .orderBy(seats.label)
          .limit(choice.quantity);
        if (free.length !== choice.quantity)
          throw new ConflictException("Insufficient capacity");
        labels = free.map((seat) => seat.label);
      }
      let discount = 0;
      if (promo) {
        const promotion = await one(
          tx
            .select({ discount: promotions.discount })
            .from(promotions)
            .where(and(eq(promotions.event, id), eq(promotions.code, promo))),
        );
        if (promotion.discount === null)
          throw new ConflictException("Invalid promotion");
        discount = promotion.discount;
      }
      const order = await one(
        tx
          .insert(orders)
          .values({
            id: crypto.randomUUID(),
            event: id,
            buyer,
            expires: sql`now()+interval '10 minutes'`,
            total: orderTotal(event.price, labels.length, discount),
            promotion: promo || null,
          })
          .returning({
            id: orders.id,
            total: orders.total,
            expires: orders.expires,
          }),
      );
      const assigned = await tx
        .update(seats)
        .set({ booking: order.id })
        .where(and(available, inArray(seats.label, labels)))
        .returning({ label: seats.label });
      if (assigned.length !== labels.length)
        throw new ConflictException("Seat unavailable. Please reselect.");
      return order;
    });
  }

  async pay(buyer: string, { id, email }: Payment) {
    return this.db.transaction(async (tx) => {
      const owned = and(eq(orders.id, id), eq(orders.buyer, buyer));
      const order = await one(
        tx
          .select({ paid: orders.paid })
          .from(orders)
          .where(owned)
          .for("update"),
      );
      if (!order.paid) {
        await one(
          tx
            .update(orders)
            .set({ paid: now, email })
            .where(and(owned, gt(orders.expires, now)))
            .returning({ id: orders.id }),
        );
        await tx
          .update(seats)
          .set({ code: sql`gen_random_uuid()` })
          .where(eq(seats.booking, id));
      }
      return tx
        .select({ label: seats.label, code: seats.code })
        .from(seats)
        .where(eq(seats.booking, id));
    });
  }

  release(buyer: string, { id }: Release) {
    return one(
      this.db
        .update(orders)
        .set({ expires: now })
        .where(
          and(eq(orders.id, id), eq(orders.buyer, buyer), isNull(orders.paid)),
        )
        .returning({ id: orders.id }),
    );
  }
}
