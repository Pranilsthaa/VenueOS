import { Injectable, ConflictException } from "@nestjs/common";
import { PGlite } from "@electric-sql/pglite";
import { rows, one } from "../database/database";
import type { Reservation, Payment, Release } from "./booking.schemas";
import { selection, orderTotal } from "./pricing";
// Both admission modes must agree on which seats can be reclaimed.
const available = `(booking is null or booking in (
  select id from orders where paid is null and expires <= now()
))`;

@Injectable()
export class BookingService {
  constructor(private readonly db: PGlite) {}

  async hold(buyer: string, input: Reservation) {
    const { id, promo } = input;
    return this.db.transaction(async (t) => {
      const event = await one<{ general: boolean; price: number }>(
        t,
        "select general, price from events where id=$1 and starts>now() for update",
        id,
      );
      const choice = selection(event.general, input);
      let labels: string[];
      if (choice.kind === "reserved") {
        labels = choice.labels;
      } else {
        const seats = await rows<{ label: string }>(
          t,
          `select label from seats where event=$1 and ${available}
           order by label limit $2`,
          id,
          choice.quantity,
        );
        if (seats.length !== choice.quantity)
          throw new ConflictException("Insufficient capacity");
        labels = seats.map((seat) => seat.label);
      }
      const discount = promo
        ? (
            await one<{ discount: number }>(
              t,
              "select discount from promotions where event=$1 and code=$2",
              id,
              promo,
            )
          ).discount
        : 0;
      const order = await one<{ id: string; total: number; expires: Date }>(
        t,
        `insert into orders(id,event,buyer,expires,total,promotion)
         values ($1,$2,$3,now()+interval '10 minutes',$4,$5)
         returning id,total,expires`,
        crypto.randomUUID(),
        id,
        buyer,
        orderTotal(event.price, labels.length, discount),
        promo || null,
      );
      const assigned = await rows(
        t,
        `update seats set booking=$1
         where event=$2 and label=any($3::text[]) and ${available}
         returning label`,
        order.id,
        id,
        labels,
      );
      if (assigned.length !== labels.length)
        throw new ConflictException("Seat unavailable. Please reselect.");
      return order;
    });
  }

  async pay(buyer: string, { id, email }: Payment) {
    return this.db.transaction(async (t) => {
      const order = await one<{ paid: Date | null }>(
        t,
        "select paid from orders where id=$1 and buyer=$2 for update",
        id,
        buyer,
      );
      if (!order.paid) {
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
      return rows<{ label: string; code: string }>(
        t,
        "select label,code from seats where booking=$1",
        id,
      );
    });
  }
  release(buyer: string, { id }: Release) {
    return one(
      this.db,
      "update orders set expires=now() where id=$1 and buyer=$2 and paid is null returning id",
      id,
      buyer,
    );
  }
}
