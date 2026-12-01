import { z } from 'zod';

// Partner form validation (browser + API, before any procedure is called).
// Limits follow the Business / Product columns in milestone3base.sql. Business
// rules (one business per partner, discount <= 50% of price, suspended business
// cannot edit products) stay in the procedures and come back as return codes.

const time = (label: string) => z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, `${label} must be a time like 09:00.`);
const phone = z.string().trim().regex(/^\d{11}$/, 'Phone number must be exactly 11 digits.');
const website = z
  .string()
  .trim()
  .max(255, 'Website can be at most 255 characters.')
  .regex(/^[^\s]+\.[^\s]+$/, 'Enter a website like www.example.com.');

export const BUSINESS_TYPES = ['Restaurant', 'Pharmacy'] as const;

export const registerBusinessSchema = z
  .object({
    name: z.string().trim().min(1, 'Business name is required.').max(100, 'Name can be at most 100 characters.'),
    description: z.string().trim().max(255, 'Description can be at most 255 characters.').optional().or(z.literal('')),
    link_website: website.optional().or(z.literal('')),
    zone_id: z.coerce.number({ invalid_type_error: 'Choose the zone of your business.' }).int().positive('Choose the zone of your business.'),
    opening_hour: time('Opening hour'),
    closing_hour: time('Closing hour'),
    expected_delivery_time: z.coerce
      .number({ invalid_type_error: 'Enter the delivery time in minutes.' })
      .int('Use whole minutes.')
      .min(1, 'Delivery time must be more than 0 minutes.')
      .max(600, 'Delivery time looks too long.'),
    phone: phone.optional().or(z.literal('')),
    business_type: z.enum(BUSINESS_TYPES, { errorMap: () => ({ message: 'Choose Restaurant or Pharmacy.' }) }),
    cuisine_type: z.string().trim().max(50).optional().or(z.literal('')),
    food_category: z.string().trim().max(50).optional().or(z.literal('')),
    pharmacy_type: z.string().trim().max(50).optional().or(z.literal('')),
  })
  .superRefine((v, ctx) => {
    if (v.business_type === 'Restaurant') {
      if (!v.cuisine_type) ctx.addIssue({ code: 'custom', path: ['cuisine_type'], message: 'Restaurants need a cuisine type.' });
      if (!v.food_category) ctx.addIssue({ code: 'custom', path: ['food_category'], message: 'Restaurants need a food category.' });
    }
    if (v.business_type === 'Pharmacy' && !v.pharmacy_type)
      ctx.addIssue({ code: 'custom', path: ['pharmacy_type'], message: 'Pharmacies need a pharmacy type.' });
  });
export type RegisterBusinessInput = z.infer<typeof registerBusinessSchema>;

export const updateBusinessSchema = z
  .object({
    opening_hour: time('Opening hour').optional().or(z.literal('')),
    closing_hour: time('Closing hour').optional().or(z.literal('')),
    link_website: website.optional().or(z.literal('')),
    phone: phone.optional().or(z.literal('')),
  })
  .refine((v) => !!(v.opening_hour || v.closing_hour || v.link_website || v.phone), { message: 'Change at least one field.', path: ['_'] });
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;

export const productSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required.').max(100, 'Name can be at most 100 characters.'),
  description: z.string().trim().max(255, 'Description can be at most 255 characters.').optional().or(z.literal('')),
  category: z.string().trim().min(1, 'Category is required.').max(50, 'Category can be at most 50 characters.'),
  price: z.coerce.number({ invalid_type_error: 'Enter a price.' }).positive('Price must be more than 0.').max(99_999_999, 'Price is too large.'),
  is_available: z.coerce.boolean(),
});
export type ProductInput = z.infer<typeof productSchema>;

export const productStatusSchema = z.object({ is_available: z.boolean() });
export const promotionSchema = z.object({
  discount_amount: z.coerce.number({ invalid_type_error: 'Enter a discount amount.' }).min(0, 'Discount cannot be negative.'),
});

export const salesPeriodSchema = z
  .object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a start date.'),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose an end date.'),
  })
  .refine((v) => v.from <= v.to, { message: 'The start date must be before the end date.', path: ['to'] });
