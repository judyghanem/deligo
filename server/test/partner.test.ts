// Partner component (3.4 a-d) against the seed data.
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();
const as = async (username: string, password: string) => {
  const a = request.agent(app);
  await a.post('/api/auth/partner/login').send({ username, password }).expect(200);
  return a;
};
let tarek: ReturnType<typeof request.agent>; // Koshary El Tahrir, Active
let mai: ReturnType<typeof request.agent>; // no business yet
let nabil: ReturnType<typeof request.agent>; // Nile Sweets, Rejected
let rania: ReturnType<typeof request.agent>; // Sweet Corner, Suspended

const newBusiness = {
  name: 'Mai Bakery',
  description: 'Fresh bread',
  link_website: 'www.maibakery.example',
  zone_id: 4,
  opening_hour: '08:00',
  closing_hour: '22:00',
  expected_delivery_time: 25,
  phone: '01234567891',
  business_type: 'Restaurant',
  cuisine_type: 'Egyptian',
  food_category: 'Bakery',
};

beforeAll(async () => {
  tarek = await as('tarek.fouad', 'Pass@004');
  mai = await as('mai.lotfy', 'Pass@011');
  nabil = await as('nabil.fares', 'Pass@024');
  rania = await as('rania.ezz', 'Pass@009');
});

describe('business (3.4.b)', () => {
  it('overview shows my business, products and ratings', async () => {
    const { body } = await tarek.get('/api/partner/overview').expect(200);
    expect(body.data.business).toMatchObject({ business_name: 'Koshary El Tahrir', status: 'Active', opening_hour: '00:00' });
    expect(body.data.business.phones).toContain('02200000001');
    expect(body.data.products.length).toBe(5);
    expect(body.data.ratings.number_of_feedbacks).toBe(2);
  });

  it('suspended business shows its reason', async () => {
    const { body } = await rania.get('/api/partner/business').expect(200);
    expect(body.data).toMatchObject({ status: 'Suspended', suspension_reason: 'Hygiene violation' });
  });

  it('a partner without a business can register one (Pending); twice -> -2', async () => {
    expect((await mai.get('/api/partner/business').expect(200)).body.data).toBeNull();
    await mai.post('/api/partner/business').send(newBusiness).expect(200);
    const b = await mai.get('/api/partner/business').expect(200);
    expect(b.body.data).toMatchObject({ business_name: 'Mai Bakery', status: 'Pending', food_category: 'Bakery', phones: ['01234567891'] });
    expect((await mai.post('/api/partner/business').send(newBusiness)).body.code).toBe(-2);
  });

  it('a Rejected business can register again and goes back to Pending', async () => {
    await nabil.post('/api/partner/business').send({ ...newBusiness, name: 'Nile Sweets 2', zone_id: 3 }).expect(200);
    expect((await nabil.get('/api/partner/business')).body.data).toMatchObject({ business_name: 'Nile Sweets 2', status: 'Pending' });
  });

  it('restaurant without cuisine is rejected before the database', async () => {
    const { body } = await mai.post('/api/partner/business').send({ ...newBusiness, cuisine_type: '' }).expect(400);
    expect(body.fields.cuisine_type).toBeTruthy();
  });

  it('update hours and add a phone; existing phone -> -2; 10 digits -> 400', async () => {
    await tarek.patch('/api/partner/business').send({ opening_hour: '09:00', closing_hour: '23:30', phone: '01099998888' }).expect(200);
    const b = (await tarek.get('/api/partner/business')).body.data;
    expect(b).toMatchObject({ opening_hour: '09:00', closing_hour: '23:30' });
    expect(b.phones).toContain('01099998888');
    expect((await tarek.patch('/api/partner/business').send({ phone: '02200000001' })).body.code).toBe(-2);
    await tarek.patch('/api/partner/business').send({ phone: '0109999888' }).expect(400);
  });
});

describe('products (3.4.c)', () => {
  it('add and edit a product', async () => {
    await tarek.post('/api/partner/products').send({ name: 'Lentil Soup', category: 'Soups', price: 35, is_available: true }).expect(200);
    const list = (await tarek.get('/api/partner/products')).body.data;
    const soup = list.find((x: { product_name: string }) => x.product_name === 'Lentil Soup');
    expect(soup).toMatchObject({ price: 35, discount_amount: 0, is_available: true });
    await tarek.put(`/api/partner/products/${soup.product_id}`).send({ name: 'Lentil Soup', category: 'Soups', price: 40, is_available: true }).expect(200);
  });

  it("another business's product -> 404", async () => {
    await tarek.put('/api/partner/products/5').send({ name: 'x', category: 'y', price: 1, is_available: true }).expect(404);
    await tarek.patch('/api/partner/products/5/discount').send({ discount_amount: 1 }).expect(404);
  });

  it('discount above 50% -> -1 (the Table 3.1 message); 20 ok; 0 removes', async () => {
    const { body } = await tarek.patch('/api/partner/products/1/discount').send({ discount_amount: 40 }).expect(422);
    expect(body).toMatchObject({ code: -1 });
    expect(body.message).toMatch(/50%/);
    await tarek.patch('/api/partner/products/1/discount').send({ discount_amount: 20 }).expect(200);
    expect((await tarek.get('/api/partner/products')).body.data.find((x: { product_id: number }) => x.product_id === 1)).toMatchObject({ final_price: 40 });
    await tarek.patch('/api/partner/products/1/discount').send({ discount_amount: 0 }).expect(200);
  });

  it('price below twice the current discount -> -1', async () => {
    // Rice Pudding: price 25, discount 5.
    const { body } = await tarek.put('/api/partner/products/3').send({ name: 'Rice Pudding', category: 'Desserts', price: 9, is_available: true }).expect(422);
    expect(body.code).toBe(-1);
  });

  it('reactivate an unavailable product', async () => {
    await tarek.patch('/api/partner/products/4/status').send({ is_available: true }).expect(200);
    expect((await tarek.get('/api/partner/products')).body.data.find((x: { product_id: number }) => x.product_id === 4).is_available).toBe(true);
  });

  it('suspended business: edit -> -4, reactivate -> -4, deactivate ok', async () => {
    expect((await rania.put('/api/partner/products/15').send({ name: 'Basbousa', category: 'Desserts', price: 35, is_available: false })).body.code).toBe(-4);
    expect((await rania.patch('/api/partner/products/15/status').send({ is_available: true })).body.code).toBe(-4);
    await rania.patch('/api/partner/products/15/status').send({ is_available: false }).expect(200);
  });
});

describe('performance (3.4.d) and access', () => {
  it('BusinessSalesReport for September 2026', async () => {
    const { body } = await tarek.get('/api/partner/performance?from=2026-09-01&to=2026-09-30').expect(200);
    const names = body.data.sales.map((s: { product_name: string }) => s.product_name);
    expect(names).toEqual(expect.arrayContaining(['Koshary Large', 'Koshary Small', 'Rice Pudding']));
    expect(body.data.reviews.length).toBe(2);
  });

  it('from after to -> 400', async () => {
    await tarek.get('/api/partner/performance?from=2026-10-01&to=2026-09-01').expect(400);
  });

  it('partner without a business gets a clear 409 for products', async () => {
    const lone = request.agent(app);
    await lone
      .post('/api/auth/partner/register')
      .send({ first_name: 'Solo', last_name: 'Partner', username: `solo${Date.now() % 1e7}`, email: `solo${Date.now() % 1e7}@t.com`, password: 'Secret1', phone: '01200000000' })
      .expect(201);
    const { body } = await lone.post('/api/partner/products').send({ name: 'x', category: 'y', price: 1, is_available: true }).expect(409);
    expect(body.title).toBe('Register your business first');
  });

  it('customers cannot use the partner API', async () => {
    const c = request.agent(app);
    await c.post('/api/auth/customer/login').send({ username: 'ahmed.salem', password: 'Pass@017' });
    await c.get('/api/partner/overview').expect(403);
  });
});
