# DeliGo 🚚📦

**Local Business Delivery and Fulfillment Management System** · Databases I, Winter 2026, Milestone 3 · **Team 128**

Team leader: Judy Ghanem · Members: Abdullah Kotb, Khaled Montasser, Youssef Mohamed, Ziad ElAskary

DeliGo is a web application on top of the Milestone 2 SQL Server database. Customers order from local
businesses in their zone and track every part of the order; partners run their business and products;
riders deliver; admins govern the platform and read its insights. **Every action calls the matching
Milestone 2 procedure, function or view.** The website does not re-implement any business rule.

---

## ▶ Quick start (Windows)

1. Make sure **SQL Server** (Express is fine), **ODBC Driver 18 for SQL Server** and **Node.js LTS** are installed (links in section 1).
2. Unzip the project and **double-click `START-DELIGO.bat`**.

The first run checks those tools (and tells you exactly what is missing), installs the packages, creates
`server\.env`, and creates the database from the Milestone 2 script, the seed data and `Team_128.sql`.
Then the website opens at **http://localhost:5173**. Keep the black window open while you use it.
Later runs just start it. `RESET-DATABASE.bat` rebuilds the database from the seed (asks first).

The sections below are the same steps done by hand.

## 1. What you need

| Tool | Notes |
|---|---|
| Windows + **SQL Server** (Express is fine) | The API connects with **Windows authentication** to `.\SQLEXPRESS` (change it in `server/.env`). |
| **ODBC Driver 18 for SQL Server** | Installed with recent SQL Server / SSMS. With Driver 17, change `Driver={ODBC Driver 18 …}` in `server/.env`. |
| **Node.js 22 or 24 LTS** | https://nodejs.org |

## 2. Database (once)

Run, in this order, against your SQL Server (SSMS or `sqlcmd`):

1. The given Milestone 2 database script, then `seed_data.sql` (as given on CMS).
   *Or* use our copies, which run in the correct order: `sql/setup/01_database_objects.sql` then
   `sql/setup/02_seed_data.sql`.
2. **`Team_128.sql`** (our helpers; also at `sql/Team_128.sql`). Read-only views and functions only.

The given script creates `LocalDeliveryMarketplace_Team_00`. If your database has another name, change the
`USE` line at the top of `Team_128.sql` and `Database=` in `server/.env`.

Shortcut (Windows, rebuilds everything from scratch with Windows auth):

```powershell
npm run db:reset
```

## 3. Run the website

```powershell
npm install
copy server\.env.example server\.env
npm run dev
```

Then open **http://localhost:5173** (the API runs on port 4000).
In `server/.env`, set `SESSION_SECRET` to any long random string.

## 4. Demo accounts (seed data)

| Role | Username | Password |
|---|---|---|
| Super Admin | `mona.hassan` | `Pass@001` |
| Zone Admin (Maadi) | `karim.adel` | `Pass@002` |
| Zone Admin (Zamalek) | `hana.samir` | `Pass@003` |
| Customer | `ahmed.salem` | `Pass@017` |
| Partner (Active business) | `tarek.fouad` | `Pass@004` |
| Partner (Pending / Suspended / Rejected) | `dina.fathy` / `rania.ezz` / `nabil.fares` | `Pass@008` / `Pass@009` / `Pass@024` |
| Partner (no business yet) | `mai.lotfy` | `Pass@011` |
| Rider (Maadi) | `ali.ibrahim` | `Pass@012` |

The seed orders are from **September 2026**, so "today" figures on the admin dashboard are 0 until new orders are placed.

---

## 5. Features → SQL objects

### General (3.1)
- Every result is shown from the procedure's **return code** through one map (`server/src/errors/returnCodes.ts`, keyed by *procedure + code*). Raw SQL errors never reach the user.
- One start page with Login / Register per role (admins log in only); role home pages; Log out on every page.
- The signed-in user is kept in a signed **httpOnly session cookie**; the user id always comes from the session.
- Lists show names, not ids. Forms validate before calling the database (11-digit phone, 16-digit card, dates, hidden passwords).
- Irreversible actions (cancel order, delete address, suspend, blacklist) ask for confirmation and say what happens.

### Customer (3.5, 3.6)
| Feature | SQL |
|---|---|
| Register / log in, home | `Customer_Register`, `CustomerLoginValidation`, `h_GetUserId`, `h_CustomerProfile` |
| Addresses | `Add_Customer_Address`, `Update_Delete_Customer_Address`, `Change_Active_Address`, `h_MyAddresses` |
| Cards (last 4 digits only) | `Add_Card`, `h_MyCards` |
| Cart | `Create_Cart`, `Add_To_Cart`, `Remove_From_Cart`, `h_MyActiveCart`, `h_CartItems` |
| Checkout + "what will I pay and why" | `Calculate_Voucher_Discount`, `Checkout_Cart`, `h_MyVouchers`, `h_MyCards` |
| Search / browse / business page | `Search_Platform`, `Nearby_Businesses_By_Category`, `BusinessRatingsSummary`, `h_BusinessDetails`, `h_BusinessProducts` |
| Favorites / recommendations | `Toggle_Favorite`, `My_Favorites`, `Recommended_Products` |
| Orders, tracking, ETA | `My_Order_History`, `h_OrderSubOrders`, `ZoneDeliveryPerformance` |
| Cancel (shows refund) / reorder | `Cancel_Order`, `Reorder` |
| Feedback / rate rider | `Submit_Feedback`, `Rate_Rider` |

### Partner (3.4 a–d)
`Partner_Register`, `PartnerLoginValidation`, `Register_Business`, `Update_Business_Info`, `h_MyBusiness`,
`h_BusinessPhones`, `Upsert_Product`, `Toggle_Product_Status`, `Set_Product_Promotion`, `h_MyProducts`,
`BusinessSalesReport`, `BusinessFeedbackOverview`.

### Rider (3.4 e–g)
`Rider_Register`, `RiderLoginValidation`, `Set_Rider_Availability`, `My_Active_Deliveries`, `Mark_Picked_Up`,
`Mark_Delivered`, `My_Earnings`, `My_Rating_Summary`, `My_Delivery_History`, `h_RiderProfile`.

### Admin (3.2, 3.3) — Super-Admin-only actions are hidden for Zone Admins and refused by the API
`AdminLoginValidation`, `h_AdminProfile`, `PendingBusinessApprovals`, `Approve_Business`, `Reject_Business`,
`allBusinessProfiles`, `Suspend_Business`, `Reinstate_Business`, `Create_Admin`, `Assign_Admin_Zone`,
`h_AdminList`, `Issue_Voucher`, `ActiveVouchers`, `Blacklist_Customer`, `Lift_Customer_Blacklist`,
`h_CustomerList`, `h_BlacklistedCustomers`, `h_SuspendedBusinesses`, `Platform_Health_Snapshot`,
`Reconcile_Order_Totals`, `h_ZoneList`, `Create_Zone`, `Update_Zone_Fee`, `BusinessesPerZone`,
`ZoneDeliveryPerformance`, `ZoneOrderReport`, `Daily_Revenue_Report`, `TopRiders`,
`RiderPerformanceSummary`, `TopSellingProducts`, `BusinessRatingsSummary`.

## 6. Our helpers (`Team_128.sql`)

All are **read-only** views / functions, added only where no Milestone 2 object returns the data a page needs:

| Helper | Why |
|---|---|
| `h_BusinessCards` | Search / category results return only id + name; cards need type, rating, open-now, time. |
| `h_ProductCategories` | Category browsing needs the list of categories. |
| `h_MyFavoriteBusinesses` | `My_Favorites` returns products only. |
| `h_CartBreakdown`, `h_CartQuote` | Show the total per business, delivery fees and voucher **before** checkout (discount from `Calculate_Voucher_Discount`). |
| `h_CancelPreview` | Show the refund amount before `Cancel_Order`. |
| `h_OrderItems` | The products of an order. |
| `h_SubOrderETA` | The estimated arrival (business expected time + the zone's real delivery times). |
| `h_BusinessReviews` | Individual feedback rows for the business page. |
| `h_PartnerProfile` | Partner name for the header (other roles already have a profile helper). |
| `h_ProductIndex` | Business id and price for products returned by `Recommended_Products` / `My_Favorites`. |

## 7. Architecture

```
React (Vite, TypeScript, Tailwind)  →  Express API (TypeScript)  →  mssql / ODBC  →  SQL Server
 client/                                server/                        Windows authentication
```

- `server/src/db/exec.ts` is the only code that talks to SQL Server. Every value is a typed parameter (no SQL
  built from user input). Each procedure call runs in its own transaction: committed on return code 0,
  rolled back otherwise.
- `server/src/auth/` — session, role guards, and **ownership checks** for procedures that take only an object
  id (e.g. `Cancel_Order`, `Mark_Picked_Up`, `Toggle_Product_Status`).
- `shared/` — Zod validation schemas used by both the forms and the API.

## 8. Tests

```powershell
npm test
```

110 API tests run against a separate test database (`…_Team_00_Test`, rebuilt from the seed before each test
file), covering login for every role, every requirement, return codes (-1 to -9), ownership and role checks,
and SQL-injection attempts.

## 9. Known limitations

- Passwords are stored as plain text by the given schema (the login functions compare plain text), so they
  are not hashed.
- The database has no image columns, so product and business pictures are **illustrative stock photos chosen by
  category** (`client/public/images`, from [Unsplash](https://unsplash.com), Unsplash License). They are not
  stored in the database and do not show the actual product.
