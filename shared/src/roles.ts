export const ROLES = ['customer', 'partner', 'rider', 'admin'] as const;
export type Role = (typeof ROLES)[number];

/** Roles that can self-register. Admins are created by a Super Admin (Create_Admin). */
export const REGISTRABLE_ROLES = ['customer', 'partner', 'rider'] as const;
export type RegistrableRole = (typeof REGISTRABLE_ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  customer: 'Customer',
  partner: 'Partner',
  rider: 'Rider',
  admin: 'Admin',
};
