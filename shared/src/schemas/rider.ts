import { z } from 'zod';

// Rider input validation (runs in the browser and again on the API).

export const availabilitySchema = z.object({
  is_available: z.boolean({ required_error: 'Pick Online or Offline.', invalid_type_error: 'Pick Online or Offline.' }),
});
export type AvailabilityInput = z.infer<typeof availabilitySchema>;

const day = (msg: string) =>
  z
    .string({ required_error: msg })
    .regex(/^\d{4}-\d{2}-\d{2}$/, msg)
    .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00`).getTime()), msg);

/** A period for My_Earnings (4.7.e) and My_Delivery_History (4.7.g). Dates are YYYY-MM-DD. */
export const periodSchema = z
  .object({
    from: day('Choose the start date.'),
    to: day('Choose the end date.'),
  })
  .refine((v) => v.from <= v.to, { message: 'The end date must be on or after the start date.', path: ['to'] });
export type PeriodInput = z.infer<typeof periodSchema>;
