// Public reference lists used by registration forms (pick a zone by name, not id).
import { Router } from 'express';
import type { ApiSuccess, Zone } from '@deligo/shared';
import { query } from '../db/exec';

export const lookupRouter = Router();

lookupRouter.get('/zones', async (_req, res) => {
  const zones = await query<Zone>('SELECT zone_id, zone_name, delivery_fee FROM dbo.h_ZoneList ORDER BY zone_name');
  res.json({ ok: true, data: zones.map((z) => ({ ...z, delivery_fee: Number(z.delivery_fee) })) } satisfies ApiSuccess<Zone[]>);
});
