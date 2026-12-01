// Admin component (3.2, 3.3) against the seed data. Read-only analytics run first,
// then the actions (they build on each other: approve -> approve again, etc.).
// Seed: 1 mona = Super Admin, 2 karim = Zone Admin Maadi (1), 3 hana = Zone Admin Zamalek (2).
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();
type Agent = ReturnType<typeof request.agent>;
let mona: Agent;
let karim: Agent;
let hana: Agent;
let customer: Agent;

const future = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toLocaleDateString('en-CA');
})();

beforeAll(async () => {
  mona = request.agent(app);
  karim = request.agent(app);
  hana = request.agent(app);
  customer = request.agent(app);
  await mona.post('/api/auth/admin/login').send({ username: 'mona.hassan', password: 'Pass@001' }).expect(200);
  await karim.post('/api/auth/admin/login').send({ username: 'karim.adel', password: 'Pass@002' }).expect(200);
  await hana.post('/api/auth/admin/login').send({ username: 'hana.samir', password: 'Pass@003' }).expect(200);
  await customer.post('/api/auth/customer/login').send({ username: 'ahmed.salem', password: 'Pass@017' }).expect(200);
});

describe('access', () => {
  it('customer role -> 403 on every admin route', async () => {
    await customer.get('/api/admin/dashboard').expect(403);
    await customer.post('/api/admin/businesses/5/approve').expect(403);
  });
  it('not signed in -> 401', async () => {
    await request(app).get('/api/admin/dashboard').expect(401);
  });
  it('profile: name, role and zone (h_AdminProfile)', async () => {
    const { body } = await karim.get('/api/admin/profile').expect(200);
    expect(body.data).toMatchObject({ admin_name: 'Karim Adel', role: 'Zone Admin', zone_name: 'Maadi' });
  });
});

describe('insights (3.3) for September 2026', () => {
  it('dashboard: health snapshot, reconcile, pending counts', async () => {
    const { body } = await mona.get('/api/admin/dashboard').expect(200);
    expect(body.data.health).toMatchObject({ active_businesses: 5, orders_today: 0 });
    expect(body.data.health.available_riders).toBe(4);
    expect(Array.isArray(body.data.mismatches)).toBe(true);
    expect(body.data).toMatchObject({ pending_count: 1, pending_in_my_zone: 1 });
    const k = await karim.get('/api/admin/dashboard').expect(200);
    expect(k.body.data.pending_in_my_zone).toBe(0); // Zamalek Pharmacy is not in Maadi
  });

  it('zone comparison: ZoneOrderReport for every zone', async () => {
    const { body } = await karim.get('/api/admin/analytics/zones?from=2026-09-01&to=2026-09-30').expect(200);
    expect(body.data.zones).toHaveLength(4);
    const maadi = body.data.zones.find((z: { zone_name: string }) => z.zone_name === 'Maadi');
    expect(maadi).toMatchObject({ business_count: 3, number_of_orders: 5 });
    expect(maadi.platform_commission).toBeGreaterThan(0);
    expect(body.data.strongest).toBe('Maadi');
    expect(body.data.needs_attention.map((z: { zone_name: string }) => z.zone_name)).toContain('Heliopolis');
  });

  it('zone comparison: end before start -> 400', async () => {
    const { body } = await mona.get('/api/admin/analytics/zones?from=2026-09-30&to=2026-09-01').expect(400);
    expect(body.fields.to).toBeTruthy();
  });

  it('daily revenue for 2026-09-01', async () => {
    const { body } = await mona.get('/api/admin/analytics/revenue?date=2026-09-01').expect(200);
    expect(body.data.rows).toEqual([
      { zone_name: 'Maadi', business_type: 'Restaurant', number_of_suborders: 2, gross_sales: 220, delivery_fees: 40, platform_commission: 22 },
    ]);
    expect(body.data.totals).toMatchObject({ gross_sales: 220, platform_commission: 22 });
    const empty = await mona.get('/api/admin/analytics/revenue?date=2026-11-01').expect(200);
    expect(empty.body.data.rows).toEqual([]);
  });

  it('riders: TopRiders for the period + RiderPerformanceSummary', async () => {
    const { body } = await mona.get('/api/admin/analytics/riders?from=2026-09-01&to=2026-09-30').expect(200);
    expect(body.data.top[0]).toMatchObject({ rider_rank: 1, rider_id: 12, completed_delivery_count: 2 });
    expect(body.data.all).toHaveLength(5);
  });

  it('market: TopSellingProducts + BusinessRatingsSummary', async () => {
    const { body } = await mona.get('/api/admin/analytics/market').expect(200);
    expect(body.data.products.length).toBeGreaterThan(0);
    expect(body.data.products[0].units_sold).toBeGreaterThanOrEqual(body.data.products[1].units_sold);
    expect(body.data.ratings.find((r: { business_name: string }) => r.business_name === 'Sushi Zen')).toMatchObject({ avg_rating: 5, ratings_count: 1 });
  });
});

describe('businesses (3.2.b, 3.2.c)', () => {
  it('pending list shows who can decide', async () => {
    const k = await karim.get('/api/admin/businesses/pending').expect(200);
    expect(k.body.data).toHaveLength(1);
    expect(k.body.data[0]).toMatchObject({ business_name: 'Zamalek Pharmacy', zone_name: 'Zamalek', can_manage: false });
    const h = await hana.get('/api/admin/businesses/pending').expect(200);
    expect(h.body.data[0].can_manage).toBe(true);
  });

  it('approve by a wrong-zone admin -> -3', async () => {
    const { body } = await karim.post('/api/admin/businesses/5/approve').expect(422);
    expect(body).toMatchObject({ code: -3, title: 'Outside your zone' });
  });

  it('approve by the zone admin, then again -> -4', async () => {
    await hana.post('/api/admin/businesses/5/approve').expect(200);
    const { body } = await hana.post('/api/admin/businesses/5/approve').expect(422);
    expect(body.code).toBe(-4);
    expect((await hana.post('/api/admin/businesses/5/reject').expect(422)).body.code).toBe(-4);
  });

  it('browse all with status and type filters; suspended shows the reason', async () => {
    const s = await mona.get('/api/admin/businesses?status=Suspended').expect(200);
    expect(s.body.data).toEqual([expect.objectContaining({ business_name: 'Sweet Corner', suspension_reason: 'Hygiene violation' })]);
    const ph = await mona.get('/api/admin/businesses?type=Pharmacy').expect(200);
    expect(ph.body.data.map((b: { business_name: string }) => b.business_name).sort()).toEqual(['Seif Pharmacy', 'Zamalek Pharmacy']);
    await mona.get('/api/admin/businesses?status=Weird').expect(400);
  });

  it('suspend without a reason -> 400 before the procedure', async () => {
    const { body } = await karim.post('/api/admin/businesses/2/suspend').send({ reason: '  ' }).expect(400);
    expect(body.fields.reason).toBeTruthy();
  });

  it('suspend a business in another zone -> -3', async () => {
    const { body } = await karim.post('/api/admin/businesses/4/suspend').send({ reason: 'Late deliveries' }).expect(422);
    expect(body.code).toBe(-3);
  });

  it('suspend a Rejected business -> -4', async () => {
    const { body } = await mona.post('/api/admin/businesses/8/suspend').send({ reason: 'Test' }).expect(422);
    expect(body.code).toBe(-4);
  });

  it('zone admin suspends in own zone; zone admin reinstate -> 403; super admin reinstates', async () => {
    await karim.post('/api/admin/businesses/2/suspend').send({ reason: 'Hygiene inspection' }).expect(200);
    const sus = await karim.get('/api/admin/businesses/suspended').expect(200);
    expect(sus.body.data.find((b: { business_id: number }) => b.business_id === 2)).toMatchObject({ suspension_reason: 'Hygiene inspection', can_manage: true });
    await karim.post('/api/admin/businesses/2/reinstate').expect(403);
    await mona.post('/api/admin/businesses/2/reinstate').expect(200);
    expect((await mona.post('/api/admin/businesses/2/reinstate').expect(422)).body.code).toBe(-4);
  });

  it('reinstating does not bring products back: the partner shows them again (Toggle_Product_Status)', async () => {
    // Suspend_Business hid every Pizza Roma product; Reinstate_Business leaves them hidden.
    // Laura (Pizza Roma's partner) re-enables them, which also leaves the seed as later test files expect it.
    const laura = request.agent(app);
    await laura.post('/api/auth/partner/login').send({ username: 'laura.bianchi', password: 'Pass@005' }).expect(200);
    const before = (await laura.get('/api/partner/products').expect(200)).body.data as { product_id: number; is_available: boolean }[];
    expect(before.every((x) => !x.is_available)).toBe(true);
    for (const id of [5, 6, 7]) await laura.patch(`/api/partner/products/${id}/status`).send({ is_available: true }).expect(200);
    const after = (await laura.get('/api/partner/products').expect(200)).body.data as { is_available: boolean }[];
    expect(after.every((x) => x.is_available)).toBe(true);
  });
});

describe('admins & zones (3.2.d, 3.3.b)', () => {
  const newAdmin = {
    first_name: 'Test',
    last_name: 'Admin',
    username: 'test.zoneadmin',
    password: 'Pass@999',
    email: 'test.zoneadmin@mail.com',
    phone: '01099999999',
    role: 'Zone Admin',
    zone_id: 3,
  };

  it('zone admin cannot create an admin -> 403', async () => {
    await karim.post('/api/admin/admins').send(newAdmin).expect(403);
  });

  it('zone admin without a zone -> 400', async () => {
    const { body } = await mona.post('/api/admin/admins').send({ ...newAdmin, zone_id: '' }).expect(400);
    expect(body.fields.zone_id).toBeTruthy();
  });

  it('create admin; duplicate username -> -2', async () => {
    await mona.post('/api/admin/admins').send(newAdmin).expect(200);
    const { body } = await mona.post('/api/admin/admins').send({ ...newAdmin, email: 'other@mail.com' }).expect(422);
    expect(body.code).toBe(-2);
    const list = await karim.get('/api/admin/admins').expect(200);
    expect(list.body.data.find((a: { username: string }) => a.username === 'test.zoneadmin')).toMatchObject({ role: 'Zone Admin', zone_name: 'New Cairo' });
  });

  it('move a Zone Admin; moving a Super Admin -> -1; zone admin -> 403', async () => {
    const list = await mona.get('/api/admin/admins').expect(200);
    const id = list.body.data.find((a: { username: string }) => a.username === 'test.zoneadmin').admin_id;
    await mona.post(`/api/admin/admins/${id}/zone`).send({ zone_id: 4 }).expect(200);
    expect((await mona.post('/api/admin/admins/1/zone').send({ zone_id: 4 }).expect(422)).body.code).toBe(-1);
    await karim.post(`/api/admin/admins/${id}/zone`).send({ zone_id: 1 }).expect(403);
  });

  it('zones: create, duplicate -> -2, fee change; zone admin -> 403', async () => {
    await karim.post('/api/admin/zones').send({ zone_name: 'Dokki', delivery_fee: 10 }).expect(403);
    await mona.post('/api/admin/zones').send({ zone_name: 'Dokki', delivery_fee: 10 }).expect(200);
    expect((await mona.post('/api/admin/zones').send({ zone_name: 'Maadi', delivery_fee: 10 }).expect(422)).body.code).toBe(-2);
    const zones = await karim.get('/api/admin/zones').expect(200);
    const dokki = zones.body.data.find((z: { zone_name: string }) => z.zone_name === 'Dokki');
    expect(dokki).toMatchObject({ delivery_fee: 10, business_count: 0 });
    await mona.patch(`/api/admin/zones/${dokki.zone_id}`).send({ delivery_fee: 12.5 }).expect(200);
    await karim.patch(`/api/admin/zones/${dokki.zone_id}`).send({ delivery_fee: 1 }).expect(403);
    await mona.patch(`/api/admin/zones/${dokki.zone_id}`).send({ delivery_fee: -1 }).expect(400);
    const after = await mona.get('/api/admin/zones').expect(200);
    expect(after.body.data.find((z: { zone_name: string }) => z.zone_name === 'Dokki').delivery_fee).toBe(12.5);
  });
});

describe('customers & vouchers (3.2.e, 3.2.f)', () => {
  it('issue a voucher; duplicate promo -> -2; blacklisted customer -> -3', async () => {
    const v = { customer_id: 18, promo_code: 'admintest5', is_percentage: false, amount: 5, expiry_date: future };
    const ok = await karim.post('/api/admin/vouchers').send(v).expect(200);
    expect(ok.body.message).toMatch(/ADMINTEST5/);
    expect((await karim.post('/api/admin/vouchers').send(v).expect(422)).body.code).toBe(-2);
    expect((await karim.post('/api/admin/vouchers').send({ ...v, promo_code: 'SAVE10' }).expect(422)).body.code).toBe(-2);
    expect((await karim.post('/api/admin/vouchers').send({ ...v, promo_code: 'NEW1', customer_id: 21 }).expect(422)).body.code).toBe(-3);
    const list = await karim.get('/api/admin/vouchers').expect(200);
    expect(list.body.data.find((x: { promo_code: string }) => x.promo_code === 'ADMINTEST5')).toMatchObject({ customer_name: 'Sara Mostafa', amount: 5 });
  });

  it('percentage over 100 -> 400', async () => {
    await karim.post('/api/admin/vouchers').send({ customer_id: 18, promo_code: 'BIG', is_percentage: true, amount: 150, expiry_date: future }).expect(400);
  });

  it('customer list: Lift only where I set the blacklist', async () => {
    const k = await karim.get('/api/admin/customers').expect(200);
    expect(k.body.data.find((c: { customer_id: number }) => c.customer_id === 21)).toMatchObject({
      account_status: 'Blacklisted',
      blacklist_reason: 'Repeated payment disputes',
      blacklisted_by_me: true,
    });
    const m = await mona.get('/api/admin/customers').expect(200);
    expect(m.body.data.find((c: { customer_id: number }) => c.customer_id === 21).blacklisted_by_me).toBe(false);
  });

  it('lift by a different admin -> -3', async () => {
    const { body } = await mona.post('/api/admin/customers/21/lift').expect(422);
    expect(body).toMatchObject({ code: -3, title: 'Not your blacklist' });
  });

  it('blacklist without a reason -> 400; outside my zone -> -3', async () => {
    await karim.post('/api/admin/customers/23/blacklist').send({ reason: '' }).expect(400);
    expect((await hana.post('/api/admin/customers/23/blacklist').send({ reason: 'Abuse' }).expect(422)).body.code).toBe(-3);
  });

  it('blacklist, again -> -4, lift by me', async () => {
    await karim.post('/api/admin/customers/23/blacklist').send({ reason: 'Fake orders' }).expect(200);
    expect((await karim.post('/api/admin/customers/23/blacklist').send({ reason: 'Again' }).expect(422)).body.code).toBe(-4);
    await karim.post('/api/admin/customers/23/lift').expect(200);
    expect((await karim.post('/api/admin/customers/23/lift').expect(422)).body.code).toBe(-4);
  });
});
