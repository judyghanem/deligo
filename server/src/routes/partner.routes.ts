// Partner API (requirement 3.4 a-d). Partner id from the session; business id
// from h_MyBusiness - the client never sends either.
import { Router } from 'express';
import { z } from 'zod';
import { salesPeriodSchema, productSchema, productStatusSchema, promotionSchema, registerBusinessSchema, updateBusinessSchema } from '@deligo/shared';
import { me, requireRole } from '../auth/guards';
import * as svc from '../services/partner.service';

export const partnerRouter = Router().use(requireRole('partner'));

const idParam = (v: unknown) => z.coerce.number().int().positive().parse(v);
const ok = <T>(data: T, message?: string) => ({ ok: true as const, data, message });

partnerRouter.get('/overview', async (req, res) => res.json(ok(await svc.overview(me(req)))));
partnerRouter.get('/business', async (req, res) => res.json(ok(await svc.myBusiness(me(req)))));
partnerRouter.get('/products', async (req, res) => res.json(ok(await svc.myProducts(me(req)))));
partnerRouter.get('/performance', async (req, res) => {
  const { from, to } = salesPeriodSchema.parse(req.query);
  res.json(ok(await svc.performance(me(req), from, to)));
});

partnerRouter.post('/business', async (req, res) => {
  await svc.registerBusiness(me(req), registerBusinessSchema.parse(req.body));
  res.json(ok(null, 'Business submitted. An admin of your zone will review it.'));
});
partnerRouter.patch('/business', async (req, res) => {
  await svc.updateBusiness(me(req), updateBusinessSchema.parse(req.body));
  res.json(ok(null, 'Business details updated.'));
});

partnerRouter.post('/products', async (req, res) => {
  await svc.upsertProduct(me(req), null, productSchema.parse(req.body));
  res.json(ok(null, 'Product added.'));
});
partnerRouter.put('/products/:id', async (req, res) => {
  await svc.upsertProduct(me(req), idParam(req.params.id), productSchema.parse(req.body));
  res.json(ok(null, 'Product updated.'));
});
partnerRouter.patch('/products/:id/status', async (req, res) => {
  const { is_available } = productStatusSchema.parse(req.body);
  await svc.setProductStatus(me(req), idParam(req.params.id), is_available);
  res.json(ok(null, is_available ? 'Product is available again.' : 'Product hidden from customers.'));
});
partnerRouter.patch('/products/:id/discount', async (req, res) => {
  const { discount_amount } = promotionSchema.parse(req.body);
  await svc.setPromotion(me(req), idParam(req.params.id), discount_amount);
  res.json(ok(null, discount_amount > 0 ? 'Discount saved.' : 'Discount removed.'));
});
