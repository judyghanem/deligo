// Rider actions. Each one calls its Milestone 2 procedure. Mark_Picked_Up and
// Mark_Delivered take only @delivery_id, so the API first proves the delivery is one
// of the signed-in rider's active deliveries (404 otherwise).
import { execProc, p } from '../db/exec';
import { ensureOk } from '../errors/AppError';
import { assertOwnsActiveDelivery } from '../auth/ownership';

export async function setAvailability(rid: number, isAvailable: boolean) {
  const { rc } = await execProc('Set_Rider_Availability', { rider_id: p.int(rid), is_available: p.bit(isAvailable) });
  ensureOk('Set_Rider_Availability', rc);
}

export async function markPickedUp(rid: number, deliveryId: number) {
  await assertOwnsActiveDelivery(rid, deliveryId);
  const { rc } = await execProc('Mark_Picked_Up', { delivery_id: p.int(deliveryId) });
  ensureOk('Mark_Picked_Up', rc);
}

export async function markDelivered(rid: number, deliveryId: number) {
  await assertOwnsActiveDelivery(rid, deliveryId);
  const { rc } = await execProc('Mark_Delivered', { delivery_id: p.int(deliveryId) });
  ensureOk('Mark_Delivered', rc);
}
