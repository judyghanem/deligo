// Customer reads. Every query reads a Milestone 2 object or a Team 128 helper,
// always scoped to the signed-in customer's id from the session.
import type {
  Address,
  BusinessCardRow,
  BusinessPage,
  Cart,
  CustomerHome,
  CustomerProfile,
  OrderDetail,
  OrderSummary,
  ProductRow,
  SavedCard,
  SubOrder,
  Voucher,
} from '@deligo/shared';
import { bool, hhmm, nums, p, query, queryOne } from '../db/exec';
import { myActiveCart } from '../auth/ownership';
import { AppError } from '../errors/AppError';

const CARD_COLS = `c.business_id, c.business_name, c.description, c.business_type, c.cuisine_type, c.food_category, c.pharmacy_type,
  c.zone_id, c.zone_name, c.delivery_fee, c.is_open_now, c.expected_delivery_time, c.avg_rating, c.ratings_count, c.available_products`;

const card = (r: Record<string, unknown>): BusinessCardRow =>
  ({
    ...nums(r, ['delivery_fee', 'avg_rating']),
    is_open_now: bool(r.is_open_now),
    same_zone: r.same_zone === undefined ? undefined : bool(r.same_zone),
  }) as BusinessCardRow;

const product = (r: Record<string, unknown>): ProductRow =>
  ({
    ...nums(r, ['price', 'discount_amount', 'final_price']),
    is_available: r.is_available === undefined ? undefined : bool(r.is_available),
    is_orderable: r.is_orderable === undefined ? undefined : bool(r.is_orderable),
  }) as ProductRow;

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v === null || v === undefined ? null : String(v));
/** DATE columns (no time): format from local parts so the day never shifts. */
const ymd = (v: unknown) => {
  const d = v instanceof Date ? v : new Date(String(v));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export async function profile(cid: number): Promise<CustomerProfile> {
  const r = await queryOne('SELECT * FROM dbo.h_CustomerProfile(@c)', { c: p.int(cid) });
  if (!r) throw AppError.unauthorized();
  return nums(r, ['wallet_balance']) as unknown as CustomerProfile;
}

async function favoriteIds(cid: number) {
  const [prods, biz] = await Promise.all([
    query<{ product_id: number }>('SELECT product_id FROM dbo.My_Favorites(@c)', { c: p.int(cid) }),
    query<{ business_id: number }>('SELECT business_id FROM dbo.h_MyFavoriteBusinesses(@c)', { c: p.int(cid) }),
  ]);
  return { products: new Set(prods.map((x) => x.product_id)), businesses: new Set(biz.map((x) => x.business_id)) };
}

/* ------------------------------------------------------------------ orders */

export async function orders(cid: number): Promise<OrderSummary[]> {
  const c = { c: p.int(cid) };
  const [rows, items] = await Promise.all([
    query('SELECT * FROM dbo.My_Order_History(@c) ORDER BY order_date DESC, order_id DESC', c),
    query<{ order_id: number; product_name: string; quantity: number; category: string; business_name: string }>(
      `SELECT h.order_id, i.product_name, i.quantity, i.category, i.business_name
       FROM dbo.My_Order_History(@c) h CROSS APPLY dbo.h_OrderItems(h.order_id) i`,
      c,
    ),
  ]);
  return rows.map((r) => {
    const mine = items.filter((i) => i.order_id === r.order_id);
    return {
      ...(nums(r, ['discount_amount', 'total_amount', 'refunded_amount']) as unknown as OrderSummary),
      order_date: iso(r.order_date)!,
      businesses: [...new Set(mine.map((i) => i.business_name))],
      items: mine.map(({ product_name, quantity, category }) => ({ product_name, quantity, category })),
    };
  });
}

export async function orderDetail(cid: number, orderId: number): Promise<OrderDetail> {
  const all = await orders(cid);
  const summary = all.find((o) => o.order_id === orderId);
  if (!summary) throw AppError.notFound('This order');
  const o = { o: p.int(orderId) };
  const [subs, etas, items, cancel] = await Promise.all([
    query('SELECT * FROM dbo.h_OrderSubOrders(@o) ORDER BY suborder_id', o),
    query('SELECT * FROM dbo.h_SubOrderETA(@o)', o),
    query('SELECT * FROM dbo.h_OrderItems(@o)', o),
    queryOne('SELECT * FROM dbo.h_CancelPreview(@o)', o),
  ]);
  const suborders: SubOrder[] = subs.map((s) => {
    const eta = etas.find((e) => e.suborder_id === s.suborder_id);
    return {
      ...(nums(s, ['total_price', 'delivery_fee']) as unknown as SubOrder),
      assigned_at: iso(s.assigned_at),
      picked_up_at: iso(s.picked_up_at),
      delivered_at: iso(s.delivered_at),
      has_feedback: bool(s.has_feedback),
      eta: eta
        ? {
            eta_earliest: iso(eta.eta_earliest)!,
            eta_latest: iso(eta.eta_latest)!,
            is_late: bool(eta.is_late),
            zone_avg_ride_time: eta.zone_avg_ride_time === null ? null : Number(eta.zone_avg_ride_time),
          }
        : null,
      items: items
        .filter((i) => i.business_id === s.business_id)
        .map((i) => nums(i, ['unit_price', 'line_total'])) as SubOrder['items'],
    };
  });
  return {
    ...summary,
    suborders,
    cancel: cancel
      ? { refund_amount: Number(cancel.refund_amount), refund_to: String(cancel.refund_to), can_cancel: bool(cancel.can_cancel) }
      : null,
  };
}

/* ------------------------------------------------------------------ home */

export async function home(cid: number): Promise<CustomerHome> {
  const prof = await profile(cid);
  const c = { c: p.int(cid) };
  const [categories, nearby, recommended, favProducts, favBusinesses, allOrders, favs] = await Promise.all([
    query<{ category: string; product_count: number; business_count: number }>(
      'SELECT category, product_count, business_count FROM dbo.h_ProductCategories ORDER BY business_count DESC, product_count DESC, category',
    ),
    prof.active_zone_id
      ? query(`SELECT ${CARD_COLS} FROM dbo.h_BusinessCards c WHERE c.zone_id = @z ORDER BY c.is_open_now DESC, c.avg_rating DESC, c.business_name`, {
          z: p.int(prof.active_zone_id),
        })
      : Promise.resolve([]),
    query(
      `SELECT r.product_id, r.product_name, r.category, r.final_price, i.description, i.price, i.discount_amount, i.business_id, i.business_name
       FROM dbo.Recommended_Products(@c) r JOIN dbo.h_ProductIndex i ON i.product_id = r.product_id`,
      c,
    ),
    query(
      `SELECT f.product_id, f.product_name, f.business_name, f.is_orderable, i.description, i.category, i.price, i.discount_amount, i.final_price, i.business_id
       FROM dbo.My_Favorites(@c) f JOIN dbo.h_ProductIndex i ON i.product_id = f.product_id`,
      c,
    ),
    query('SELECT * FROM dbo.h_MyFavoriteBusinesses(@c)', c),
    orders(cid),
    favoriteIds(cid),
  ]);
  return {
    profile: prof,
    categories,
    nearby: nearby.map(card).map((b) => ({ ...b, is_favorite: favs.businesses.has(b.business_id) })),
    recommended: recommended.map(product).map((x) => ({ ...x, is_favorite: favs.products.has(x.product_id) })),
    favoriteProducts: favProducts.map(product).map((x) => ({ ...x, is_favorite: true })),
    favoriteBusinesses: favBusinesses.map((b) => ({ ...card(b), is_favorite: true })),
    activeOrders: allOrders.filter((o) => o.status === 'Placed' || o.status === 'In Progress'),
    recentOrders: allOrders.filter((o) => o.status === 'Delivered').slice(0, 4),
  };
}

/* ------------------------------------------------------------------ explore */

export async function explore(cid: number, opts: { q?: string; category?: string }) {
  const prof = await profile(cid);
  const favs = await favoriteIds(cid);
  let rows: Record<string, unknown>[] = [];
  let source: 'search' | 'category' | 'zone' = 'zone';
  if (opts.q) {
    source = 'search';
    // Search_Platform (4.8.a): Active businesses in my active zone whose name matches.
    rows = await query(
      `SELECT ${CARD_COLS}, s.priority FROM dbo.Search_Platform(@c, @q) s
       JOIN dbo.h_BusinessCards c ON c.business_id = s.business_id
       ORDER BY s.priority, s.business_id`,
      { c: p.int(cid), q: p.str(opts.q, 100) },
    );
  } else if (opts.category) {
    source = 'category';
    // Nearby_Businesses_By_Category (4.8.c): same zone first, then fastest zones.
    rows = prof.active_address_id
      ? await query(
          `SELECT ${CARD_COLS}, n.same_zone, n.zone_avg_delivery_time FROM dbo.Nearby_Businesses_By_Category(@a, @cat) n
           JOIN dbo.h_BusinessCards c ON c.business_id = n.business_id
           ORDER BY n.same_zone DESC, n.zone_avg_delivery_time, n.business_id`,
          { a: p.int(prof.active_address_id), cat: p.str(opts.category, 50) },
        )
      : [];
  } else if (prof.active_zone_id) {
    rows = await query(`SELECT ${CARD_COLS} FROM dbo.h_BusinessCards c WHERE c.zone_id = @z ORDER BY c.business_name`, {
      z: p.int(prof.active_zone_id),
    });
  }
  return {
    source,
    zone: prof.active_zone,
    hasAddress: !!prof.active_address_id,
    businesses: rows.map(card).map((b) => ({ ...b, is_favorite: favs.businesses.has(b.business_id) })),
  };
}

/* ------------------------------------------------------------------ business page */

export async function businessPage(cid: number, businessId: number): Promise<BusinessPage> {
  const b = { b: p.int(businessId) };
  const [details, products, phones, cardRow, profileRow, ratings, reviews, favs] = await Promise.all([
    queryOne('SELECT * FROM dbo.h_BusinessDetails(@b)', b),
    query(
      `SELECT bp.*, i.business_id, i.business_name FROM dbo.h_BusinessProducts(@b) bp
       JOIN dbo.h_ProductIndex i ON i.product_id = bp.product_id ORDER BY bp.category, bp.product_name`,
      b,
    ),
    query<{ phone: string }>('SELECT phone FROM dbo.h_BusinessPhones(@b)', b),
    queryOne('SELECT business_type, cuisine_type, food_category, pharmacy_type, delivery_fee, zone_id FROM dbo.h_BusinessCards WHERE business_id = @b', b),
    queryOne<{ business_type: string | null }>('SELECT business_type FROM dbo.allBusinessProfiles WHERE business_id = @b', b),
    queryOne('SELECT * FROM dbo.BusinessFeedbackOverview(@b)', b),
    query('SELECT * FROM dbo.h_BusinessReviews(@b) ORDER BY feedback_date DESC', b),
    favoriteIds(cid),
  ]);
  if (!details) throw AppError.notFound('This business');
  const prof = await profile(cid);
  return {
    business: {
      ...(nums(details, ['avg_rating']) as unknown as BusinessPage['business']),
      opening_hour: hhmm(details.opening_hour),
      closing_hour: hhmm(details.closing_hour),
      is_open_now: bool(details.is_open_now),
      business_type: (cardRow?.business_type as string) ?? profileRow?.business_type ?? null,
      cuisine_type: (cardRow?.cuisine_type as string) ?? null,
      food_category: (cardRow?.food_category as string) ?? null,
      pharmacy_type: (cardRow?.pharmacy_type as string) ?? null,
      delivery_fee: cardRow ? Number(cardRow.delivery_fee) : null,
      // Display only - Add_To_Cart enforces the zone rule (return code -5).
      delivers_to_you: !!cardRow && cardRow.zone_id === prof.active_zone_id,
      is_favorite: favs.businesses.has(businessId),
    },
    phones: phones.map((x) => x.phone),
    products: products.map(product).map((x) => ({ ...x, is_favorite: favs.products.has(x.product_id) })),
    ratings: (ratings ? nums(ratings, ['avg_rating']) : {}) as BusinessPage['ratings'],
    reviews: reviews.map((r) => ({ ...r, feedback_date: iso(r.feedback_date) })) as BusinessPage['reviews'],
  };
}

/* ------------------------------------------------------------------ favorites */

export async function favorites(cid: number) {
  const c = { c: p.int(cid) };
  const [prods, biz] = await Promise.all([
    query(
      `SELECT f.product_id, f.product_name, f.business_name, f.is_orderable, i.description, i.category, i.price, i.discount_amount, i.final_price, i.business_id
       FROM dbo.My_Favorites(@c) f JOIN dbo.h_ProductIndex i ON i.product_id = f.product_id`,
      c,
    ),
    query('SELECT * FROM dbo.h_MyFavoriteBusinesses(@c)', c),
  ]);
  return {
    products: prods.map(product).map((x) => ({ ...x, is_favorite: true })),
    businesses: biz.map((b) => ({ ...card(b), is_favorite: true, status: b.status })),
  };
}

/* ------------------------------------------------------------------ cart */

export async function cart(cid: number, voucherId?: number | null): Promise<Cart> {
  const prof = await profile(cid);
  const cartId = await myActiveCart(cid);
  if (!cartId) return { cart_id: null, address: prof.active_address, zone: prof.active_zone, items: [], businesses: [], quote: null };
  const k = { k: p.int(cartId) };
  const [items, businesses, quote] = await Promise.all([
    query(
      `SELECT ci.*, i.category FROM dbo.h_CartItems(@k) ci JOIN dbo.h_ProductIndex i ON i.product_id = ci.product_id ORDER BY ci.business_name, ci.product_name`,
      k,
    ),
    query('SELECT * FROM dbo.h_CartBreakdown(@k) ORDER BY business_name', k),
    queryOne('SELECT * FROM dbo.h_CartQuote(@k, @v)', { ...k, v: p.int(voucherId ?? null) }),
  ]);
  return {
    cart_id: cartId,
    address: prof.active_address,
    zone: prof.active_zone,
    items: items.map((i) => ({ ...nums(i, ['unit_price', 'line_total']), is_available: bool(i.is_available) })) as Cart['items'],
    businesses: businesses.map((x) =>
      nums(x, ['items_before_discount', 'product_discounts', 'business_subtotal', 'delivery_fee']),
    ) as Cart['businesses'],
    quote: quote ? (nums(quote, ['subtotal', 'delivery_fees', 'voucher_discount', 'total']) as unknown as Cart['quote']) : null,
  };
}

/* ------------------------------------------------------------------ account */

export async function addresses(cid: number): Promise<Address[]> {
  const rows = await query('SELECT * FROM dbo.h_MyAddresses(@c) ORDER BY is_active DESC, address_id', { c: p.int(cid) });
  return rows.map((r) => ({ ...r, is_active: bool(r.is_active) })) as Address[];
}

export async function cards(cid: number): Promise<SavedCard[]> {
  const rows = await query('SELECT * FROM dbo.h_MyCards(@c) ORDER BY expiration_date DESC', { c: p.int(cid) });
  const today = new Date(new Date().toDateString());
  return rows.map((r) => {
    const exp = r.expiration_date instanceof Date ? r.expiration_date : new Date(String(r.expiration_date));
    return { ...r, expiration_date: ymd(exp), is_expired: exp < today } as SavedCard;
  });
}

export async function vouchers(cid: number): Promise<Voucher[]> {
  const rows = await query('SELECT * FROM dbo.h_MyVouchers(@c) ORDER BY expiry_date', { c: p.int(cid) });
  return rows.map((r) => ({
    ...nums(r, ['amount']),
    is_percentage: bool(r.is_percentage),
    expiry_date: ymd(r.expiry_date),
  })) as Voucher[];
}
