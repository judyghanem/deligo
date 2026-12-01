// Shapes returned by the rider API (column names follow the SQL objects).

/** h_RiderProfile */
export type RiderProfile = {
  rider_id: number;
  rider_name: string;
  zone_name: string;
  vehicle_type: string;
  plate_no: string;
  is_available: boolean;
  account_status: string;
};

export type DeliveryStatus = 'Assigned' | 'Picked Up' | 'Delivered' | 'Cancelled';

/** My_Active_Deliveries (4.7.b) + h_RiderDeliveryDetails display columns + the parcel's items. */
export type ActiveDelivery = {
  delivery_id: number;
  order_id: number;
  suborder_id: number;
  business_name: string;
  customer_name: string;
  address_description: string;
  zone_name: string;
  status: 'Assigned' | 'Picked Up';
  assigned_at: string;
  picked_up_at: string | null;
  business_phone: string | null;
  customer_phone: string | null;
  payment_method: string | null;
  items: { product_name: string; quantity: number; notes: string | null }[];
};

export type RiderDashboard = { profile: RiderProfile; deliveries: ActiveDelivery[] };

/** My_Earnings (4.7.e) */
export type RiderEarnings = { completed_deliveries: number; total_delivery_fees: number; total_earnings: number };

/** My_Rating_Summary (4.7.f) */
export type RiderRatingSummary = {
  avg_rating: number | null;
  ratings_count: number;
  five_star: number;
  four_star: number;
  three_star: number;
  two_star: number;
  one_star: number;
};

/** My_Delivery_History (4.7.g) */
export type RiderHistoryRow = {
  delivery_id: number;
  order_id: number;
  business_name: string;
  status: 'Delivered' | 'Cancelled';
  assigned_at: string;
  picked_up_at: string | null;
  delivered_at: string | null;
  tracking_time: number | null;
};

export type RiderPerformance = {
  from: string;
  to: string;
  earnings: RiderEarnings;
  rating: RiderRatingSummary;
  history: RiderHistoryRow[];
};
