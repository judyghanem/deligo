// Admin API response shapes (requirements 3.2 and 3.3). Column names are the ones
// the Milestone 2 views / functions return.

export type AdminProfileRow = {
  admin_id: number;
  admin_name: string;
  role: 'Super Admin' | 'Zone Admin';
  zone_id: number | null;
  zone_name: string | null;
};

/** Platform_Health_Snapshot (4.8.d) + Reconcile_Order_Totals (4.8.b). */
export type AdminHealth = {
  active_businesses: number;
  available_riders: number;
  orders_today: number;
  avg_delivery_time_today: number | null;
  low_ratings_today: number;
};
export type ReconcileRow = { order_id: number; expected_total: number; order_total: number; payment_amount: number | null };
export type AdminDashboard = {
  health: AdminHealth;
  mismatches: ReconcileRow[];
  pending_count: number;
  pending_in_my_zone: number;
};

/** allBusinessProfiles (4.2.a) + h_AdminCanManageBusiness + h_SuspendedBusinesses. */
export type AdminBusinessRow = {
  business_id: number;
  business_name: string;
  business_type: 'Restaurant' | 'Pharmacy' | null;
  zone_name: string;
  partner_name: string;
  status: 'Pending' | 'Active' | 'Suspended' | 'Rejected';
  opening_hour: string | null;
  closing_hour: string | null;
  suspension_reason: string | null;
  can_manage: boolean;
};

/** h_CustomerList + h_AdminCanManageCustomer + h_BlacklistedCustomers. */
export type AdminCustomerRow = {
  customer_id: number;
  customer_name: string;
  username: string;
  email: string;
  account_status: string;
  active_zone: string | null;
  can_manage: boolean;
  blacklist_reason: string | null;
  blacklisted_by: string | null;
  blacklisted_by_me: boolean;
};

/** ActiveVouchers (4.2.d) with the customer's name. */
export type AdminVoucherRow = {
  voucher_id: number;
  promo_code: string;
  customer_id: number;
  customer_name: string;
  is_percentage: boolean;
  amount: number;
  expiry_date: string;
};

/** h_AdminList. */
export type AdminListRow = { admin_id: number; admin_name: string; username: string; role: 'Super Admin' | 'Zone Admin'; zone_name: string | null };

/** h_ZoneList + BusinessesPerZone. */
export type AdminZoneRow = { zone_id: number; zone_name: string; delivery_fee: number; business_count: number };

/** ZoneOrderReport (per zone) + BusinessesPerZone + ZoneDeliveryPerformance. */
export type ZoneComparisonRow = {
  zone_id: number;
  zone_name: string;
  business_count: number;
  number_of_orders: number;
  avg_order_total: number | null;
  platform_commission: number;
  delivery_count: number;
  avg_tracking_time: number | null;
};
export type ZoneComparison = {
  from: string;
  to: string;
  zones: ZoneComparisonRow[];
  /** Most orders in the range (ties: higher commission). Null when no zone has orders. */
  strongest: string | null;
  /** Zones with no orders in the range, or no active business. */
  needs_attention: { zone_name: string; why: string }[];
};

/** Daily_Revenue_Report (4.4.n). */
export type RevenueRow = {
  zone_name: string;
  business_type: 'Restaurant' | 'Pharmacy';
  number_of_suborders: number;
  gross_sales: number;
  delivery_fees: number;
  platform_commission: number;
};
export type DailyRevenue = {
  date: string;
  rows: RevenueRow[];
  totals: { number_of_suborders: number; gross_sales: number; delivery_fees: number; platform_commission: number };
};

/** TopRiders (4.4.m) + RiderPerformanceSummary (4.2.f). */
export type TopRiderRow = { rider_rank: number; rider_id: number; rider_name: string; completed_delivery_count: number };
export type RiderSummaryRow = { rider_id: number; rider_name: string; zone_name: string; completed_deliveries: number; avg_rating: number | null };
export type RiderInsights = { from: string; to: string; top: TopRiderRow[]; all: RiderSummaryRow[] };

/** TopSellingProducts (4.2.g) + BusinessRatingsSummary (4.2.c). */
export type TopProductRow = { product_id: number; product_name: string; business_name: string; business_type: string; units_sold: number; total_revenue: number };
export type BusinessRatingRow = { business_id: number; business_name: string; avg_rating: number | null; ratings_count: number };
export type MarketInsights = { products: TopProductRow[]; ratings: BusinessRatingRow[] };
