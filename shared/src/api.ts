import type { Role } from './roles';

/** Every API response uses this envelope. */
export type ApiSuccess<T> = { ok: true; data: T; message?: string };
export type ApiFailure = {
  ok: false;
  /** Milestone 2 return code when the failure came from a procedure (Table 3.1). */
  code?: number;
  title: string;
  message: string;
  /** What the user can do to fix it. */
  fix?: string;
  /** Field-level validation messages, keyed by form field name. */
  fields?: Record<string, string>;
};
export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

export type SessionUser = {
  userId: number;
  role: Role;
  name: string;
  /** Admin only. */
  adminRole?: 'Super Admin' | 'Zone Admin';
  zoneId?: number | null;
  zoneName?: string | null;
};

export type Zone = { zone_id: number; zone_name: string; delivery_fee: number };
