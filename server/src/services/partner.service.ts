// Partner component (3.4 a-d). The partner's business id ALWAYS comes from
// h_MyBusiness(partner_id from the session); product ids are checked against
// h_MyProducts before Toggle_Product_Status / Set_Product_Promotion, which take a
// bare product id and do not check the owner.
import type {
  MyBusiness,
  MyProduct,
  PartnerOverview,
  PartnerPerformance,
  ProductInput,
  RatingBreakdown,
  RegisterBusinessInput,
  ReviewRow,
  UpdateBusinessInput,
} from '@deligo/shared';
import { bool, execProc, hhmm, nums, p, query, queryOne } from '../db/exec';
import { AppError, ensureOk } from '../errors/AppError';
import { assertOwnsProduct, myBusinessId } from '../auth/ownership';

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v === null || v === undefined ? null : String(v));

export async function myBusiness(pid: number): Promise<MyBusiness | null> {
  const b = await queryOne('SELECT * FROM dbo.h_MyBusiness(@p)', { p: p.int(pid) });
  if (!b) return null;
  const phones = await query<{ phone: string }>('SELECT phone FROM dbo.h_BusinessPhones(@b) ORDER BY phone', { b: p.int(b.business_id as number) });
  return {
    ...(b as unknown as MyBusiness),
    opening_hour: hhmm(b.opening_hour),
    closing_hour: hhmm(b.closing_hour),
    phones: phones.map((x) => x.phone),
  };
}

export async function myProducts(pid: number): Promise<MyProduct[]> {
  const rows = await query('SELECT * FROM dbo.h_MyProducts(@p) ORDER BY category, product_name', { p: p.int(pid) });
  return rows.map((r) => ({ ...nums(r, ['price', 'discount_amount', 'final_price']), is_available: bool(r.is_available) })) as MyProduct[];
}

async function ratings(businessId: number): Promise<RatingBreakdown | null> {
  const r = await queryOne('SELECT * FROM dbo.BusinessFeedbackOverview(@b)', { b: p.int(businessId) });
  return r ? (nums(r, ['avg_rating']) as unknown as RatingBreakdown) : null;
}

export async function overview(pid: number): Promise<PartnerOverview> {
  const [prof, business, products] = await Promise.all([
    queryOne<{ partner_name: string }>('SELECT partner_name FROM dbo.h_PartnerProfile(@p)', { p: p.int(pid) }),
    myBusiness(pid),
    myProducts(pid),
  ]);
  return {
    partner_name: prof?.partner_name ?? '',
    business,
    products,
    ratings: business ? await ratings(business.business_id) : null,
  };
}

async function requireBusiness(pid: number): Promise<number> {
  const id = await myBusinessId(pid);
  if (!id) throw new AppError(409, { title: 'Register your business first', message: 'You need a business before you can do this.', fix: 'Open "My business" and register it.' });
  return id;
}

export async function performance(pid: number, from: string, to: string): Promise<PartnerPerformance> {
  const bid = await requireBusiness(pid);
  const [sales, rt, reviews] = await Promise.all([
    // BusinessSalesReport (4.5.f): units and revenue per product in the period.
    query('SELECT * FROM dbo.BusinessSalesReport(@b, @f, @t) ORDER BY revenue_per_product DESC', {
      b: p.int(bid),
      f: p.date(from),
      t: p.date(to),
    }),
    ratings(bid),
    query('SELECT * FROM dbo.h_BusinessReviews(@b) ORDER BY feedback_date DESC', { b: p.int(bid) }),
  ]);
  return {
    from,
    to,
    sales: sales.map((s) => nums(s, ['units_sold', 'revenue_per_product'])) as PartnerPerformance['sales'],
    ratings: rt,
    reviews: reviews.map((r) => ({ ...r, feedback_date: iso(r.feedback_date) })) as ReviewRow[],
  };
}

/* ------------------------------------------------------------------ writes */

export async function registerBusiness(pid: number, i: RegisterBusinessInput) {
  const restaurant = i.business_type === 'Restaurant';
  const { rc } = await execProc('Register_Business', {
    partner_id: p.int(pid),
    name: p.str(i.name, 100),
    description: p.str(i.description || null, 255),
    link_website: p.str(i.link_website || null, 255),
    zone_id: p.int(i.zone_id),
    opening_hour: p.time(i.opening_hour),
    closing_hour: p.time(i.closing_hour),
    expected_delivery_time: p.int(i.expected_delivery_time),
    phone: p.char(i.phone || null, 11),
    business_type: p.str(i.business_type, 20),
    cuisine_type: p.str(restaurant ? i.cuisine_type : null, 50),
    food_category: p.str(restaurant ? i.food_category : null, 50),
    pharmacy_type: p.str(restaurant ? null : i.pharmacy_type, 50),
  });
  ensureOk('Register_Business', rc);
}

export async function updateBusiness(pid: number, i: UpdateBusinessInput) {
  const bid = await requireBusiness(pid);
  // NULL means "keep the current value" inside Update_Business_Info (4.5.b).
  const { rc } = await execProc('Update_Business_Info', {
    business_id: p.int(bid),
    opening_hour: p.time(i.opening_hour || null),
    closing_hour: p.time(i.closing_hour || null),
    phone: p.char(i.phone || null, 11),
    link_website: p.str(i.link_website || null, 255),
  });
  ensureOk('Update_Business_Info', rc);
}

export async function upsertProduct(pid: number, productId: number | null, i: ProductInput) {
  const bid = await requireBusiness(pid);
  if (productId) await assertOwnsProduct(pid, productId);
  const { rc } = await execProc('Upsert_Product', {
    business_id: p.int(bid),
    product_id: p.int(productId),
    name: p.str(i.name, 100),
    description: p.str(i.description || null, 255),
    category: p.str(i.category, 50),
    price: p.money(i.price),
    is_available: p.bit(i.is_available),
  });
  ensureOk('Upsert_Product', rc);
}

export async function setProductStatus(pid: number, productId: number, isAvailable: boolean) {
  await assertOwnsProduct(pid, productId);
  const { rc } = await execProc('Toggle_Product_Status', { product_id: p.int(productId), is_available: p.bit(isAvailable) });
  ensureOk('Toggle_Product_Status', rc);
}

export async function setPromotion(pid: number, productId: number, discount: number) {
  await assertOwnsProduct(pid, productId);
  const { rc } = await execProc('Set_Product_Promotion', { product_id: p.int(productId), discount_amount: p.money(discount) });
  ensureOk('Set_Product_Promotion', rc);
}
