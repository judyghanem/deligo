// Shapes returned by the customer API (column names follow the SQL objects).

export type CustomerProfile = {
  customer_id: number;
  customer_name: string;
  account_status: string;
  wallet_balance: number;
  active_address_id: number | null;
  active_address: string | null;
  active_zone_id: number | null;
  active_zone: string | null;
};

export type BusinessCardRow = {
  business_id: number;
  business_name: string;
  description?: string | null;
  business_type: 'Restaurant' | 'Pharmacy';
  cuisine_type: string | null;
  food_category: string | null;
  pharmacy_type: string | null;
  zone_id: number;
  zone_name: string;
  delivery_fee: number;
  is_open_now: boolean;
  expected_delivery_time: number;
  avg_rating: number | null;
  ratings_count: number;
  available_products?: number;
  same_zone?: boolean;
  is_favorite?: boolean;
};

export type ProductRow = {
  product_id: number;
  product_name: string;
  description: string | null;
  category: string;
  price: number;
  discount_amount: number;
  final_price: number;
  business_id: number;
  business_name: string;
  is_available?: boolean;
  is_orderable?: boolean;
  is_favorite?: boolean;
};

export type CartItem = {
  product_id: number;
  product_name: string;
  category?: string;
  business_id: number;
  business_name: string;
  quantity: number;
  notes: string | null;
  unit_price: number;
  line_total: number;
  is_available: boolean;
};
export type CartBusiness = {
  business_id: number;
  business_name: string;
  item_count: number;
  items_before_discount: number;
  product_discounts: number;
  business_subtotal: number;
  delivery_fee: number;
};
export type CartQuote = { subtotal: number; delivery_fees: number; business_count: number; voucher_discount: number; total: number };
export type Cart = {
  cart_id: number | null;
  address: string | null;
  zone: string | null;
  items: CartItem[];
  businesses: CartBusiness[];
  quote: CartQuote | null;
};

export type Address = { address_id: number; description: string; zone_id: number; zone_name: string; is_active: boolean };
export type SavedCard = { card_id: number; card_holder_name: string; last_four_digits: string; expiration_date: string; is_expired: boolean };
export type Voucher = { voucher_id: number; promo_code: string; is_percentage: boolean; amount: number; expiry_date: string };

export type OrderSummary = {
  order_id: number;
  order_date: string;
  zone_name: string;
  status: 'Placed' | 'In Progress' | 'Delivered' | 'Cancelled';
  number_of_suborders: number;
  discount_amount: number;
  total_amount: number;
  payment_method: string | null;
  refunded_amount: number;
  businesses: string[];
  items: { product_name: string; quantity: number; category: string }[];
};

export type SubOrder = {
  suborder_id: number;
  business_id: number;
  business_name: string;
  status: 'Placed' | 'Assigned' | 'Picked Up' | 'Delivered' | 'Cancelled';
  total_price: number;
  delivery_fee: number;
  delivery_id: number | null;
  rider_name: string | null;
  assigned_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  expected_delivery_time: number;
  has_feedback: boolean;
  rider_rating: number | null;
  eta: { eta_earliest: string; eta_latest: string; is_late: boolean; zone_avg_ride_time: number | null } | null;
  items: { product_id: number; product_name: string; category: string; quantity: number; notes: string | null; unit_price: number; line_total: number }[];
};

export type OrderDetail = OrderSummary & {
  suborders: SubOrder[];
  cancel: { refund_amount: number; refund_to: string; can_cancel: boolean } | null;
};

export type ReviewRow = { feedback_id: number; headline: string; description: string | null; rating: number; feedback_date: string; reviewer_name: string };
export type RatingBreakdown = {
  avg_rating: number | null;
  number_of_feedbacks: number;
  five_star: number;
  four_star: number;
  three_star: number;
  two_star: number;
  one_star: number;
};

export type BusinessPage = {
  business: {
    business_id: number;
    business_name: string;
    description: string | null;
    link_website: string | null;
    zone_name: string;
    opening_hour: string | null;
    closing_hour: string | null;
    is_open_now: boolean;
    expected_delivery_time: number;
    status: string;
    avg_rating: number | null;
    number_of_ratings: number;
    business_type: string | null;
    cuisine_type: string | null;
    food_category: string | null;
    pharmacy_type: string | null;
    delivery_fee: number | null;
    delivers_to_you: boolean;
    is_favorite: boolean;
  };
  phones: string[];
  products: ProductRow[];
  ratings: RatingBreakdown;
  reviews: ReviewRow[];
};

export type CustomerHome = {
  profile: CustomerProfile;
  categories: { category: string; product_count: number; business_count: number }[];
  nearby: BusinessCardRow[];
  recommended: ProductRow[];
  favoriteProducts: ProductRow[];
  favoriteBusinesses: BusinessCardRow[];
  activeOrders: OrderSummary[];
  recentOrders: OrderSummary[];
};
