// Shapes returned by the partner API (column names follow the SQL objects).
import type { RatingBreakdown, ReviewRow } from './customer';

export type MyBusiness = {
  business_id: number;
  business_name: string;
  description: string | null;
  link_website: string | null;
  business_type: 'Restaurant' | 'Pharmacy';
  cuisine_type: string | null;
  food_category: string | null;
  pharmacy_type: string | null;
  zone_id: number;
  zone_name: string;
  opening_hour: string | null;
  closing_hour: string | null;
  expected_delivery_time: number;
  status: 'Pending' | 'Active' | 'Suspended' | 'Rejected';
  suspension_reason: string | null;
  phones: string[];
};

export type MyProduct = {
  product_id: number;
  product_name: string;
  description: string | null;
  category: string;
  price: number;
  discount_amount: number;
  final_price: number;
  is_available: boolean;
};

export type SalesRow = { product_id: number; product_name: string; units_sold: number; revenue_per_product: number };

export type PartnerOverview = {
  partner_name: string;
  business: MyBusiness | null;
  products: MyProduct[];
  ratings: RatingBreakdown | null;
};

export type PartnerPerformance = {
  from: string;
  to: string;
  sales: SalesRow[];
  ratings: RatingBreakdown | null;
  reviews: ReviewRow[];
};
