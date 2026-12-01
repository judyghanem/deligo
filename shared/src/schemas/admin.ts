import { z } from 'zod';
import { phoneSchema } from './auth';

// Admin form validation (runs in the browser and again on the API before any
// procedure is called). Limits mirror the column sizes in milestone3base.sql.
// The Milestone 2 procedures stay the final authority and may still return a code.

const id = (msg: string) => z.coerce.number({ invalid_type_error: msg }).int().positive(msg);
const isoDate = (msg: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, msg).refine((v) => !Number.isNaN(Date.parse(v)), msg);
const required = (label: string, max: number) =>
  z.string({ required_error: `${label} is required.` }).trim().min(1, `${label} is required.`).max(max, `${label} can be at most ${max} characters.`);

export const ADMIN_ROLES = ['Super Admin', 'Zone Admin'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];
export const BUSINESS_STATUSES = ['Pending', 'Active', 'Suspended', 'Rejected'] as const;

/** Suspend_Business (4.4.d) - the reason is shown to the partner. */
export const adminSuspendSchema = z.object({
  reason: z.string().trim().min(1, 'Write the reason for the suspension.').max(255, 'The reason can be at most 255 characters.'),
});

/** Blacklist_Customer (4.4.j). */
export const adminBlacklistSchema = z.object({
  reason: z.string().trim().min(1, 'Write why this customer is being blacklisted.').max(255, 'The reason can be at most 255 characters.'),
});

/** Issue_Voucher (4.4.i). The customer is picked by name; the value is the id. */
export const adminVoucherSchema = z
  .object({
    customer_id: id('Choose a customer.'),
    promo_code: z
      .string()
      .trim()
      .min(1, 'Write a promo code.')
      .max(30, 'The promo code can be at most 30 characters.')
      .regex(/^\S+$/, 'The promo code cannot contain spaces.')
      .transform((v) => v.toUpperCase()),
    is_percentage: z.coerce.boolean(),
    amount: z.coerce.number({ invalid_type_error: 'Enter the amount.' }).positive('The amount must be above 0.').max(99999999, 'The amount is too large.'),
    expiry_date: isoDate('Choose the expiry date.').refine((v) => v >= new Date().toLocaleDateString('en-CA'), 'The expiry date cannot be in the past.'),
  })
  .refine((v) => !v.is_percentage || (v.amount >= 1 && v.amount <= 100), { message: 'A percentage must be between 1 and 100.', path: ['amount'] });
export type AdminVoucherInput = z.infer<typeof adminVoucherSchema>;

/** Create_Admin (4.4.a). A Zone Admin needs a zone; a Super Admin must not have one. */
export const adminCreateSchema = z
  .object({
    first_name: required('First name', 30),
    middle_name: z.string().trim().max(30, 'Middle name can be at most 30 characters.').optional().or(z.literal('')),
    last_name: required('Last name', 30),
    username: required('Username', 30).regex(/^\S+$/, 'Username cannot contain spaces.'),
    password: z.string().min(6, 'Password must be at least 6 characters.').max(30, 'Password can be at most 30 characters.'),
    email: required('Email', 100).email('Enter a valid email address.'),
    phone: phoneSchema,
    dob: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date.')
      .refine((v) => new Date(v) <= new Date(), 'Date of birth cannot be in the future.')
      .optional()
      .or(z.literal('')),
    role: z.enum(ADMIN_ROLES, { errorMap: () => ({ message: 'Choose the admin role.' }) }),
    zone_id: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).optional(),
  })
  .refine((v) => v.role !== 'Zone Admin' || (typeof v.zone_id === 'number' && v.zone_id > 0), {
    message: 'Choose the zone this admin will manage.',
    path: ['zone_id'],
  });
export type AdminCreateInput = z.infer<typeof adminCreateSchema>;

/** Assign_Admin_Zone (4.4.h). */
export const adminAssignZoneSchema = z.object({ zone_id: id('Choose a zone.') });

/** Create_Zone (4.4.f). */
export const adminZoneSchema = z.object({
  zone_name: z.string().trim().min(1, 'Write the zone name.').max(50, 'The zone name can be at most 50 characters.'),
  delivery_fee: z.coerce.number({ invalid_type_error: 'Enter the delivery fee.' }).min(0, 'The delivery fee must be 0 or more.').max(99999999, 'The fee is too large.'),
});
export type AdminZoneInput = z.infer<typeof adminZoneSchema>;

/** Update_Zone_Fee (4.4.g). */
export const adminZoneFeeSchema = z.object({
  delivery_fee: z.coerce.number({ invalid_type_error: 'Enter the delivery fee.' }).min(0, 'The delivery fee must be 0 or more.').max(99999999, 'The fee is too large.'),
});

/** A date range for the analytics reports (ZoneOrderReport, TopRiders). */
export const adminRangeSchema = z
  .object({ from: isoDate('Choose the start date.'), to: isoDate('Choose the end date.') })
  .refine((v) => v.from <= v.to, { message: 'The start date must be before the end date.', path: ['to'] });

/** One day for Daily_Revenue_Report. */
export const adminDaySchema = z.object({ date: isoDate('Choose a day.') });
