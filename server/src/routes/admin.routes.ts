// Admin API (requirements 3.2 and 3.3). Every route needs a signed-in admin; the
// admin id always comes from the session (me(req)), role and zone from loadAdmin.
// Super-Admin-only actions are refused here (requireSuperAdmin -> 403) AND by the
// procedure itself (-3), so hiding the button is never the only protection.
import { Router } from 'express';
import { z } from 'zod';
import {
  adminAssignZoneSchema,
  adminBlacklistSchema,
  adminCreateSchema,
  adminDaySchema,
  adminRangeSchema,
  adminSuspendSchema,
  adminVoucherSchema,
  adminZoneFeeSchema,
  adminZoneSchema,
  BUSINESS_STATUSES,
  BUSINESS_TYPES,
} from '@deligo/shared';
import { loadAdmin, me, requireRole, requireSuperAdmin } from '../auth/guards';
import * as read from '../services/admin.read';
import * as write from '../services/admin.write';

export const adminRouter = Router().use(requireRole('admin'), loadAdmin);

const idParam = (v: unknown) => z.coerce.number().int().positive().parse(v);
const ok = <T>(data: T, message?: string) => ({ ok: true as const, data, message });

/* 3.3.a dashboard */
adminRouter.get('/dashboard', async (req, res) => res.json(ok(await read.dashboard(me(req)))));

/* 3.2.b / c businesses */
adminRouter.get('/businesses/pending', async (req, res) => res.json(ok(await read.pendingBusinesses(me(req)))));
adminRouter.get('/businesses/suspended', async (req, res) => res.json(ok(await read.suspendedBusinesses(me(req)))));
adminRouter.get('/businesses', async (req, res) => {
  const status = z.enum(BUSINESS_STATUSES).optional().parse(req.query.status || undefined);
  const type = z.enum(BUSINESS_TYPES).optional().parse(req.query.type || undefined);
  res.json(ok(await read.allBusinesses(me(req), { status, type })));
});
adminRouter.post('/businesses/:id/approve', async (req, res) => {
  await write.approveBusiness(me(req), idParam(req.params.id));
  res.json(ok(null, 'Business approved. It is now Active and visible to customers.'));
});
adminRouter.post('/businesses/:id/reject', async (req, res) => {
  await write.rejectBusiness(me(req), idParam(req.params.id));
  res.json(ok(null, 'Business rejected. The partner can register again.'));
});
adminRouter.post('/businesses/:id/suspend', async (req, res) => {
  const { reason } = adminSuspendSchema.parse(req.body);
  await write.suspendBusiness(me(req), idParam(req.params.id), reason);
  res.json(ok(null, 'Business suspended. Its products are hidden and its open orders were cancelled and refunded.'));
});
adminRouter.post('/businesses/:id/reinstate', requireSuperAdmin, async (req, res) => {
  await write.reinstateBusiness(me(req), idParam(req.params.id));
  res.json(ok(null, 'Business reinstated. The partner can switch its products back on.'));
});

/* 3.2.e / f customers & vouchers */
adminRouter.get('/customers', async (req, res) => res.json(ok(await read.customers(me(req)))));
adminRouter.post('/customers/:id/blacklist', async (req, res) => {
  const { reason } = adminBlacklistSchema.parse(req.body);
  await write.blacklistCustomer(me(req), idParam(req.params.id), reason);
  res.json(ok(null, 'Customer blacklisted. Their open orders were cancelled and refunded, and their unused vouchers removed.'));
});
adminRouter.post('/customers/:id/lift', async (req, res) => {
  await write.liftBlacklist(me(req), idParam(req.params.id));
  res.json(ok(null, 'Blacklist lifted. The customer can order again.'));
});
adminRouter.get('/vouchers', async (_req, res) => res.json(ok(await read.activeVouchers())));
adminRouter.post('/vouchers', async (req, res) => {
  const i = adminVoucherSchema.parse(req.body);
  await write.issueVoucher(me(req), i);
  res.json(ok(null, `Voucher ${i.promo_code} issued.`));
});

/* 3.2.d admins (list for everyone, changes for Super Admins) */
adminRouter.get('/admins', async (_req, res) => res.json(ok(await read.admins())));
adminRouter.post('/admins', requireSuperAdmin, async (req, res) => {
  const i = adminCreateSchema.parse(req.body);
  await write.createAdmin(me(req), i);
  res.json(ok(null, `${i.role} ${i.first_name} ${i.last_name} created. They can log in with username ${i.username}.`));
});
adminRouter.post('/admins/:id/zone', requireSuperAdmin, async (req, res) => {
  const { zone_id } = adminAssignZoneSchema.parse(req.body);
  await write.assignAdminZone(me(req), idParam(req.params.id), zone_id);
  res.json(ok(null, 'Zone Admin moved. The new zone applies from their next action.'));
});

/* 3.3.b zones */
adminRouter.get('/zones', async (_req, res) => res.json(ok(await read.zones())));
adminRouter.post('/zones', requireSuperAdmin, async (req, res) => {
  const i = adminZoneSchema.parse(req.body);
  await write.createZone(me(req), i);
  res.json(ok(null, `Zone ${i.zone_name} created.`));
});
adminRouter.patch('/zones/:id', requireSuperAdmin, async (req, res) => {
  const { delivery_fee } = adminZoneFeeSchema.parse(req.body);
  await write.updateZoneFee(me(req), idParam(req.params.id), delivery_fee);
  res.json(ok(null, 'Delivery fee updated. New orders in this zone use it.'));
});

/* 3.3.c - f insights */
adminRouter.get('/analytics/zones', async (req, res) => {
  const { from, to } = adminRangeSchema.parse(req.query);
  res.json(ok(await read.zoneComparison(from, to)));
});
adminRouter.get('/analytics/revenue', async (req, res) => {
  const { date } = adminDaySchema.parse(req.query);
  res.json(ok(await read.dailyRevenue(date)));
});
adminRouter.get('/analytics/riders', async (req, res) => {
  const { from, to } = adminRangeSchema.parse(req.query);
  res.json(ok(await read.riders(from, to)));
});
adminRouter.get('/analytics/market', async (_req, res) => res.json(ok(await read.market())));
