// Phase 1 API tests against the seeded database (run `npm run db:reset` first).
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { friendlyMessage, RETURN_CODE_MESSAGES } from '../src/errors/returnCodes';
import { PROCEDURES } from '../src/db/procedures';

const app = createApp();
const agent = () => request.agent(app);
const unique = Date.now().toString().slice(-8);

describe('login (4.3.d-g + h_GetUserId)', () => {
  it.each([
    ['customer', 'ahmed.salem', 'Pass@017', 'Ahmed Salem'],
    ['partner', 'tarek.fouad', 'Pass@004', 'Tarek Fouad'],
    ['rider', 'ali.ibrahim', 'Pass@012', 'Ali Ibrahim'],
    ['admin', 'mona.hassan', 'Pass@001', 'Mona Hassan'],
  ])('%s %s can log in and is remembered', async (role, username, password, name) => {
    const a = agent();
    const res = await a.post(`/api/auth/${role}/login`).send({ username, password });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ role, name });
    const me = await a.get('/api/auth/me');
    expect(me.body.data).toMatchObject({ role, name });
  });

  it('admin session carries role and zone', async () => {
    const a = agent();
    const res = await a.post('/api/auth/admin/login').send({ username: 'karim.adel', password: 'Pass@002' });
    expect(res.body.data).toMatchObject({ adminRole: 'Zone Admin', zoneName: 'Maadi' });
  });

  it('wrong password -> "Wrong username or password"', async () => {
    const res = await request(app).post('/api/auth/customer/login').send({ username: 'ahmed.salem', password: 'nope' });
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ ok: false, title: 'Wrong username or password' });
    expect(res.body.message).toMatch(/active customer account/);
  });

  it('right password, wrong account type is refused', async () => {
    const res = await request(app).post('/api/auth/admin/login').send({ username: 'ahmed.salem', password: 'Pass@017' });
    expect(res.status).toBe(401);
  });

  it('blacklisted customer cannot log in (login function requires Active)', async () => {
    const res = await request(app).post('/api/auth/customer/login').send({ username: 'youssef.amin', password: 'Pass@021' });
    expect(res.status).toBe(401);
  });

  it('SQL injection in the username is treated as plain text', async () => {
    const res = await request(app).post('/api/auth/admin/login').send({ username: "' OR 1=1 --", password: 'x' });
    expect(res.status).toBe(401);
  });

  it('empty fields are rejected before the database is called', async () => {
    const res = await request(app).post('/api/auth/customer/login').send({ username: '', password: '' });
    expect(res.status).toBe(400);
    expect(res.body.fields).toHaveProperty('username');
  });

  it('logout clears the session', async () => {
    const a = agent();
    await a.post('/api/auth/rider/login').send({ username: 'ali.ibrahim', password: 'Pass@012' });
    await a.post('/api/auth/logout');
    const me = await a.get('/api/auth/me');
    expect(me.body.data).toBeNull();
  });
});

describe('registration (4.3.a-c)', () => {
  const base = {
    first_name: 'Test',
    last_name: 'User',
    password: 'Secret1',
    phone: '01234567890',
  };

  it('customer registers (rc 0) and is signed in', async () => {
    const a = agent();
    const res = await a
      .post('/api/auth/customer/register')
      .send({ ...base, username: `cust${unique}`, email: `cust${unique}@test.com` });
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('customer');
    const prof = await a.get('/api/customer/profile');
    expect(prof.status).toBe(200);
    expect(prof.body.data.wallet_balance).toBe(0);
  });

  it('duplicate username -> rc -2 with a friendly message', async () => {
    const res = await request(app)
      .post('/api/auth/customer/register')
      .send({ ...base, username: 'ahmed.salem', email: `dupe${unique}@test.com` });
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ ok: false, code: -2, title: 'Account already exists' });
  });

  it('rider with a taken plate -> rc -2', async () => {
    const res = await request(app)
      .post('/api/auth/rider/register')
      .send({
        ...base,
        username: `rider${unique}`,
        email: `rider${unique}@test.com`,
        vehicle_type: 'Motorcycle',
        plate_no: 'MAA-1201',
        license_no: `L-${unique}`,
        zone_id: 1,
      });
    expect(res.body).toMatchObject({ code: -2 });
  });

  it('10-digit phone is rejected by validation (11 digits required)', async () => {
    const res = await request(app)
      .post('/api/auth/partner/register')
      .send({ ...base, phone: '0123456789', username: `p${unique}`, email: `p${unique}@test.com` });
    expect(res.status).toBe(400);
    expect(res.body.fields.phone).toMatch(/11 digits/);
  });

  it('admins cannot self-register', async () => {
    const res = await request(app).post('/api/auth/admin/register').send({});
    expect(res.status).toBe(400);
  });
});

describe('role guards', () => {
  it('anonymous -> 401', async () => {
    const res = await request(app).get('/api/customer/profile');
    expect(res.status).toBe(401);
  });

  it('rider cannot open customer pages -> 403', async () => {
    const a = agent();
    await a.post('/api/auth/rider/login').send({ username: 'ali.ibrahim', password: 'Pass@012' });
    const res = await a.get('/api/customer/profile');
    expect(res.status).toBe(403);
  });

  it('customer profile comes from the session, not a client id', async () => {
    const a = agent();
    await a.post('/api/auth/customer/login').send({ username: 'ahmed.salem', password: 'Pass@017' });
    const res = await a.get('/api/customer/profile?customer_id=18');
    expect(res.body.data).toMatchObject({ customer_id: 17, active_address: 'Street 9 Building 12', wallet_balance: 500 });
  });

  it.each(['http://localhost:5173', 'http://127.0.0.1:5173', 'http://[::1]:5173'])(
    'the site opened as %s is accepted (same machine)',
    async (origin) => {
      const res = await request(app)
        .post('/api/auth/customer/login')
        .set('Origin', origin)
        .send({ username: 'ahmed.salem', password: 'Pass@017' });
      expect(res.status).toBe(200);
    },
  );

  it('cross-site POST is refused', async () => {
    const res = await request(app)
      .post('/api/auth/customer/login')
      .set('Origin', 'https://evil.example')
      .send({ username: 'ahmed.salem', password: 'Pass@017' });
    expect(res.status).toBe(403);
  });
});

describe('return-code map', () => {
  it('Table 3.1 examples resolve to specific messages', () => {
    expect(friendlyMessage('Add_To_Cart', -6).message).toMatch(/at most 10/);
    expect(friendlyMessage('Add_To_Cart', -5).message).toMatch(/does not deliver to your active address/);
    expect(friendlyMessage('Checkout_Cart', -7, 'Wallet').fix).toBe('Choose Cash or Card.');
    expect(friendlyMessage('Checkout_Cart', -9).title).toBe('Your cart is empty');
    expect(friendlyMessage('Cancel_Order', -4).message).toMatch(/picked up/);
    expect(friendlyMessage('Set_Product_Promotion', -1).message).toMatch(/50%/);
  });

  it('every mapped procedure is on the allow-list, and unknown codes fall back', () => {
    for (const proc of Object.keys(RETURN_CODE_MESSAGES)) expect(PROCEDURES).toContain(proc);
    expect(friendlyMessage('Toggle_Favorite', -42).title).toBe('Something went wrong');
  });
});
