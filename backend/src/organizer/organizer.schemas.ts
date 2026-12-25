import { z } from "zod";
const name = z.string().trim().min(2).max(90);
const layout = z
  .array(
    z.object({
      x: z.number().min(0).max(600),
      y: z.number().min(0).max(400),
      label: z.string().regex(/^[A-Z][0-9]{1,3}$/),
    }),
  )
  .min(1)
  .max(300)
  .refine((a) => new Set(a.map((s) => s.label)).size === a.length);
export const venue = z.object({
  name,
  city: name,
  layout,
  id: z.int().positive().optional(),
  version: z.int().positive().optional(),
});
export const event = z.object({
  title: name,
  general: z.boolean().default(false),
  cover: z
    .string()
    .max(85000)
    .regex(/^\/9j\/[a-zA-Z0-9+/=]+$/)
    .optional(),
  starts: z.iso.datetime(),
  price: z.int().min(1).max(100000000),
  venue: z.int(),
});

export const scan = z.object({ code: z.uuid() });
export const expense = z.object({
  event: z.int(),
  description: z.string().trim().min(2).max(80),
  amount: z.int().positive(),
});
export const promotion = z.object({
  event: z.int(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{3,30}$/),
  discount: z.int().min(1).max(100),
});
export type Venue = z.infer<typeof venue>;
export type Publication = z.infer<typeof event>;
export type Scan = z.infer<typeof scan>;

export type Expense = z.infer<typeof expense>;
export type Promotion = z.infer<typeof promotion>;
