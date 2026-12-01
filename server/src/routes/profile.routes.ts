// Home-page profile for each role (3.2.a, 3.4, 3.5.a). Each router is guarded by
// role on the server; the id always comes from the session.
import { Router } from 'express';
import { loadAdmin, me, requireRole } from '../auth/guards';
import { p, queryOne } from '../db/exec';
import { AppError } from '../errors/AppError';

export const customerProfileRouter = Router().use(requireRole('customer'));
customerProfileRouter.get('/profile', async (req, res) => {
  const row = await queryOne('SELECT * FROM dbo.h_CustomerProfile(@id)', { id: p.int(me(req)) });
  if (!row) throw AppError.notFound('Your profile');
  res.json({ ok: true, data: { ...row, wallet_balance: Number(row.wallet_balance) } });
});

export const partnerProfileRouter = Router().use(requireRole('partner'));
partnerProfileRouter.get('/profile', async (req, res) => {
  const row = await queryOne('SELECT * FROM dbo.h_PartnerProfile(@id)', { id: p.int(me(req)) });
  if (!row) throw AppError.notFound('Your profile');
  res.json({ ok: true, data: row });
});

export const riderProfileRouter = Router().use(requireRole('rider'));
riderProfileRouter.get('/profile', async (req, res) => {
  const row = await queryOne('SELECT * FROM dbo.h_RiderProfile(@id)', { id: p.int(me(req)) });
  if (!row) throw AppError.notFound('Your profile');
  res.json({ ok: true, data: row });
});

export const adminProfileRouter = Router().use(requireRole('admin'), loadAdmin);
adminProfileRouter.get('/profile', (req, res) => {
  res.json({ ok: true, data: req.admin });
});
