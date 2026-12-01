// Customer actions. Each one calls its Milestone 2 procedure; the website adds only
// orchestration (which procedure, in what order) and ownership checks for the
// procedures that take a bare object id.
import type { AddToCartInput, AddressInput, CardInput, CheckoutInput, FeedbackInput } from '@deligo/shared';
import { execProc, p, query, queryOne, withTransaction } from '../db/exec';
import { ensureOk, ProcError } from '../errors/AppError';
import { assertOwnsAddress, assertOwnsCard, assertOwnsOrder, assertOwnsSubOrder, myActiveCart } from '../auth/ownership';
import { profile, vouchers } from './customer.read';

/* ------------------------------------------------------------------ addresses */

export async function addAddress(cid: number, i: AddressInput) {
  // Add_Customer_Address (4.6.a) also makes the new address the active one.
  const { rc } = await execProc('Add_Customer_Address', {
    customer_id: p.int(cid),
    description: p.str(i.description, 150),
    zone_id: p.int(i.zone_id),
  });
  ensureOk('Add_Customer_Address', rc);
}

export async function updateAddress(cid: number, addressId: number, i: AddressInput) {
  const { rc } = await execProc('Update_Delete_Customer_Address', {
    customer_id: p.int(cid),
    address_id: p.int(addressId),
    description: p.str(i.description, 150),
    zone_id: p.int(i.zone_id),
    action: p.str('Update', 20),
  });
  ensureOk('Update_Delete_Customer_Address', rc, 'Update');
}

export async function deleteAddress(cid: number, addressId: number) {
  const { rc } = await execProc('Update_Delete_Customer_Address', {
    customer_id: p.int(cid),
    address_id: p.int(addressId),
    description: p.str(null, 150),
    zone_id: p.int(null),
    action: p.str('Delete', 20),
  });
  ensureOk('Update_Delete_Customer_Address', rc, 'Delete');
}

export async function activateAddress(cid: number, addressId: number) {
  const { rc } = await execProc('Change_Active_Address', { customer_id: p.int(cid), new_address_id: p.int(addressId) });
  ensureOk('Change_Active_Address', rc);
}

/* ------------------------------------------------------------------ cards */

export async function addCard(cid: number, i: CardInput) {
  const [y, m] = i.expiry.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  const { rc } = await execProc('Add_Card', {
    customer_id: p.int(cid),
    card_no: p.char(i.card_no, 16),
    card_holder_name: p.str(i.card_holder_name, 100),
    expiration_date: p.date(`${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`),
  });
  ensureOk('Add_Card', rc);
}

/* ------------------------------------------------------------------ favorites */

export async function toggleFavorite(cid: number, type: 'Business' | 'Product', itemId: number) {
  const { rc } = await execProc('Toggle_Favorite', { customer_id: p.int(cid), item_id: p.int(itemId), item_type: p.str(type, 20) });
  ensureOk('Toggle_Favorite', rc);
  const now =
    type === 'Product'
      ? await queryOne('SELECT 1 AS x FROM dbo.My_Favorites(@c) WHERE product_id = @i', { c: p.int(cid), i: p.int(itemId) })
      : await queryOne('SELECT 1 AS x FROM dbo.h_MyFavoriteBusinesses(@c) WHERE business_id = @i', { c: p.int(cid), i: p.int(itemId) });
  return { is_favorite: !!now };
}

/* ------------------------------------------------------------------ cart */

/** Create_Cart (4.6.e) for the active address if there is no open cart yet. */
async function ensureCart(cid: number): Promise<{ cartId: number; created: boolean }> {
  const existing = await myActiveCart(cid);
  if (existing) return { cartId: existing, created: false };
  const { rc } = await execProc('Create_Cart', { customer_id: p.int(cid) });
  if (rc !== 0 && rc !== -2) throw new ProcError('Create_Cart', rc);
  const cartId = await myActiveCart(cid);
  if (!cartId) throw new ProcError('Create_Cart', -1);
  return { cartId, created: rc === 0 };
}

export async function addToCart(cid: number, i: AddToCartInput) {
  const { cartId, created } = await ensureCart(cid);
  const { rc } = await execProc('Add_To_Cart', {
    cart_id: p.int(cartId),
    product_id: p.int(i.product_id),
    quantity: p.int(i.quantity),
    notes: p.str(i.notes || null, 255),
  });
  ensureOk('Add_To_Cart', rc);
  return { created };
}

export async function removeFromCart(cid: number, productId: number) {
  const cartId = await myActiveCart(cid);
  if (!cartId) throw new ProcError('Remove_From_Cart', -1);
  const { rc } = await execProc('Remove_From_Cart', { cart_id: p.int(cartId), product_id: p.int(productId) });
  ensureOk('Remove_From_Cart', rc);
}

/** There is no "set quantity" procedure: remove the line and add it again with the
 *  new quantity (and its note), atomically - if Add_To_Cart refuses, nothing changes. */
export async function setQuantity(cid: number, productId: number, quantity: number) {
  const cartId = await myActiveCart(cid);
  if (!cartId) throw new ProcError('Remove_From_Cart', -1);
  const line = await queryOne<{ notes: string | null }>('SELECT notes FROM dbo.h_CartItems(@k) WHERE product_id = @p', {
    k: p.int(cartId),
    p: p.int(productId),
  });
  if (!line) throw new ProcError('Remove_From_Cart', -1);
  await withTransaction(async (tx) => {
    const r1 = await execProc('Remove_From_Cart', { cart_id: p.int(cartId), product_id: p.int(productId) }, tx);
    ensureOk('Remove_From_Cart', r1.rc);
    const r2 = await execProc(
      'Add_To_Cart',
      { cart_id: p.int(cartId), product_id: p.int(productId), quantity: p.int(quantity), notes: p.str(line.notes, 255) },
      tx,
    );
    ensureOk('Add_To_Cart', r2.rc);
  });
}

/* ------------------------------------------------------------------ checkout */

export async function checkout(cid: number, i: CheckoutInput) {
  // No open cart: nothing to process. Shown with Checkout_Cart's own -9 message; we do NOT
  // create an empty cart here (it would block Reorder to this address with -2).
  const cartId = await myActiveCart(cid);
  if (!cartId) throw new ProcError('Checkout_Cart', -9);
  if (i.payment_method === 'Card' && i.card_id) await assertOwnsCard(cid, i.card_id);
  if (i.voucher_id && !(await vouchers(cid)).some((v) => v.voucher_id === i.voucher_id))
    throw new ProcError('Checkout_Cart', -1, 'voucher');

  const before = await queryOne<{ m: number | null }>('SELECT MAX(order_id) AS m FROM dbo.My_Order_History(@c)', { c: p.int(cid) });
  const { rc } = await execProc('Checkout_Cart', {
    cart_id: p.int(cartId),
    voucher_id: p.int(i.voucher_id ?? null),
    payment_method: p.str(i.payment_method, 20),
    card_id: p.int(i.payment_method === 'Card' ? (i.card_id ?? null) : null),
  });
  // Pick the message variant from what the customer chose (the code is the procedure's).
  const hint = rc === -7 ? i.payment_method : rc === -1 && i.voucher_id ? 'voucher' : undefined;
  ensureOk('Checkout_Cart', rc, hint);

  const after = await queryOne<{ order_id: number }>(
    'SELECT TOP 1 order_id FROM dbo.My_Order_History(@c) WHERE order_id > ISNULL(@b, 0) ORDER BY order_id DESC',
    { c: p.int(cid), b: p.int(before?.m ?? null) },
  );
  return { order_id: after?.order_id ?? null };
}

/* ------------------------------------------------------------------ orders */

export async function cancelOrder(cid: number, orderId: number) {
  await assertOwnsOrder(cid, orderId);
  const preview = await queryOne<{ refund_amount: number; refund_to: string }>('SELECT * FROM dbo.h_CancelPreview(@o)', { o: p.int(orderId) });
  const { rc } = await execProc('Cancel_Order', { order_id: p.int(orderId) });
  ensureOk('Cancel_Order', rc);
  return { refund_amount: Number(preview?.refund_amount ?? 0), refund_to: preview?.refund_to ?? 'Wallet' };
}

export async function reorder(cid: number, orderId: number, addressId: number) {
  await assertOwnsOrder(cid, orderId);
  await assertOwnsAddress(cid, addressId);
  const { rc } = await execProc('Reorder', { order_id: p.int(orderId), address_id: p.int(addressId) });
  ensureOk('Reorder', rc);
}

export async function submitFeedback(cid: number, suborderId: number, i: FeedbackInput) {
  await assertOwnsSubOrder(cid, suborderId);
  const { rc } = await execProc('Submit_Feedback', {
    suborder_id: p.int(suborderId),
    headline: p.str(i.headline, 100),
    description: p.str(i.description || null, 500),
    rating: p.int(i.rating),
  });
  ensureOk('Submit_Feedback', rc);
}

export async function rateRider(cid: number, suborderId: number, rating: number) {
  await assertOwnsSubOrder(cid, suborderId);
  const { rc } = await execProc('Rate_Rider', { suborder_id: p.int(suborderId), rider_rating: p.int(rating) });
  ensureOk('Rate_Rider', rc);
}

export { profile, query };
