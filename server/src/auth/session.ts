// Session = signed, httpOnly cookie holding only { uid, role }.
// The browser cannot read or forge it; the user's identity always comes from here,
// never from IDs sent by the client (requirement 3.1.d).
import cookieSession from 'cookie-session';
import type { RequestHandler } from 'express';
import type { Role } from '@deligo/shared';
import { config } from '../config';

/** uid + role + username. The username is re-checked against h_GetUserId on every request. */
export type SessionData = { uid?: number; role?: Role; un?: string };

export const sessionMiddleware: RequestHandler = cookieSession({
  name: 'deligo.sid',
  keys: [config.sessionSecret],
  httpOnly: true,
  sameSite: 'lax',
  secure: config.isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000,
}) as unknown as RequestHandler;

export function readSession(req: Express.Request): SessionData {
  return ((req as unknown as { session?: SessionData }).session ?? {}) as SessionData;
}

export function writeSession(req: Express.Request, data: SessionData | null) {
  (req as unknown as { session: SessionData | null }).session = data;
}
