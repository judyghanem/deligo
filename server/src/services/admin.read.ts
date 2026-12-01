// Admin reads (requirements 3.2 and 3.3). Every number comes from a Milestone 2 view /
// function or a given helper; the website only joins them for display and converts
// DECIMAL/BIT/DATE columns. "Can I act on this row?" is answered by the Milestone 2
// helpers h_AdminCanManageBusiness / h_AdminCanManageCustomer, the same checks the
// procedures run, so the UI and the API always agree.
import type {
  AdminBusinessRow,
  AdminCustomerRow,
  AdminDashboard,
  AdminHealth,
  AdminListRow,
  AdminVoucherRow,
  AdminZoneRow,
  BusinessRatingRow,
  DailyRevenue,
  MarketInsights,
  ReconcileRow,
  RevenueRow,
  RiderInsights,
  RiderSummaryRow,
  TopProductRow,
  TopRiderRow,
  ZoneComparison,
  ZoneComparisonRow,
} from '@deligo/shared';
import { bool, hhmm, nums, p, query, queryOne } from '../db/exec';

const ymd = (v: unknown) => {
  const d = v instanceof Date ? v : new Date(String(v));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/* ------------------------------------------------------------------ 3.3.a dashboard */

export async function dashboard(adminId: number): Promise<AdminDashboard> {
  const [h, mismatches, pending] = await Promise.all([
    queryOne<AdminHealth>('SELECT * FROM dbo.Platform_Health_Snapshot()'),
    query<ReconcileRow>('SELECT * FROM dbo.Reconcile_Order_Totals() ORDER BY order_id'),
    query<{ can_manage: unknown }>(
      'SELECT dbo.h_AdminCanManageBusiness(@a, business_id) AS can_manage FROM PendingBusinessApprovals',
      { a: p.int(adminId) },
    ),
  ]);
  return {
    health: nums(h ?? { active_businesses: 0, available_riders: 0, orders_today: 0, avg_delivery_time_today: null, low_ratings_today: 0 }, [
      'avg_delivery_time_today',
    ]),
    mismatches: mismatches.map((r) => nums(r, ['expected_total', 'order_total', 'payment_amount'])),
    pending_count: pending.length,
    pending_in_my_zone: pending.filter((r) => bool(r.can_manage)).length,
  };
}

/* ------------------------------------------------------------------ 3.2.b / c businesses */

function business(r: Record<string, unknown>): AdminBusinessRow {
  return {
    business_id: r.business_id as number,
    business_name: r.business_name as string,
    business_type: (r.business_type as AdminBusinessRow['business_type']) ?? null,
    zone_name: r.zone_name as string,
    partner_name: r.partner_name as string,
    status: r.status as AdminBusinessRow['status'],
    opening_hour: hhmm(r.opening_hour),
    closing_hour: hhmm(r.closing_hour),
    suspension_reason: (r.suspension_reason as string | null) ?? null,
    can_manage: bool(r.can_manage),
  };
}

/** PendingBusinessApprovals (4.2.e). */
export async function pendingBusinesses(adminId: number): Promise<AdminBusinessRow[]> {
  const rows = await query(
    `SELECT pba.*, 'Pending' AS status, NULL AS opening_hour, NULL AS closing_hour, NULL AS suspension_reason,
            dbo.h_AdminCanManageBusiness(@a, pba.business_id) AS can_manage
     FROM PendingBusinessApprovals pba
     ORDER BY pba.business_name`,
    { a: p.int(adminId) },
  );
  return rows.map(business);
}

/** allBusinessProfiles (4.2.a), filtered by status and type; suspension reasons from h_SuspendedBusinesses. */
export async function allBusinesses(adminId: number, f: { status?: string; type?: string }): Promise<AdminBusinessRow[]> {
  const rows = await query(
    `SELECT abp.*, sb.suspension_reason, dbo.h_AdminCanManageBusiness(@a, abp.business_id) AS can_manage
     FROM allBusinessProfiles abp
     LEFT JOIN h_SuspendedBusinesses sb ON sb.business_id = abp.business_id
     WHERE (@status IS NULL OR abp.status = @status)
       AND (@type IS NULL OR abp.business_type = @type)
     ORDER BY abp.business_name`,
    { a: p.int(adminId), status: p.str(f.status ?? null, 20), type: p.str(f.type ?? null, 20) },
  );
  return rows.map(business);
}

/** h_SuspendedBusinesses. */
export async function suspendedBusinesses(adminId: number): Promise<AdminBusinessRow[]> {
  const rows = await query(
    `SELECT sb.business_id, sb.business_name, sb.zone_name, sb.suspension_reason,
            abp.business_type, abp.partner_name, abp.status, abp.opening_hour, abp.closing_hour,
            dbo.h_AdminCanManageBusiness(@a, sb.business_id) AS can_manage
     FROM h_SuspendedBusinesses sb
     JOIN allBusinessProfiles abp ON abp.business_id = sb.business_id
     ORDER BY sb.business_name`,
    { a: p.int(adminId) },
  );
  return rows.map(business);
}

/* ------------------------------------------------------------------ 3.2.e / f customers */

/** h_CustomerList + h_BlacklistedCustomers; Lift is offered only where admin_id = me. */
export async function customers(adminId: number): Promise<AdminCustomerRow[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT cl.customer_id, cl.customer_name, cl.username, cl.email, cl.account_status, cl.active_zone,
            dbo.h_AdminCanManageCustomer(@a, cl.customer_id) AS can_manage,
            bc.reason AS blacklist_reason, bc.blacklisted_by, bc.admin_id AS blacklisted_by_id
     FROM h_CustomerList cl
     LEFT JOIN h_BlacklistedCustomers bc ON bc.customer_id = cl.customer_id
     ORDER BY cl.customer_name`,
    { a: p.int(adminId) },
  );
  return rows.map((r) => ({
    customer_id: r.customer_id as number,
    customer_name: r.customer_name as string,
    username: r.username as string,
    email: r.email as string,
    account_status: r.account_status as string,
    active_zone: (r.active_zone as string | null) ?? null,
    can_manage: bool(r.can_manage),
    blacklist_reason: (r.blacklist_reason as string | null) ?? null,
    blacklisted_by: (r.blacklisted_by as string | null) ?? null,
    blacklisted_by_me: r.blacklisted_by_id === adminId,
  }));
}

/** ActiveVouchers (4.2.d) with the customer name from h_CustomerList. */
export async function activeVouchers(): Promise<AdminVoucherRow[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT av.*, cl.customer_name
     FROM ActiveVouchers av
     JOIN h_CustomerList cl ON cl.customer_id = av.customer_id
     ORDER BY av.expiry_date, av.promo_code`,
  );
  return rows.map((r) => ({
    voucher_id: r.voucher_id as number,
    promo_code: r.promo_code as string,
    customer_id: r.customer_id as number,
    customer_name: r.customer_name as string,
    is_percentage: bool(r.is_percentage),
    amount: Number(r.amount),
    expiry_date: ymd(r.expiry_date),
  }));
}

/* ------------------------------------------------------------------ 3.2.d admins, 3.3.b zones */

export const admins = () => query<AdminListRow>('SELECT * FROM h_AdminList ORDER BY role, admin_name');

/** h_ZoneList + BusinessesPerZone (active businesses per zone). */
export async function zones(): Promise<AdminZoneRow[]> {
  const rows = await query<AdminZoneRow>(
    `SELECT z.zone_id, z.zone_name, z.delivery_fee, ISNULL(bpz.business_count, 0) AS business_count
     FROM h_ZoneList z
     LEFT JOIN BusinessesPerZone bpz ON bpz.zone_id = z.zone_id
     ORDER BY z.zone_name`,
  );
  return rows.map((r) => nums(r, ['delivery_fee']));
}

/* ------------------------------------------------------------------ 3.3.c zone comparison */

/** ZoneOrderReport (4.4.l) for EVERY zone (CROSS APPLY over h_ZoneList), next to
 *  BusinessesPerZone (4.2.b) and ZoneDeliveryPerformance (4.2.h). ZoneDeliveryPerformance
 *  has no date parameters, so delivery speed is all-time (the page says so). */
export async function zoneComparison(from: string, to: string): Promise<ZoneComparison> {
  const rows = await query<ZoneComparisonRow>(
    `SELECT z.zone_id, z.zone_name, bpz.business_count,
            zor.number_of_orders, zor.avg_order_total, zor.platform_commission,
            zdp.delivery_count, zdp.avg_tracking_time
     FROM h_ZoneList z
     CROSS APPLY dbo.ZoneOrderReport(z.zone_id, @f, @t) zor
     JOIN BusinessesPerZone bpz ON bpz.zone_id = z.zone_id
     JOIN ZoneDeliveryPerformance zdp ON zdp.zone_id = z.zone_id
     ORDER BY zor.number_of_orders DESC, zor.platform_commission DESC, z.zone_name`,
    { f: p.date(from), t: p.date(to) },
  );
  const zonesOut = rows.map((r) => nums(r, ['avg_order_total', 'platform_commission', 'avg_tracking_time']));
  // Highlights only read the report: the first row (most orders) is the strongest;
  // a zone with no orders in the range or no active business needs attention.
  const strongest = zonesOut[0] && zonesOut[0].number_of_orders > 0 ? zonesOut[0].zone_name : null;
  const needs_attention = zonesOut
    .filter((z) => z.number_of_orders === 0 || z.business_count === 0)
    .map((z) => ({
      zone_name: z.zone_name,
      why:
        z.business_count === 0 && z.number_of_orders === 0
          ? 'No active business and no orders in this period'
          : z.business_count === 0
            ? 'No active business right now'
            : 'No orders in this period',
    }));
  return { from, to, zones: zonesOut, strongest, needs_attention };
}

/* ------------------------------------------------------------------ 3.3.d revenue */

export async function dailyRevenue(date: string): Promise<DailyRevenue> {
  const rows = (
    await query<RevenueRow>('SELECT * FROM dbo.Daily_Revenue_Report(@d) ORDER BY zone_name, business_type', { d: p.date(date) })
  ).map((r) => nums(r, ['gross_sales', 'delivery_fees', 'platform_commission']));
  const totals = rows.reduce(
    (t, r) => ({
      number_of_suborders: t.number_of_suborders + r.number_of_suborders,
      gross_sales: t.gross_sales + r.gross_sales,
      delivery_fees: t.delivery_fees + r.delivery_fees,
      platform_commission: t.platform_commission + r.platform_commission,
    }),
    { number_of_suborders: 0, gross_sales: 0, delivery_fees: 0, platform_commission: 0 },
  );
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    date,
    rows,
    totals: { ...totals, gross_sales: round(totals.gross_sales), delivery_fees: round(totals.delivery_fees), platform_commission: round(totals.platform_commission) },
  };
}

/* ------------------------------------------------------------------ 3.3.e riders */

export async function riders(from: string, to: string): Promise<RiderInsights> {
  const [top, all] = await Promise.all([
    query<TopRiderRow>('SELECT * FROM dbo.TopRiders(@f, @t) ORDER BY rider_rank', { f: p.date(from), t: p.date(to) }),
    query<RiderSummaryRow>('SELECT * FROM RiderPerformanceSummary ORDER BY completed_deliveries ASC, avg_rating ASC, rider_name'),
  ]);
  return { from, to, top, all: all.map((r) => nums(r, ['avg_rating'])) };
}

/* ------------------------------------------------------------------ 3.3.f market */

export async function market(): Promise<MarketInsights> {
  const [products, ratings] = await Promise.all([
    query<TopProductRow>('SELECT * FROM TopSellingProducts ORDER BY units_sold DESC, product_id'),
    query<BusinessRatingRow>('SELECT * FROM BusinessRatingsSummary ORDER BY avg_rating DESC, ratings_count DESC, business_name'),
  ]);
  return {
    products: products.map((r) => nums(r, ['total_revenue'])),
    ratings: ratings.map((r) => nums(r, ['avg_rating'])),
  };
}
