import { Injectable, ForbiddenException } from "@nestjs/common";
import { PGlite } from "@electric-sql/pglite";
import { one, organization } from "../database/database";
import { saveVenue, publish } from "./events.queries";
import type {
  Venue,
  Publication,
  Expense,
  Promotion,
  Scan,
} from "./organizer.schemas";

@Injectable()
export class OrganizerService {
  constructor(private readonly db: PGlite) {}

  private async membership(staff: string) {
    const org = await organization(this.db, staff);
    if (org === null) throw new ForbiddenException();
    return org;
  }

  async venue(staff: string, input: Venue) {
    return saveVenue(this.db, await this.membership(staff), input);
  }

  async publish(staff: string, input: Publication) {
    return publish(this.db, await this.membership(staff), input);
  }

  async expense(staff: string, input: Expense) {
    return one(
      this.db,
      "insert into expenses(event,description,amount) select id,$3,$4 from events where org=$1 and id=$2 returning id",
      await this.membership(staff),
      input.event,
      input.description,
      input.amount,
    );
  }

  async promo(staff: string, input: Promotion) {
    return one(
      this.db,
      "insert into promotions(event,code,discount) select id,$3,$4 from events where org=$1 and id=$2 returning code",
      await this.membership(staff),
      input.event,
      input.code,
      input.discount,
    );
  }

  async scan(staff: string, { code }: Scan) {
    return one(
      this.db,
      "update seats s set scanned=now() from events e where e.id=s.event and e.org=$1 and s.code=$2 and scanned is null returning s.label,e.title",
      await this.membership(staff),
      code,
    );
  }
}
