/* =====================================================================================
   Team 128 helper objects - Databases I, Winter 2026, Milestone 3 (DeliGo)
   Team leader: Judy Ghanem
   Members:     Abdullah Kotb, Khaled Montasser, Youssef Mohamed, Ziad ElAskary

   Run AFTER the given database script and seed_data.sql.
   Every object here is READ-ONLY (views / inline table functions). None of them
   writes data or changes a Milestone 2 object. They exist only where a page needs
   data that no Milestone 2 object returns. All writes still go through the
   Milestone 2 procedures.
   ===================================================================================== */
USE LocalDeliveryMarketplace_Team_00;
GO

/* -------------------------------------------------------------------------------------
   h_BusinessCards
   Why: Search_Platform and Nearby_Businesses_By_Category return only id + name.
        Business cards (search results, home, category pages) also need type, rating,
        open-now and expected delivery time. Reuses h_IsBusinessOpen,
        allBusinessProfiles and BusinessRatingsSummary instead of recomputing them.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER VIEW h_BusinessCards
AS
SELECT b.business_id,
       b.name AS business_name,
       b.description,
       abp.business_type,
       r.cuisine_type,
       r.food_category,
       ph.pharmacy_type,
       b.zone_id,
       z.zone_name,
       z.delivery_fee,
       b.opening_hour,
       b.closing_hour,
       dbo.h_IsBusinessOpen(b.opening_hour, b.closing_hour, CAST(GETDATE() AS TIME)) AS is_open_now,
       b.expected_delivery_time,
       brs.avg_rating,
       brs.ratings_count,
       (SELECT COUNT(*) FROM Product p
        WHERE p.business_id = b.business_id AND p.is_available = 1) AS available_products
FROM Business b
JOIN Zone z ON z.zone_id = b.zone_id
JOIN allBusinessProfiles abp ON abp.business_id = b.business_id
JOIN BusinessRatingsSummary brs ON brs.business_id = b.business_id
LEFT JOIN Restaurant r ON r.business_id = b.business_id
LEFT JOIN Pharmacy ph ON ph.business_id = b.business_id
WHERE b.status = 'Active';
GO

/* -------------------------------------------------------------------------------------
   h_ProductCategories
   Why: Nearby_Businesses_By_Category needs a category name, but no object lists the
        categories a customer can browse.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER VIEW h_ProductCategories
AS
SELECT p.category,
       COUNT(*) AS product_count,
       COUNT(DISTINCT p.business_id) AS business_count
FROM Product p
JOIN Business b ON b.business_id = p.business_id
WHERE p.is_available = 1 AND b.status = 'Active'
GROUP BY p.category;
GO

/* -------------------------------------------------------------------------------------
   h_MyFavoriteBusinesses
   Why: My_Favorites (4.6.p) returns favorite PRODUCTS only; requirement 3.6.b also
        lets the customer favorite businesses, so the page needs to list them.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_MyFavoriteBusinesses (@customer_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT b.business_id,
           b.name AS business_name,
           abp.business_type,
           z.zone_name,
           b.status,
           dbo.h_IsBusinessOpen(b.opening_hour, b.closing_hour, CAST(GETDATE() AS TIME)) AS is_open_now,
           b.expected_delivery_time,
           brs.avg_rating,
           brs.ratings_count
    FROM Favorite_Business fb
    JOIN Business b ON b.business_id = fb.business_id
    JOIN Zone z ON z.zone_id = b.zone_id
    JOIN allBusinessProfiles abp ON abp.business_id = b.business_id
    JOIN BusinessRatingsSummary brs ON brs.business_id = b.business_id
    WHERE fb.customer_id = @customer_id
);
GO

/* -------------------------------------------------------------------------------------
   h_CartBreakdown
   Why: Requirement 3.5.e - "what exactly will I pay, and why?" - must show the total
        built from each business and the delivery fees BEFORE checkout. No object
        returns this. It applies the same pricing Checkout_Cart (4.6.i) uses
        (price - discount per item, the active address zone fee once per business),
        read-only. After checkout the site shows the values Checkout_Cart stored.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_CartBreakdown (@cart_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT b.business_id,
           b.name AS business_name,
           SUM(ci.quantity) AS item_count,
           SUM(ci.quantity * p.price) AS items_before_discount,
           SUM(ci.quantity * p.discount_amount) AS product_discounts,
           SUM(ci.quantity * (p.price - p.discount_amount)) AS business_subtotal,
           z.delivery_fee
    FROM CartItem ci
    JOIN Product p ON p.product_id = ci.product_id
    JOIN Business b ON b.business_id = p.business_id
    JOIN Cart c ON c.cart_id = ci.cart_id
    JOIN Address a ON a.address_id = c.address_id
    JOIN Zone z ON z.zone_id = a.zone_id
    WHERE ci.cart_id = @cart_id
    GROUP BY b.business_id, b.name, z.delivery_fee
);
GO

/* -------------------------------------------------------------------------------------
   h_CartQuote
   Why: The checkout review needs the grand total with the chosen voucher. The
        discount comes from Calculate_Voucher_Discount (4.6.h) itself, so the website
        never does pricing arithmetic.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_CartQuote (@cart_id INT, @voucher_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT t.subtotal,
           t.delivery_fees,
           t.business_count,
           dbo.Calculate_Voucher_Discount(@voucher_id, t.subtotal) AS voucher_discount,
           t.subtotal + t.delivery_fees - dbo.Calculate_Voucher_Discount(@voucher_id, t.subtotal) AS total
    FROM (SELECT ISNULL(SUM(business_subtotal), 0) AS subtotal,
                 ISNULL(SUM(delivery_fee), 0) AS delivery_fees,
                 COUNT(*) AS business_count
          FROM dbo.h_CartBreakdown(@cart_id)) t
);
GO

/* -------------------------------------------------------------------------------------
   h_CancelPreview
   Why: Requirement 3.6.d - show the amount that will be refunded BEFORE cancelling.
        Mirrors h_CancelOrder / h_RefundOrder: the remaining paid amount is refunded,
        to the wallet unless the order was paid in cash. Cancel_Order stays the
        authority; can_cancel only decides whether the button is offered.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_CancelPreview (@order_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT o.order_id,
           o.status,
           p.method AS payment_method,
           p.amount - p.refunded_amount AS refund_amount,
           CASE WHEN p.method = 'Cash' THEN 'Nothing charged' ELSE 'Wallet' END AS refund_to,
           CASE WHEN o.status <> 'Cancelled'
                 AND NOT EXISTS (SELECT 1 FROM SubOrder s
                                 WHERE s.order_id = o.order_id AND s.status IN ('Picked Up', 'Delivered'))
                THEN 1 ELSE 0 END AS can_cancel
    FROM Orders o
    JOIN Payment p ON p.order_id = o.order_id
    WHERE o.order_id = @order_id
);
GO

/* -------------------------------------------------------------------------------------
   h_OrderItems
   Why: My_Order_History and h_OrderSubOrders do not list the products of an order;
        the order page and "Recently ordered" need them. unit_price is the price
        Checkout_Cart froze on the cart item.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_OrderItems (@order_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT ci.product_id,
           p.name AS product_name,
           p.category,
           b.business_id,
           b.name AS business_name,
           ci.quantity,
           ci.notes,
           ci.unit_price,
           ci.quantity * ci.unit_price AS line_total
    FROM Orders o
    JOIN CartItem ci ON ci.cart_id = o.cart_id
    JOIN Product p ON p.product_id = ci.product_id
    JOIN Business b ON b.business_id = p.business_id
    WHERE o.order_id = @order_id
);
GO

/* -------------------------------------------------------------------------------------
   h_SubOrderETA
   Why: Requirement 3.6.c asks us to predict the arrival of parts on the way from data
        the database already has. The formula lives here, not in the website:
          Assigned : earliest/latest of
                       assigned_at + business expected_delivery_time
                       now + zone average ride time (pickup still to come)
          Picked Up: earliest/latest of
                       picked_up_at + zone average ride time
                       assigned_at + business expected_delivery_time
        Zone average ride time = ZoneDeliveryPerformance.avg_tracking_time (4.2.h);
        it falls back to expected_delivery_time when the zone has no history.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_SubOrderETA (@order_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT x.suborder_id,
           x.status,
           x.business_name,
           x.expected_delivery_time,
           x.zone_avg_ride_time,
           CASE WHEN x.e1 < x.e2 THEN x.e1 ELSE x.e2 END AS eta_earliest,
           CASE WHEN x.e1 < x.e2 THEN x.e2 ELSE x.e1 END AS eta_latest,
           CASE WHEN (CASE WHEN x.e1 < x.e2 THEN x.e2 ELSE x.e1 END) < GETDATE() THEN 1 ELSE 0 END AS is_late
    FROM (SELECT s.suborder_id,
                 s.status,
                 b.name AS business_name,
                 b.expected_delivery_time,
                 zdp.avg_tracking_time AS zone_avg_ride_time,
                 CASE WHEN s.status = 'Picked Up'
                      THEN DATEADD(MINUTE, CAST(ISNULL(zdp.avg_tracking_time, b.expected_delivery_time) AS INT), d.picked_up_at)
                      ELSE DATEADD(MINUTE, b.expected_delivery_time, d.assigned_at) END AS e1,
                 CASE WHEN s.status = 'Picked Up'
                      THEN DATEADD(MINUTE, b.expected_delivery_time, d.assigned_at)
                      ELSE DATEADD(MINUTE, CAST(ISNULL(zdp.avg_tracking_time, b.expected_delivery_time) AS INT), GETDATE()) END AS e2
          FROM SubOrder s
          JOIN Orders o ON o.order_id = s.order_id
          JOIN Business b ON b.business_id = s.business_id
          JOIN Delivery d ON d.suborder_id = s.suborder_id
          LEFT JOIN ZoneDeliveryPerformance zdp ON zdp.zone_id = o.zone_id
          WHERE s.order_id = @order_id AND s.status IN ('Assigned', 'Picked Up')) x
);
GO

/* -------------------------------------------------------------------------------------
   h_BusinessReviews
   Why: BusinessFeedbackOverview (4.5.g) and BusinessRatingsSummary (4.2.c) only return
        aggregates. The business page and the partner's feedback page show the
        individual Feedback rows. Only the reviewer's first name + last initial is
        exposed.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_BusinessReviews (@business_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT f.feedback_id,
           f.headline,
           f.description,
           f.rating,
           f.feedback_date,
           u.first_name + ' ' + LEFT(u.last_name, 1) + '.' AS reviewer_name
    FROM Feedback f
    JOIN SubOrder s ON s.suborder_id = f.suborder_id
    JOIN Orders o ON o.order_id = s.order_id
    JOIN Cart c ON c.cart_id = o.cart_id
    JOIN Users u ON u.user_id = c.customer_id
    WHERE s.business_id = @business_id
);
GO

/* -------------------------------------------------------------------------------------
   h_PartnerProfile
   Why: Every other role has a profile helper (h_CustomerProfile, h_RiderProfile,
        h_AdminProfile) for the header and home page; partners have none, and
        h_MyBusiness has no partner name. Keeps the website from reading tables
        directly.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_PartnerProfile (@partner_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT pa.partner_id,
           u.first_name + ' ' + u.last_name AS partner_name,
           u.first_name,
           u.username,
           u.email,
           u.account_status,
           CASE WHEN EXISTS (SELECT 1 FROM Business b WHERE b.partner_id = pa.partner_id)
                THEN 1 ELSE 0 END AS has_business
    FROM Partner pa
    JOIN Users u ON u.user_id = pa.partner_id
    WHERE pa.partner_id = @partner_id
);
GO

/* -------------------------------------------------------------------------------------
   h_ProductIndex
   Why: Recommended_Products (4.6.q) and My_Favorites (4.6.p) return product and
        business NAMES only. Product cards need the business id (to link to the
        business page) and the price/discount (to show what the item costs).
        Joined on product_id; final_price is the same price - discount used by
        h_BusinessProducts.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER VIEW h_ProductIndex
AS
SELECT p.product_id,
       p.name AS product_name,
       p.description,
       p.category,
       p.price,
       p.discount_amount,
       p.price - p.discount_amount AS final_price,
       p.is_available,
       b.business_id,
       b.name AS business_name,
       b.status AS business_status,
       b.zone_id
FROM Product p
JOIN Business b ON b.business_id = p.business_id;
GO

/* -------------------------------------------------------------------------------------
   h_RiderDeliveryDetails
   Why: My_Active_Deliveries (4.7.b) gives business, customer, address, zone, status and
        assigned_at, but a rider on the road also needs: when the parcel was picked up
        (to show the journey), a phone number for the business and for the customer,
        and whether the customer pays cash. No Milestone 2 object returns these.
        Built ON My_Active_Deliveries, so it lists exactly the same deliveries
        (Assigned / Picked Up, this rider only) and adds only display columns.
   ------------------------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION h_RiderDeliveryDetails (@rider_id INT)
RETURNS TABLE
AS
RETURN
(
    SELECT m.delivery_id,
           s.business_id,
           d.picked_up_at,
           (SELECT TOP 1 bp.phone FROM Business_Phone bp WHERE bp.business_id = s.business_id ORDER BY bp.phone) AS business_phone,
           (SELECT TOP 1 up.phone FROM User_Phone up WHERE up.user_id = c.customer_id ORDER BY up.phone) AS customer_phone,
           (SELECT TOP 1 pay.method FROM Payment pay WHERE pay.order_id = m.order_id ORDER BY pay.payment_id) AS payment_method
    FROM dbo.My_Active_Deliveries(@rider_id) m
    JOIN Delivery d ON d.delivery_id = m.delivery_id
    JOIN SubOrder s ON s.suborder_id = m.suborder_id
    JOIN Orders o ON o.order_id = m.order_id
    JOIN Cart c ON c.cart_id = o.cart_id
);
GO

PRINT 'Team 128 helpers created.';
GO
