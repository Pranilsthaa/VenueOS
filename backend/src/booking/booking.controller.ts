import { Body, Controller, Post, HttpCode } from "@nestjs/common";
import { CurrentActor, type Actor } from "../auth/identity.guard";
import { BookingService } from "./booking.service";
import * as schemas from "./booking.schemas";

@Controller()
export class BookingController {
  constructor(private readonly service: BookingService) {}

  @Post("hold")
  hold(
    @CurrentActor() actor: Actor,
    @Body({ schema: schemas.reservation }) input: schemas.Reservation,
  ) {
    return this.service.hold(actor.buyer, input);
  }

  @Post("pay")
  @HttpCode(200)
  pay(
    @CurrentActor() actor: Actor,
    @Body({ schema: schemas.payment }) input: schemas.Payment,
  ) {
    return this.service.pay(actor.buyer, input);
  }

  @Post("release")
  @HttpCode(200)
  release(
    @CurrentActor() actor: Actor,
    @Body({ schema: schemas.release }) input: schemas.Release,
  ) {
    return this.service.release(actor.buyer, input);
  }
}
