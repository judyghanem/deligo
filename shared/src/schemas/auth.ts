import { z } from 'zod';

/**
 * Form validation shared by the React forms and the Express API.
 * These checks run BEFORE the database is called (requirement 3.1.e). The
 * Milestone 2 procedures remain the final authority and may still return a code.
 * Lengths mirror the column sizes in the Users / Rider tables.
 */

const required = (label: string, max: number) =>
  z
    .string({ required_error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} can be at most ${max} characters.`);

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\d{11}$/, 'Phone number must be exactly 11 digits, e.g. 01012345678.');

const dobSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date.')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date.')
  .refine((v) => new Date(v) <= new Date(), 'Date of birth cannot be in the future.');

export const loginSchema = z.object({
  username: required('Username', 30),
  password: z.string().min(1, 'Password is required.').max(30, 'Password can be at most 30 characters.'),
});
export type LoginInput = z.infer<typeof loginSchema>;

const accountShape = {
  first_name: required('First name', 30),
  middle_name: z.string().trim().max(30, 'Middle name can be at most 30 characters.').optional().or(z.literal('')),
  last_name: required('Last name', 30),
  username: required('Username', 30).regex(/^\S+$/, 'Username cannot contain spaces.'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .max(30, 'Password can be at most 30 characters.'),
  email: required('Email', 100).email('Enter a valid email address.'),
  phone: phoneSchema,
  dob: dobSchema.optional().or(z.literal('')),
};

export const customerRegisterSchema = z.object(accountShape);
export const partnerRegisterSchema = z.object(accountShape);
export const riderRegisterSchema = z.object({
  ...accountShape,
  vehicle_type: required('Vehicle type', 30),
  plate_no: required('Plate number', 15),
  license_no: required('License number', 20),
  zone_id: z.coerce.number({ invalid_type_error: 'Choose your zone.' }).int().positive('Choose your zone.'),
});

export type CustomerRegisterInput = z.infer<typeof customerRegisterSchema>;
export type PartnerRegisterInput = z.infer<typeof partnerRegisterSchema>;
export type RiderRegisterInput = z.infer<typeof riderRegisterSchema>;

export const VEHICLE_TYPES = ['Motorcycle', 'Bicycle', 'Car', 'Scooter'] as const;
