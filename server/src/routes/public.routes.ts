// Public landing-page showcase. Read-only, no personal data:
//   categories  <- h_ProductCategories (helper over available products of Active businesses)
//   businesses  <- h_BusinessCards (Active businesses with type, rating, open-now, time, zone fee)
import { Router } from 'express';
import { query } from '../db/exec';

export const publicRouter = Router();

export type ShowcaseCategory = { category: string; product_count: number; business_count: number };
export type ShowcaseBusiness = {
  business_id: number;
  business_name: string;
  business_type: 'Restaurant' | 'Pharmacy';
  cuisine_type: string | null;
  food_category: string | null;
  pharmacy_type: string | null;
  zone_name: string;
  delivery_fee: number;
  is_open_now: boolean;
  expected_delivery_time: number;
  avg_rating: number | null;
  ratings_count: number;
};

publicRouter.get('/showcase', async (_req, res) => {
  const [categories, businesses] = await Promise.all([
    query<ShowcaseCategory>('SELECT category, product_count, business_count FROM dbo.h_ProductCategories ORDER BY business_count DESC, product_count DESC, category'),
    query<ShowcaseBusiness>(
      `SELECT TOP 8 business_id, business_name, business_type, cuisine_type, food_category, pharmacy_type,
              zone_name, delivery_fee, is_open_now, expected_delivery_time, avg_rating, ratings_count
       FROM dbo.h_BusinessCards
       ORDER BY CASE WHEN avg_rating IS NULL THEN 1 ELSE 0 END, avg_rating DESC, ratings_count DESC, business_name`,
    ),
  ]);
  res.set('Cache-Control', 'public, max-age=60');
  res.json({
    ok: true,
    data: {
      categories,
      businesses: businesses.map((b) => ({
        ...b,
        delivery_fee: Number(b.delivery_fee),
        avg_rating: b.avg_rating === null ? null : Number(b.avg_rating),
      })),
    },
  });
});
