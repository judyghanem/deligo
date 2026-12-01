// Customer component (3.5, 3.6) against the seed data. Tests run in order and
// build on each other (checkout -> track -> cancel -> reorder).
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();
let ahmed: ReturnType<typeof request.agent>;
let sara: ReturnType<typeof request.agent>;
let newOrderId: number;

beforeAll(async () => {
  ahmed = request.agent(app);
  sara = request.agent(app);
  await ahmed.post('/api/auth/customer/login').send({ username: 'ahmed.salem', password: 'Pass@017' }).expect(200);
  await sara.post('/api/auth/customer/login').send({ username: 'sara.mostafa', password: 'Pass@018' }).expect(200);
});

describe('browsing (3.6.a, 3.6.b)', () => {
  it('home shows my zone businesses, recommendations and favorites', async () => {
    const { body } = await ahmed.get('/api/customer/home').expect(200);
    expect(body.data.profile).toMatchObject({ customer_name: 'Ahmed Salem', active_zone: 'Maadi', wallet_balance: 500 });
    expect(body.data.nearby.map((b: { business_name: string }) => b.business_name).sort()).toEqual(['Koshary El Tahrir', 'Pizza Roma', 'Seif Pharmacy']);
    expect(body.data.favoriteBusinesses[0].business_name).toBe('Koshary El Tahrir');
    expect(body.data.favoriteProducts[0].product_name).toBe('Margherita Pizza');
    expect(body.data.activeOrders.map((o: { order_id: number }) => o.order_id)).toContain(6);
  });

  it('Search_Platform: "pizza" finds Pizza Roma in my zone only', async () => {
    const { body } = await ahmed.get('/api/customer/businesses?q=pizza').expect(200);
    expect(body.data.businesses.map((b: { business_name: string }) => b.business_name)).toEqual(['Pizza Roma']);
  });

  it('Nearby_Businesses_By_Category: Sushi is in another zone', async () => {
    const { body } = await ahmed.get('/api/customer/businesses?category=Sushi').expect(200);
    expect(body.data.businesses[0]).toMatchObject({ business_name: 'Sushi Zen', same_zone: false });
  });

  it('business page has details, products and the rating breakdown', async () => {
    const { body } = await ahmed.get('/api/customer/businesses/1').expect(200);
    expect(body.data.business).toMatchObject({ business_name: 'Koshary El Tahrir', delivers_to_you: true, is_favorite: true, opening_hour: '00:00' });
    expect(body.data.products.some((x: { product_name: string }) => x.product_name === 'Feteer')).toBe(false); // unavailable
    expect(body.data.ratings.number_of_feedbacks).toBe(2);
    expect(body.data.phones).toContain('02200000001');
  });

  it('toggle favorite twice returns to the original state', async () => {
    const a = await ahmed.post('/api/customer/favorites/toggle').send({ item_type: 'Product', item_id: 5 }).expect(200);
    expect(a.body.data.is_favorite).toBe(false);
    const b = await ahmed.post('/api/customer/favorites/toggle').send({ item_type: 'Product', item_id: 5 }).expect(200);
    expect(b.body.data.is_favorite).toBe(true);
  });
});

describe('cart (3.5.d) and return codes', () => {
  it('shows the seeded cart with a per-business breakdown and a quote', async () => {
    const { body } = await ahmed.get('/api/customer/cart?voucher_id=4').expect(200);
    expect(body.data.items).toHaveLength(2);
    expect(body.data.businesses).toHaveLength(2);
    expect(body.data.quote).toMatchObject({ subtotal: 150, delivery_fees: 40, voucher_discount: 15, total: 175 });
  });

  it('-5 zone mismatch: a Zamalek product in a Maadi cart', async () => {
    const { body } = await ahmed.post('/api/customer/cart/items').send({ product_id: 11, quantity: 1 }).expect(422);
    expect(body).toMatchObject({ code: -5 });
    expect(body.message).toMatch(/does not deliver to your active address/);
  });

  it('-4 unavailable product (Feteer)', async () => {
    const { body } = await ahmed.post('/api/customer/cart/items').send({ product_id: 4, quantity: 1 }).expect(422);
    expect(body.code).toBe(-4);
  });

  it('-6 over 10 of one product (1 already in cart + 10)', async () => {
    const { body } = await ahmed.post('/api/customer/cart/items').send({ product_id: 1, quantity: 10 }).expect(422);
    expect(body).toMatchObject({ code: -6 });
    expect(body.message).toMatch(/at most 10/);
  });

  it('quantity 11 is rejected before the database is called', async () => {
    const { body } = await ahmed.post('/api/customer/cart/items').send({ product_id: 1, quantity: 11 }).expect(400);
    expect(body.fields.quantity).toMatch(/at most 10/);
  });

  it('change quantity (remove + add in one transaction) keeps the note', async () => {
    await ahmed.patch('/api/customer/cart/items/1').send({ quantity: 2 }).expect(200);
    const { body } = await ahmed.get('/api/customer/cart').expect(200);
    expect(body.data.items.find((i: { product_id: number }) => i.product_id === 1)).toMatchObject({ quantity: 2, notes: 'Extra sauce' });
    await ahmed.patch('/api/customer/cart/items/1').send({ quantity: 1 }).expect(200);
  });
});

describe('checkout (3.5.e)', () => {
  it('-7 expired card', async () => {
    const { body } = await ahmed.post('/api/customer/cart/checkout').send({ payment_method: 'Card', card_id: 2 }).expect(422);
    expect(body).toMatchObject({ code: -7, title: 'Card cannot be used' });
  });

  it("someone else's card is refused before checkout", async () => {
    await ahmed.post('/api/customer/cart/checkout').send({ payment_method: 'Card', card_id: 3 }).expect(404);
  });

  it('-7 wallet too low (Sara: EGP 50)', async () => {
    await sara.post('/api/customer/cart/items').send({ product_id: 6, quantity: 1 }).expect(200);
    const { body } = await sara.post('/api/customer/cart/checkout').send({ payment_method: 'Wallet' }).expect(422);
    expect(body).toMatchObject({ code: -7, fix: 'Choose Cash or Card.' });
  });

  it('wallet + SAVE10 voucher places the order and assigns riders', async () => {
    const { body } = await ahmed.post('/api/customer/cart/checkout').send({ payment_method: 'Wallet', voucher_id: 4 }).expect(200);
    newOrderId = body.data.order_id;
    expect(newOrderId).toBeGreaterThan(8);
    const order = await ahmed.get(`/api/customer/orders/${newOrderId}`).expect(200);
    expect(order.body.data).toMatchObject({ status: 'Placed', total_amount: 175, discount_amount: 15, payment_method: 'Wallet' });
    expect(order.body.data.suborders).toHaveLength(2);
    for (const s of order.body.data.suborders) {
      expect(s.status).toBe('Assigned');
      expect(s.rider_name).toBeTruthy();
      expect(s.eta).not.toBeNull();
    }
    expect(order.body.data.cancel).toMatchObject({ can_cancel: true, refund_amount: 175, refund_to: 'Wallet' });
    const prof = await ahmed.get('/api/customer/profile').expect(200);
    expect(prof.body.data.wallet_balance).toBe(325);
  });

  it('-9 empty cart', async () => {
    const { body } = await ahmed.post('/api/customer/cart/checkout').send({ payment_method: 'Cash' }).expect(422);
    expect(body).toMatchObject({ code: -9, title: 'Your cart is empty' });
  });
});

describe('orders (3.6.c-e)', () => {
  it('cancel refunds the wallet and restores the voucher', async () => {
    const { body } = await ahmed.post(`/api/customer/orders/${newOrderId}/cancel`).expect(200);
    expect(body.data).toMatchObject({ refund_amount: 175, refund_to: 'Wallet' });
    const prof = await ahmed.get('/api/customer/profile').expect(200);
    expect(prof.body.data.wallet_balance).toBe(500);
    const v = await ahmed.get('/api/customer/vouchers').expect(200);
    expect(v.body.data.map((x: { promo_code: string }) => x.promo_code)).toContain('SAVE10');
  });

  it('-4 cannot cancel an order that was picked up (order 6)', async () => {
    const { body } = await ahmed.post('/api/customer/orders/6/cancel').expect(422);
    expect(body.code).toBe(-4);
  });

  it("another customer's order is not visible (404)", async () => {
    await ahmed.get('/api/customer/orders/2').expect(404);
    await ahmed.post('/api/customer/orders/2/cancel').expect(404);
  });

  it('reorder copies available items to a new cart; again -> -2', async () => {
    await ahmed.post('/api/customer/orders/1/reorder').send({ address_id: 1 }).expect(200);
    const c = await ahmed.get('/api/customer/cart').expect(200);
    expect(c.body.data.items.length).toBeGreaterThan(0);
    const { body } = await ahmed.post('/api/customer/orders/1/reorder').send({ address_id: 1 }).expect(422);
    expect(body.code).toBe(-2);
  });

  it('feedback on a delivered part; twice -> -2; not delivered -> -4', async () => {
    await ahmed.post('/api/customer/suborders/2/feedback').send({ headline: 'Great pizza', rating: 5 }).expect(200);
    expect((await ahmed.post('/api/customer/suborders/2/feedback').send({ headline: 'Again', rating: 4 })).body.code).toBe(-2);
    expect((await ahmed.post('/api/customer/suborders/9/feedback').send({ headline: 'Early', rating: 4 })).body.code).toBe(-4);
  });

  it('rider already rated -> -2; another customer\'s part -> 404', async () => {
    expect((await ahmed.post('/api/customer/suborders/2/rate-rider').send({ rating: 5 })).body.code).toBe(-2);
    await ahmed.post('/api/customer/suborders/4/rate-rider').send({ rating: 5 }).expect(404);
  });
});

describe('account (3.5.b, 3.5.c)', () => {
  it('cards show only the last 4 digits; duplicate -> -2; 15 digits -> 400', async () => {
    const { body } = await ahmed.get('/api/customer/cards').expect(200);
    expect(body.data[0].last_four_digits).toHaveLength(4);
    expect(JSON.stringify(body.data)).not.toContain('4111111111111111');
    expect((await ahmed.post('/api/customer/cards').send({ card_no: '4111 1111 1111 1111', card_holder_name: 'Ahmed', expiry: '2031-01' })).body.code).toBe(-2);
    await ahmed.post('/api/customer/cards').send({ card_no: '411111111111111', card_holder_name: 'Ahmed', expiry: '2031-01' }).expect(400);
  });

  it('-4 cannot delete an address that has carts', async () => {
    const { body } = await ahmed.delete('/api/customer/addresses/1').expect(422);
    expect(body).toMatchObject({ code: -4, title: 'Address in use' });
  });

  it("-3/404 cannot touch another customer's address", async () => {
    await ahmed.post('/api/customer/addresses/4/activate').expect(422);
  });

  it('add address becomes active; switch back', async () => {
    await ahmed.post('/api/customer/addresses').send({ description: 'Test Street 1', zone_id: 4 }).expect(200);
    let prof = await ahmed.get('/api/customer/profile');
    expect(prof.body.data.active_zone).toBe('Heliopolis');
    await ahmed.post('/api/customer/addresses/1/activate').expect(200);
    prof = await ahmed.get('/api/customer/profile');
    expect(prof.body.data.active_address_id).toBe(1);
  });
});
