// Ownership guards. Several Milestone 2 procedures take only an object id
// (Cancel_Order @order_id, Add_To_Cart @cart_id, Toggle_Product_Status @product_id,
// Mark_Picked_Up @delivery_id, Submit_Feedback @suborder_id, ...) and do not check
// who owns it. Before calling them, the API proves the object belongs to the
// signed-in user - using the user's own Milestone 2 / helper objects, so the
// ownership question is answered by the database too.
import { queryOne, scalar, p } from '../db/exec';
import { AppError } from '../errors/AppError';

async function exists(text: string, params: Parameters<typeof queryOne>[1]) {
  return (await queryOne(text, params)) !== null;
}

const deny = (what: string) => AppError.notFound(what); // 404, not 403: do not reveal other users' records

export async function assertOwnsOrder(customerId: number, orderId: number) {
  if (!(await exists('SELECT 1 AS x FROM dbo.My_Order_History(@c) WHERE order_id = @o', { c: p.int(customerId), o: p.int(orderId) })))
    throw deny('This order');
}

export async function assertOwnsSubOrder(customerId: number, suborderId: number): Promise<number> {
  const row = await queryOne<{ order_id: number }>(
    `SELECT h.order_id FROM dbo.My_Order_History(@c) h
     CROSS APPLY dbo.h_OrderSubOrders(h.order_id) s
     WHERE s.suborder_id = @s`,
    { c: p.int(customerId), s: p.int(suborderId) },
  );
  if (!row) throw deny('This part of the order');
  return row.order_id;
}

export async function assertOwnsAddress(customerId: number, addressId: number) {
  if (!(await exists('SELECT 1 AS x FROM dbo.h_MyAddresses(@c) WHERE address_id = @a', { c: p.int(customerId), a: p.int(addressId) })))
    throw deny('This address');
}

export async function assertOwnsCard(customerId: number, cardId: number) {
  if (!(await exists('SELECT 1 AS x FROM dbo.h_MyCards(@c) WHERE card_id = @k', { c: p.int(customerId), k: p.int(cardId) })))
    throw deny('This card');
}

/** The customer's open cart for the active address, or null. The client never sends a cart id. */
export async function myActiveCart(customerId: number): Promise<number | null> {
  return scalar<number>('SELECT dbo.h_MyActiveCart(@c) AS v', { c: p.int(customerId) });
}

/** The partner's own business id (from h_MyBusiness), or null if not registered yet. */
export async function myBusinessId(partnerId: number): Promise<number | null> {
  const row = await queryOne<{ business_id: number }>('SELECT business_id FROM dbo.h_MyBusiness(@p)', { p: p.int(partnerId) });
  return row?.business_id ?? null;
}

export async function assertOwnsProduct(partnerId: number, productId: number) {
  if (!(await exists('SELECT 1 AS x FROM dbo.h_MyProducts(@p) WHERE product_id = @id', { p: p.int(partnerId), id: p.int(productId) })))
    throw deny('This product');
}

export async function assertOwnsActiveDelivery(riderId: number, deliveryId: number) {
  if (!(await exists('SELECT 1 AS x FROM dbo.My_Active_Deliveries(@r) WHERE delivery_id = @d', { r: p.int(riderId), d: p.int(deliveryId) })))
    throw deny('This delivery');
}
