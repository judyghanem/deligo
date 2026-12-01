import { z } from 'zod';

// Customer form validation (runs in the browser and again on the API before any
// procedure is called). Limits mirror the column sizes in milestone3base.sql.

const id = (msg: string) => z.coerce.number({ invalid_type_error: msg }).int().positive(msg);

export const addressSchema = z.object({
  description: z.string().trim().min(1, 'Write the address.').max(150, 'Address can be at most 150 characters.'),
  zone_id: id('Choose the zone of this address.'),
});
export type AddressInput = z.infer<typeof addressSchema>;

export const cardSchema = z.object({
  card_no: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, ''))
    .pipe(z.string().regex(/^\d{16}$/, 'Card number must be exactly 16 digits.')),
  card_holder_name: z.string().trim().min(1, 'Write the name on the card.').max(100, 'Name can be at most 100 characters.'),
  /** YYYY-MM from a month picker; the card is valid until the end of that month. */
  expiry: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Choose the expiry month.')
    .refine((v) => {
      const [y, m] = v.split('-').map(Number);
      return new Date(y, m, 0) >= new Date(new Date().toDateString());
    }, 'This card has expired.'),
});
export type CardInput = z.infer<typeof cardSchema>;

export const addToCartSchema = z.object({
  product_id: id('Choose a product.'),
  quantity: z.coerce.number().int('Quantity must be a whole number.').min(1, 'Quantity must be at least 1.').max(10, 'You can order at most 10 of one product.'),
  notes: z.string().trim().max(255, 'Notes can be at most 255 characters.').optional().or(z.literal('')),
});
export type AddToCartInput = z.infer<typeof addToCartSchema>;

export const quantitySchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1.').max(10, 'You can order at most 10 of one product.'),
});

export const PAYMENT_METHODS = ['Cash', 'Card', 'Wallet'] as const;
export const checkoutSchema = z
  .object({
    payment_method: z.enum(PAYMENT_METHODS, { errorMap: () => ({ message: 'Choose how you want to pay.' }) }),
    card_id: z.coerce.number().int().positive().optional().nullable(),
    voucher_id: z.coerce.number().int().positive().optional().nullable(),
  })
  .refine((v) => v.payment_method !== 'Card' || !!v.card_id, { message: 'Choose one of your saved cards.', path: ['card_id'] });
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const feedbackSchema = z.object({
  headline: z.string().trim().min(1, 'Write a short headline.').max(100, 'Headline can be at most 100 characters.'),
  description: z.string().trim().max(500, 'Feedback can be at most 500 characters.').optional().or(z.literal('')),
  rating: z.coerce.number().int().min(1, 'Choose a rating from 1 to 5.').max(5, 'Choose a rating from 1 to 5.'),
});
export type FeedbackInput = z.infer<typeof feedbackSchema>;

export const riderRatingSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Choose a rating from 1 to 5.').max(5, 'Choose a rating from 1 to 5.'),
});

export const reorderSchema = z.object({ address_id: id('Choose an address.') });

export const favoriteSchema = z.object({
  item_type: z.enum(['Business', 'Product']),
  item_id: id('Choose an item.'),
});
