// Rider component (3.4 e-g) against the seed data. Tests run in order and build on
// each other (pick up -> deliver -> performance).
// Seed: Ali Ibrahim (rider 12, Maadi) has delivery 9 (Picked Up) and 11 (Assigned);
// delivered 1 and 3 in September (fees 20 + 20, ratings 5 and 4); delivery 6 was cancelled.
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();
let ali: ReturnType<typeof request.agent>;
let mostafa: ReturnType<typeof request.agent>;
let yehia: ReturnType<typeof request.agent>;
let ahmed: ReturnType<typeof request.agent>;

const d = new Date();
const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

beforeAll(async () => {
  ali = request.agent(app);
  mostafa = request.agent(app);
  yehia = request.agent(app);
  ahmed = request.agent(app);
  await ali.post('/api/auth/rider/login').send({ username: 'ali.ibrahim', password: 'Pass@012' }).expect(200);
  await mostafa.post('/api/auth/rider/login').send({ username: 'mostafa.kamal', password: 'Pass@013' }).expect(200);
  await yehia.post('/api/auth/rider/login').send({ username: 'yehia.saad', password: 'Pass@014' }).expect(200);
  await ahmed.post('/api/auth/customer/login').send({ username: 'ahmed.salem', password: 'Pass@017' }).expect(200);
});

describe('access', () => {
  it('a customer cannot use the rider API (403); signed out -> 401', async () => {
    await ahmed.get('/api/rider/dashboard').expect(403);
    await ahmed.post('/api/rider/availability').send({ is_available: true }).expect(403);
    await request(app).get('/api/rider/dashboard').expect(401);
  });
});

describe('dashboard (h_RiderProfile + My_Active_Deliveries)', () => {
  it('shows my profile and my active deliveries, picked-up first', async () => {
    const { body } = await ali.get('/api/rider/dashboard').expect(200);
    expect(body.data.profile).toMatchObject({ rider_name: 'Ali Ibrahim', zone_name: 'Maadi', vehicle_type: 'Motorcycle', is_available: true });
    const list = body.data.deliveries;
    expect(list.map((x: { delivery_id: number }) => x.delivery_id)).toEqual([9, 11]);
    expect(list[0]).toMatchObject({ status: 'Picked Up', business_name: 'Koshary El Tahrir', customer_name: 'Ahmed Salem', zone_name: 'Maadi' });
    expect(list[0].picked_up_at).toBeTruthy();
    expect(list[0].items.length).toBeGreaterThan(0);
    expect(list[1]).toMatchObject({ status: 'Assigned', business_name: 'Seif Pharmacy', picked_up_at: null, payment_method: 'Cash' });
  });

  it("an offline rider's profile says so", async () => {
    const { body } = await yehia.get('/api/rider/dashboard').expect(200);
    expect(body.data.profile.is_available).toBe(false);
    expect(body.data.deliveries).toEqual([]);
  });
});

describe('availability (Set_Rider_Availability)', () => {
  it('switches offline and back online', async () => {
    const off = await ali.post('/api/rider/availability').send({ is_available: false }).expect(200);
    expect(off.body.message).toMatch(/offline/);
    expect((await ali.get('/api/rider/dashboard')).body.data.profile.is_available).toBe(false);
    await ali.post('/api/rider/availability').send({ is_available: true }).expect(200);
    expect((await ali.get('/api/rider/dashboard')).body.data.profile.is_available).toBe(true);
  });

  it('a missing status is rejected before the database is called', async () => {
    const { body } = await ali.post('/api/rider/availability').send({}).expect(400);
    expect(body.fields.is_available).toMatch(/Online or Offline/);
  });
});

describe('journey (Mark_Picked_Up, Mark_Delivered)', () => {
  it('-4 deliver before pickup (delivery 11 is only Assigned)', async () => {
    const { body } = await ali.post('/api/rider/deliveries/11/delivered').expect(422);
    expect(body).toMatchObject({ code: -4, title: 'Pick it up first' });
  });

  it("another rider's delivery is not visible (404)", async () => {
    await ali.post('/api/rider/deliveries/10/picked-up').expect(404);
    await ali.post('/api/rider/deliveries/12/delivered').expect(404);
    await mostafa.post('/api/rider/deliveries/11/picked-up').expect(404);
  });

  it('pick up 11; picking it up twice -> -4', async () => {
    await ali.post('/api/rider/deliveries/11/picked-up').expect(200);
    const { body } = await ali.post('/api/rider/deliveries/11/picked-up').expect(422);
    expect(body).toMatchObject({ code: -4, title: 'Already picked up' });
    const list = (await ali.get('/api/rider/deliveries')).body.data;
    expect(list.find((x: { delivery_id: number }) => x.delivery_id === 11)).toMatchObject({ status: 'Picked Up' });
  });

  it('deliver 9: it leaves my active list; delivering it again -> 404', async () => {
    await ali.post('/api/rider/deliveries/9/delivered').expect(200);
    const list = (await ali.get('/api/rider/deliveries')).body.data;
    expect(list.map((x: { delivery_id: number }) => x.delivery_id)).toEqual([11]);
    await ali.post('/api/rider/deliveries/9/delivered').expect(404);
  });
});

describe('performance (My_Earnings, My_Rating_Summary, My_Delivery_History)', () => {
  it('September: 2 deliveries, EGP 40 fees, EGP 32 earnings; history includes the cancelled one', async () => {
    const { body } = await ali.get('/api/rider/performance?from=2026-09-01&to=2026-09-30').expect(200);
    expect(body.data.earnings).toEqual({ completed_deliveries: 2, total_delivery_fees: 40, total_earnings: 32 });
    expect(body.data.rating).toMatchObject({ avg_rating: 4.5, ratings_count: 2, five_star: 1, four_star: 1, three_star: 0, two_star: 0, one_star: 0 });
    const ids = body.data.history.map((h: { delivery_id: number }) => h.delivery_id);
    expect(ids).toEqual([9, 6, 3, 1]); // 9 was assigned in September and delivered by the test
    expect(body.data.history.find((h: { delivery_id: number }) => h.delivery_id === 1)).toMatchObject({
      status: 'Delivered',
      business_name: 'Koshary El Tahrir',
      tracking_time: 30,
    });
    expect(body.data.history.find((h: { delivery_id: number }) => h.delivery_id === 6)).toMatchObject({ status: 'Cancelled', delivered_at: null });
  });

  it('up to today also counts the delivery made just now (by delivered date)', async () => {
    const { body } = await ali.get(`/api/rider/performance?from=2026-09-01&to=${today}`).expect(200);
    expect(body.data.earnings).toEqual({ completed_deliveries: 3, total_delivery_fees: 60, total_earnings: 48 });
  });

  it('an empty period returns zeros, not an error', async () => {
    const { body } = await ali.get('/api/rider/performance?from=2025-01-01&to=2025-01-31').expect(200);
    expect(body.data.earnings).toEqual({ completed_deliveries: 0, total_delivery_fees: 0, total_earnings: 0 });
    expect(body.data.history).toEqual([]);
  });

  it('end before start -> 400 with a field message', async () => {
    const { body } = await ali.get('/api/rider/performance?from=2026-09-30&to=2026-09-01').expect(400);
    expect(body.fields.to).toMatch(/on or after/);
    await ali.get('/api/rider/performance').expect(400);
  });
});

describe('no available rider (Checkout_Cart -8)', () => {
  it('all Maadi riders offline -> the customer sees "No rider available"', async () => {
    await ali.post('/api/rider/availability').send({ is_available: false }).expect(200);
    await mostafa.post('/api/rider/availability').send({ is_available: false }).expect(200);
    try {
      const { body } = await ahmed.post('/api/customer/cart/checkout').send({ payment_method: 'Cash' }).expect(422);
      expect(body).toMatchObject({ code: -8, title: 'No rider available' });
    } finally {
      await ali.post('/api/rider/availability').send({ is_available: true }).expect(200);
      await mostafa.post('/api/rider/availability').send({ is_available: true }).expect(200);
    }
  });
});
