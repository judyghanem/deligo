// Rider reads (3.4 e-g). Every query reads a Milestone 2 object (or a Team 128 helper
// built on one), always scoped to the signed-in rider's id from the session.
import type { ActiveDelivery, PeriodInput, RiderDashboard, RiderHistoryRow, RiderPerformance, RiderProfile } from '@deligo/shared';
import { bool, nums, p, query, queryOne } from '../db/exec';
import { AppError } from '../errors/AppError';

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v === null || v === undefined ? null : String(v));

export async function profile(rid: number): Promise<RiderProfile> {
  const r = await queryOne('SELECT * FROM dbo.h_RiderProfile(@r)', { r: p.int(rid) });
  if (!r) throw AppError.unauthorized();
  return { ...r, is_available: bool(r.is_available) } as RiderProfile;
}

/** My_Active_Deliveries (4.7.b) - what the rider has to do next. Picked-up parcels
 *  (deliver next) come first, then the oldest assignment. */
export async function activeDeliveries(rid: number): Promise<ActiveDelivery[]> {
  const r = { r: p.int(rid) };
  const [rows, items] = await Promise.all([
    query(
      `SELECT m.*, x.business_id, x.picked_up_at, x.business_phone, x.customer_phone, x.payment_method
       FROM dbo.My_Active_Deliveries(@r) m
       JOIN dbo.h_RiderDeliveryDetails(@r) x ON x.delivery_id = m.delivery_id
       ORDER BY CASE m.status WHEN 'Picked Up' THEN 0 ELSE 1 END, m.assigned_at, m.delivery_id`,
      r,
    ),
    query<{ delivery_id: number; product_name: string; quantity: number; notes: string | null }>(
      `SELECT x.delivery_id, i.product_name, i.quantity, i.notes
       FROM dbo.My_Active_Deliveries(@r) m
       JOIN dbo.h_RiderDeliveryDetails(@r) x ON x.delivery_id = m.delivery_id
       CROSS APPLY dbo.h_OrderItems(m.order_id) i
       WHERE i.business_id = x.business_id
       ORDER BY i.product_name`,
      r,
    ),
  ]);
  return rows.map((d) => {
    const { business_id: _b, ...rest } = d;
    return {
      ...rest,
      assigned_at: iso(d.assigned_at)!,
      picked_up_at: iso(d.picked_up_at),
      items: items.filter((i) => i.delivery_id === d.delivery_id).map(({ product_name, quantity, notes }) => ({ product_name, quantity, notes })),
    } as ActiveDelivery;
  });
}

export async function dashboard(rid: number): Promise<RiderDashboard> {
  const [prof, deliveries] = await Promise.all([profile(rid), activeDeliveries(rid)]);
  return { profile: prof, deliveries };
}

/** My_Earnings (4.7.e) + My_Rating_Summary (4.7.f) + My_Delivery_History (4.7.g). */
export async function performance(rid: number, { from, to }: PeriodInput): Promise<RiderPerformance> {
  const period = { r: p.int(rid), f: p.date(from), t: p.date(to) };
  const [earn, rating, history] = await Promise.all([
    queryOne('SELECT * FROM dbo.My_Earnings(@r, @f, @t)', period),
    queryOne('SELECT * FROM dbo.My_Rating_Summary(@r)', { r: p.int(rid) }),
    query('SELECT * FROM dbo.My_Delivery_History(@r, @f, @t) ORDER BY assigned_at DESC, delivery_id DESC', period),
  ]);
  return {
    from,
    to,
    earnings: nums(earn ?? { completed_deliveries: 0, total_delivery_fees: 0, total_earnings: 0 }, [
      'completed_deliveries',
      'total_delivery_fees',
      'total_earnings',
    ]) as unknown as RiderPerformance['earnings'],
    rating: nums(rating ?? {}, ['avg_rating']) as unknown as RiderPerformance['rating'],
    history: history.map((h) => ({
      ...h,
      assigned_at: iso(h.assigned_at)!,
      picked_up_at: iso(h.picked_up_at),
      delivered_at: iso(h.delivered_at),
    })) as RiderHistoryRow[],
  };
}
