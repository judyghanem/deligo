// Rider API (requirement 3.4 e-g). Every route requires a signed-in rider; the
// rider id always comes from the session (me(req)).
import { Router } from 'express';
import { z } from 'zod';
import { availabilitySchema, periodSchema } from '@deligo/shared';
import { me, requireRole } from '../auth/guards';
import * as read from '../services/rider.read';
import * as write from '../services/rider.write';

export const riderRouter = Router().use(requireRole('rider'));

const idParam = (v: unknown) => z.coerce.number().int().positive().parse(v);
const ok = <T>(data: T, message?: string) => ({ ok: true as const, data, message });

/* reads */
riderRouter.get('/dashboard', async (req, res) => res.json(ok(await read.dashboard(me(req)))));
riderRouter.get('/deliveries', async (req, res) => res.json(ok(await read.activeDeliveries(me(req)))));
riderRouter.get('/performance', async (req, res) => {
  const period = periodSchema.parse({ from: req.query.from, to: req.query.to });
  res.json(ok(await read.performance(me(req), period)));
});

/* actions */
riderRouter.post('/availability', async (req, res) => {
  const { is_available } = availabilitySchema.parse(req.body);
  await write.setAvailability(me(req), is_available);
  res.json(
    ok(
      { is_available },
      is_available ? "You're online. New deliveries in your zone can be assigned to you." : "You're offline. No new deliveries will be assigned to you.",
    ),
  );
});
riderRouter.post('/deliveries/:id/picked-up', async (req, res) => {
  await write.markPickedUp(me(req), idParam(req.params.id));
  res.json(ok(null, 'Picked up! Now take it to the customer.'));
});
riderRouter.post('/deliveries/:id/delivered', async (req, res) => {
  await write.markDelivered(me(req), idParam(req.params.id));
  res.json(ok(null, 'Delivered! Great job.'));
});
