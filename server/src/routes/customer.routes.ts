// Customer API (requirements 3.5 and 3.6). Every route requires a signed-in
// customer; the customer id always comes from the session (me(req)).
import { Router } from 'express';
import { z } from 'zod';
import {
  addToCartSchema,
  addressSchema,
  cardSchema,
  checkoutSchema,
  favoriteSchema,
  feedbackSchema,
  quantitySchema,
  reorderSchema,
  riderRatingSchema,
} from '@deligo/shared';
import { me, requireRole } from '../auth/guards';
import * as read from '../services/customer.read';
import * as write from '../services/customer.write';

export const customerRouter = Router().use(requireRole('customer'));

const idParam = (v: unknown) => z.coerce.number().int().positive().parse(v);
const ok = <T>(data: T, message?: string) => ({ ok: true as const, data, message });

/* reads */
customerRouter.get('/home', async (req, res) => res.json(ok(await read.home(me(req)))));
customerRouter.get('/businesses', async (req, res) => {
  const q = z.string().trim().max(100).optional().parse(req.query.q || undefined);
  const category = z.string().trim().max(50).optional().parse(req.query.category || undefined);
  res.json(ok(await read.explore(me(req), { q, category })));
});
customerRouter.get('/businesses/:id', async (req, res) => res.json(ok(await read.businessPage(me(req), idParam(req.params.id)))));
customerRouter.get('/favorites', async (req, res) => res.json(ok(await read.favorites(me(req)))));
customerRouter.get('/cart', async (req, res) => {
  const v = req.query.voucher_id ? idParam(req.query.voucher_id) : null;
  res.json(ok(await read.cart(me(req), v)));
});
customerRouter.get('/orders', async (req, res) => res.json(ok(await read.orders(me(req)))));
customerRouter.get('/orders/:id', async (req, res) => res.json(ok(await read.orderDetail(me(req), idParam(req.params.id)))));
customerRouter.get('/addresses', async (req, res) => res.json(ok(await read.addresses(me(req)))));
customerRouter.get('/cards', async (req, res) => res.json(ok(await read.cards(me(req)))));
customerRouter.get('/vouchers', async (req, res) => res.json(ok(await read.vouchers(me(req)))));

/* favorites */
customerRouter.post('/favorites/toggle', async (req, res) => {
  const i = favoriteSchema.parse(req.body);
  const r = await write.toggleFavorite(me(req), i.item_type, i.item_id);
  res.json(ok(r, r.is_favorite ? 'Added to your favorites.' : 'Removed from your favorites.'));
});

/* cart */
customerRouter.post('/cart/items', async (req, res) => {
  const r = await write.addToCart(me(req), addToCartSchema.parse(req.body));
  res.json(ok(r, r.created ? 'Started a new cart for your active address.' : 'Added to your cart.'));
});
customerRouter.patch('/cart/items/:productId', async (req, res) => {
  await write.setQuantity(me(req), idParam(req.params.productId), quantitySchema.parse(req.body).quantity);
  res.json(ok(null, 'Quantity updated.'));
});
customerRouter.delete('/cart/items/:productId', async (req, res) => {
  await write.removeFromCart(me(req), idParam(req.params.productId));
  res.json(ok(null, 'Removed from your cart.'));
});
customerRouter.post('/cart/checkout', async (req, res) => {
  const r = await write.checkout(me(req), checkoutSchema.parse(req.body));
  res.json(ok(r, 'Your order is placed!'));
});

/* orders */
customerRouter.post('/orders/:id/cancel', async (req, res) => {
  const r = await write.cancelOrder(me(req), idParam(req.params.id));
  const msg =
    r.refund_to === 'Wallet' && r.refund_amount > 0
      ? `Order cancelled. EGP ${r.refund_amount.toFixed(2)} was refunded to your wallet.`
      : 'Order cancelled. Nothing was charged because you chose cash.';
  res.json(ok(r, msg));
});
customerRouter.post('/orders/:id/reorder', async (req, res) => {
  await write.reorder(me(req), idParam(req.params.id), reorderSchema.parse(req.body).address_id);
  res.json(ok(null, 'Items added to a new cart. Review it and check out.'));
});
customerRouter.post('/suborders/:id/feedback', async (req, res) => {
  await write.submitFeedback(me(req), idParam(req.params.id), feedbackSchema.parse(req.body));
  res.json(ok(null, 'Thanks for your feedback!'));
});
customerRouter.post('/suborders/:id/rate-rider', async (req, res) => {
  await write.rateRider(me(req), idParam(req.params.id), riderRatingSchema.parse(req.body).rating);
  res.json(ok(null, 'Thanks for rating your rider!'));
});

/* addresses & cards */
customerRouter.post('/addresses', async (req, res) => {
  await write.addAddress(me(req), addressSchema.parse(req.body));
  res.json(ok(null, 'Address added and set as your active address.'));
});
customerRouter.put('/addresses/:id', async (req, res) => {
  await write.updateAddress(me(req), idParam(req.params.id), addressSchema.parse(req.body));
  res.json(ok(null, 'Address updated.'));
});
customerRouter.delete('/addresses/:id', async (req, res) => {
  await write.deleteAddress(me(req), idParam(req.params.id));
  res.json(ok(null, 'Address deleted.'));
});
customerRouter.post('/addresses/:id/activate', async (req, res) => {
  await write.activateAddress(me(req), idParam(req.params.id));
  res.json(ok(null, 'Active address changed.'));
});
customerRouter.post('/cards', async (req, res) => {
  await write.addCard(me(req), cardSchema.parse(req.body));
  res.json(ok(null, 'Card saved.'));
});
