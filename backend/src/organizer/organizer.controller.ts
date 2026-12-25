import { Body, Controller, Post, HttpCode } from "@nestjs/common";
import { CurrentActor, type Actor } from "../auth/identity.guard";
import { OrganizerService } from "./organizer.service";
import * as schemas from "./organizer.schemas";

@Controller()
export class OrganizerController {
  constructor(private readonly service: OrganizerService) {}

  @Post("venue")
  venue(
    @CurrentActor() actor: Actor,
    @Body({ schema: schemas.venue }) input: schemas.Venue,
  ) {
    return this.service.venue(actor.staff, input);
  }

  @Post("publish")
  publish(
    @CurrentActor() actor: Actor,
    @Body({ schema: schemas.event }) input: schemas.Publication,
  ) {
    return this.service.publish(actor.staff, input);
  }

  @Post("expense")
  expense(
    @CurrentActor() actor: Actor,
    @Body({ schema: schemas.expense }) input: schemas.Expense,
  ) {
    return this.service.expense(actor.staff, input);
  }

  @Post("promo")
  promo(
    @CurrentActor() actor: Actor,
    @Body({ schema: schemas.promotion }) input: schemas.Promotion,
  ) {
    return this.service.promo(actor.staff, input);
  }

  @Post("scan")
  @HttpCode(200)
  scan(
    @CurrentActor() actor: Actor,
    @Body({ schema: schemas.scan }) input: schemas.Scan,
  ) {
    return this.service.scan(actor.staff, input);
  }
}
