import { z } from "zod";
export const reservation = z.object({
  id: z.int(),
  promo: z.string().trim().toUpperCase().max(30).optional(),
  labels: z.array(z.string().max(5)).min(1).max(10).optional(),
  quantity: z.int().min(1).max(10).optional(),
});
export const payment = z.object({ id: z.uuid(), email: z.email() });
export const release = z.object({ id: z.uuid() });
export type Reservation = z.infer<typeof reservation>;
export type Payment = z.infer<typeof payment>;
export type Release = z.infer<typeof release>;
