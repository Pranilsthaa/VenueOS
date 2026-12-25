import { Injectable, NotFoundException } from "@nestjs/common";
import { PGlite } from "@electric-sql/pglite";
import { config } from "../config";
import { one, rows, organization } from "../database/database";
import { summarizeFinance, type PaidSeat, type ExpenseEntry } from "./finance";

@Injectable()
export class WorkspaceService {
  constructor(private readonly db: PGlite) {}

  health() {
    return one<{ ready: boolean }>(this.db, "select true as ready");
  }

  async cover(id: number) {
    const [cover] = await rows<{ jpeg: Uint8Array }>(
      this.db,
      "select jpeg from covers where event=$1",
      id,
    );
    if (!cover) throw new NotFoundException("Cover not found");
    return Buffer.from(cover.jpeg);
  }

  async state(staff: string, buyer: string) {
    const db = this.db;
    const org = await organization(db, staff);
    const events = await rows(
      db,
      `select e.id, e.title, e.starts, e.price, e.general, e.layout, v.name, v.city,
              exists(select 1 from covers where event=e.id) as cover,
              coalesce(e.org=$1,false) as mine,
              (select json_agg(s.label) from seats s
               join orders o on o.id=s.booking
               where s.event=e.id and (o.paid is not null or o.expires>now())) as busy,
              (select count(*)::int from seats s
               where s.event=e.id and s.code is not null) as sold
       from events e join venues v on v.id=e.venue
       order by e.starts`,
      org,
    );
    const holds = await rows(
      db,
      `select o.id, o.event, o.expires, o.total, array_agg(s.label order by s.label) as labels
       from orders o join seats s on s.booking=o.id
       where o.buyer=$1 and o.paid is null and o.expires>now()
       group by o.id order by o.expires`,
      buyer,
    );
    const tickets = await rows(
      db,
      "select s.code,s.label,s.event,s.scanned from seats s join orders o on o.id=s.booking where o.buyer=$1 and o.paid is not null",
      buyer,
    );
    const venues = await rows(
      db,
      "select id,name,city,layout,version from venues where org=$1 order by id",
      org,
    );
    const bookings = await rows<PaidSeat>(
      db,
      `select o.event,o.email,o.paid,o.total,e.title,s.label,s.scanned,o.id
       from orders o
       join events e on e.id=o.event
       join seats s on s.booking=o.id
       where e.org=$1 and o.paid is not null
       order by o.paid desc`,
      org,
    );
    const expenses = await rows<ExpenseEntry>(
      db,
      "select x.id,x.event,x.description,x.amount from expenses x join events e on x.event=e.id where e.org=$1",
      org,
    );
    return {
      events,
      tickets,
      holds,
      venues,
      bookings,
      expenses,
      demo: config.demo,
      finance: summarizeFinance(bookings, expenses),
      promotions: await rows(
        db,
        "select x.event,x.code,x.discount from promotions x join events e on x.event=e.id where e.org=$1",
        org,
      ),

      org: org
        ? (await one(db, "select name from organizations where id=$1", org))
            .name
        : null,
    };
  }
}
