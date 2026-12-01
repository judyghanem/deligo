import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  ROLES,
  customerRegisterSchema,
  loginSchema,
  partnerRegisterSchema,
  riderRegisterSchema,
  type ApiSuccess,
  type SessionUser,
} from '@deligo/shared';
import * as auth from '../services/auth.service';
import { readSession, writeSession } from '../auth/session';
import { AppError } from '../errors/AppError';

export const authRouter = Router();

const roleParam = z.enum(ROLES);
const registerSchemas = {
  customer: customerRegisterSchema,
  partner: partnerRegisterSchema,
  rider: riderRegisterSchema,
} as const;

// Slow down password guessing: 10 FAILED attempts per 10 minutes per IP.
// Successful logins are not counted, so switching accounts in a demo is never blocked.
const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({
      ok: false,
      title: 'Too many attempts',
      message: 'You tried to log in too many times.',
      fix: 'Wait a few minutes, then try again.',
    }),
});

async function signIn(req: Express.Request, role: z.infer<typeof roleParam>, userId: number, username: string): Promise<SessionUser> {
  const user = await auth.loadSessionUser(role, userId);
  if (!user) throw AppError.unauthorized();
  writeSession(req, { uid: userId, role, un: username });
  return user;
}

authRouter.post('/:role/login', loginLimiter, async (req, res) => {
  const role = roleParam.parse(req.params.role);
  const { username, password } = loginSchema.parse(req.body);
  const userId = await auth.login(role, username, password);
  const user = await signIn(req, role, userId, username);
  res.json({ ok: true, data: user, message: `Welcome back, ${user.name.split(' ')[0]}!` } satisfies ApiSuccess<SessionUser>);
});

authRouter.post('/:role/register', async (req, res) => {
  const role = z.enum(['customer', 'partner', 'rider']).parse(req.params.role);
  const input = registerSchemas[role].parse(req.body);
  if (role === 'customer') await auth.registerCustomer(input as z.infer<typeof customerRegisterSchema>);
  else if (role === 'partner') await auth.registerPartner(input as z.infer<typeof partnerRegisterSchema>);
  else await auth.registerRider(input as z.infer<typeof riderRegisterSchema>);

  // Registration succeeded (return code 0): sign the new user in through the normal login path.
  const userId = await auth.login(role, input.username, input.password);
  const user = await signIn(req, role, userId, input.username);
  res.status(201).json({ ok: true, data: user, message: `Welcome to DeliGo, ${input.first_name}!` } satisfies ApiSuccess<SessionUser>);
});

authRouter.post('/logout', (req, res) => {
  writeSession(req, null);
  res.json({ ok: true, data: null, message: 'You are logged out.' } satisfies ApiSuccess<null>);
});

/** Who is signed in. Re-reads the profile so a blacklisted or removed account is signed out. */
authRouter.get('/me', async (req, res) => {
  const s = readSession(req);
  if (!s.uid || !s.role) {
    res.json({ ok: true, data: null } satisfies ApiSuccess<null>);
    return;
  }
  // The username must still belong to this id (protects against stale cookies after a DB rebuild).
  const valid = s.un && (await auth.userIdOf(s.un)) === s.uid;
  const user = valid ? await auth.loadSessionUser(s.role, s.uid) : null;
  if (!user) writeSession(req, null);
  res.json({ ok: true, data: user } satisfies ApiSuccess<SessionUser | null>);
});
