import type { Reservation } from "./booking.schemas";
import { BadRequestException } from "@nestjs/common";

export function selection(general: boolean, request: Reservation) {
  if (general && request.quantity)
    return { kind: "general" as const, quantity: request.quantity };
  if (!general && request.labels)
    return { kind: "reserved" as const, labels: request.labels };
  throw new BadRequestException(
    general ? "Choose an admission quantity" : "Choose seats",
  );
}

// Prices are integer paisa. Round once for the entire group.
export function orderTotal(price: number, count: number, discount: number) {
  return Math.round((price * count * (100 - discount)) / 100);
}
