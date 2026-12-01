// Role guards. Enforced on the server for every protected route - hiding a button
// in the UI is never the only protection.
import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@deligo/shared';
import { AppError } from '../errors/AppError';
import { readSession } from './session';
import { queryOne, scalar, p } from '../db/exec';

export type AuthUser = { userId: number; role: Role };
export type AdminContext = {
  admin_id: number;
  admin_name: string;
  role: 'Super Admin' | 'Zone Admin';
  zone_id: number | null;
  zone_name: string | null;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
      admin?: AdminContext;
    }
  }
}

/** Require a signed-in user of one of the given roles. */
export function requireRole(...roles: Role[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const s = readSession(req);
    if (!s.uid || !s.role || !s.un) return next(AppError.unauthorized());
    if (!roles.includes(s.role)) return next(AppError.forbidden('This page is not available for your account type.'));
    // The cookie's id must still belong to its username (h_GetUserId); a stale cookie is rejected.
    const current = await scalar<number>('SELECT dbo.h_GetUserId(@u) AS v', { u: p.str(s.un, 30) });
    if (current !== s.uid) return next(AppError.unauthorized());
    req.user = { userId: s.uid, role: s.role };
    next();
  };
}

/** Admin routes: load the admin's role and zone from h_AdminProfile on every request,
 *  so a zone change by the Super Admin applies immediately. */
export async function loadAdmin(req: Request, _res: Response, next: NextFunction) {
  const admin = await queryOne<AdminContext>('SELECT * FROM dbo.h_AdminProfile(@id)', { id: p.int(req.user!.userId) });
  if (!admin) return next(AppError.unauthorized());
  req.admin = admin;
  next();
}

export function requireSuperAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.admin?.role !== 'Super Admin') return next(AppError.forbidden('Only a Super Admin can do this.'));
  next();
}

/** The signed-in user's ID. Only ever read from the session. */
export const me = (req: Request) => req.user!.userId;
