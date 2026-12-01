// Insights (3.3.c - f). Every figure is a Milestone 2 report:
//  zones   -> ZoneOrderReport (per zone) + BusinessesPerZone + ZoneDeliveryPerformance
//  revenue -> Daily_Revenue_Report
//  riders  -> TopRiders + RiderPerformanceSummary
//  market  -> TopSellingProducts + BusinessRatingsSummary
// One filter row at the top scopes everything below it. The sample data is from
// September 2026, so the period starts there by default.
import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Award, Bike, Clock, Coins, Heart, Receipt, ShoppingBag, Star, ThumbsDown, Trophy, Truck } from 'lucide-react';
import { adminRangeSchema } from '@deligo/shared';
import { money } from '@/lib/api';
import { Input } from '@/components/ui/Field';
import { Alert, Badge, Card, Skeleton } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { DATA_START, today, useMarket, useRevenue, useRiders, useZoneReport } from '@/features/admin/api';
import { AXIS, ChartCard, ChartTip, DataTable, GRID, KpiTile, PageHeader, SERIES, Tabs, fmtDate, fmtMin } from '@/features/admin/ui';

type Tab = 'zones' | 'revenue' | 'riders' | 'market';
const TABS: { key: Tab; label: string }[] = [
  { key: 'zones', label: 'Zones' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'riders', label: 'Riders' },
  { key: 'market', label: 'Market' },
];

export default function AnalyticsPage() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'zones') as Tab;
  const [from, setFrom] = useState(DATA_START);
  const [to, setTo] = useState(today());
  const [day, setDay] = useState(DATA_START);

  const rangeCheck = adminRangeSchema.safeParse({ from, to });
  const rangeError = rangeCheck.success ? undefined : rangeCheck.error.issues[0]?.message;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Zones & insights" title="Insights" subtitle="How the platform is doing, from the reports in the database. Nothing here is estimated." />
      <Tabs label="Insight" value={tab} onChange={(k) => setParams({ tab: k }, { replace: true })} tabs={TABS} />

      {tab !== 'market' && (
        <Card className="mb-5 flex flex-wrap items-end gap-3 p-4">
          {tab === 'revenue' ? (
            <Input label="Day" type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value)} className="w-full sm:w-48" />
          ) : (
            <>
              <Input label="From" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="w-full sm:w-48" />
              <Input label="To" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} error={rangeError} className="w-full sm:w-48" />
              <div className="flex flex-wrap gap-2 pb-1">
                <Preset onClick={() => (setFrom('2026-09-01'), setTo('2026-09-30'))}>September 2026</Preset>
                <Preset onClick={() => (setFrom(DATA_START), setTo(today()))}>Since Sept 2026</Preset>
                <Preset
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() - 29);
                    setFrom(d.toLocaleDateString('en-CA'));
                    setTo(today());
                  }}
                >
                  Last 30 days
                </Preset>
              </div>
            </>
          )}
        </Card>
      )}

      {tab === 'zones' && <ZonesView from={from} to={to} valid={!rangeError} />}
      {tab === 'revenue' && <RevenueView day={day} />}
      {tab === 'riders' && <RidersView from={from} to={to} valid={!rangeError} />}
      {tab === 'market' && <MarketView />}
    </div>
  );
}

function Preset({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft hover:border-brand-300 hover:text-ink">
      {children}
    </button>
  );
}

function Loading() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-card" />
    </div>
  );
}

/** Keeps the previous result visible (dimmed) while a new range loads. */
const dim = (fetching: boolean) => (fetching ? 'space-y-5 opacity-60 transition-opacity' : 'space-y-5 transition-opacity');

/* ------------------------------------------------------------------ 3.3.c zones */

function ZonesView({ from, to, valid }: { from: string; to: string; valid: boolean }) {
  const q = useZoneReport(from, to, valid);
  if (!valid) return <Alert tone="warning" title="Choose a valid period">The start date must be before the end date.</Alert>;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (q.isPending) return <Loading />;
  const d = q.data;
  const totalOrders = d.zones.reduce((s, z) => s + z.number_of_orders, 0);
  const totalCommission = d.zones.reduce((s, z) => s + z.platform_commission, 0);
  const best = d.zones.find((z) => z.zone_name === d.strongest);

  return (
    <div className={dim(q.isFetching)}>
      <div className="grid gap-3 md:grid-cols-2">
        <Card className="flex items-start gap-4 border-mint-200 bg-mint-50/60 p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-teal-700">
            <Trophy className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Strongest zone</p>
            {best ? (
              <>
                <p className="font-display text-2xl font-bold text-ink">{best.zone_name}</p>
                <p className="text-sm text-ink-soft">
                  {best.number_of_orders} orders · {money(best.platform_commission)} commission · {best.business_count} active businesses
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">No zone has orders in this period.</p>
            )}
          </div>
        </Card>
        <Card className="flex items-start gap-4 border-amber-200 bg-warning-soft p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-warning">
            <AlertTriangle className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-warning">Needs attention</p>
            {d.needs_attention.length ? (
              <ul className="mt-1 space-y-1 text-sm">
                {d.needs_attention.map((z) => (
                  <li key={z.zone_name}>
                    <span className="font-semibold text-ink">{z.zone_name}</span> <span className="text-ink-soft">— {z.why}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">Every zone has orders and at least one active business.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Orders in period" value={totalOrders} icon={ShoppingBag} hint={`${fmtDate(from)} – ${fmtDate(to)}`} />
        <KpiTile label="Platform commission" value={money(totalCommission)} icon={Coins} tone="mint" hint="10% of non-cancelled parts" />
        <KpiTile label="Zones" value={d.zones.length} icon={Truck} tone="powder" />
        <KpiTile label="Active businesses" value={d.zones.reduce((s, z) => s + z.business_count, 0)} icon={Award} tone="sun" hint="Right now" />
      </div>

      {totalOrders === 0 ? (
        <Card>
          <EmptyState pose="sleepy" title="No orders in this period" message="Pick September 2026 to see the sample orders." />
        </Card>
      ) : (
        <ChartCard title="Orders by zone" subtitle={`Non-cancelled orders placed ${fmtDate(from)} – ${fmtDate(to)} (ZoneOrderReport)`}>
          <ResponsiveContainer width="100%" height={Math.max(160, d.zones.length * 44 + 40)}>
            <BarChart data={d.zones} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }} barCategoryGap={10}>
              <CartesianGrid horizontal={false} stroke={GRID} />
              <XAxis type="number" allowDecimals={false} {...AXIS} />
              <YAxis type="category" dataKey="zone_name" width={92} {...AXIS} />
              <Tooltip cursor={{ fill: 'rgb(124 58 237 / 0.06)' }} content={<ChartTip />} />
              <Bar dataKey="number_of_orders" name="Orders" fill={SERIES[0]} radius={[0, 4, 4, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <DataTable
        caption="Zone comparison"
        rows={d.zones}
        rowKey={(z) => z.zone_id}
        rowClassName={(z) => (z.zone_name === d.strongest ? 'bg-mint-50/50' : undefined)}
        columns={[
          {
            key: 'zone',
            header: 'Zone',
            primary: true,
            cell: (z) => (
              <span className="inline-flex items-center gap-2">
                {z.zone_name}
                {z.zone_name === d.strongest && <Badge tone="mint">Strongest</Badge>}
                {d.needs_attention.some((n) => n.zone_name === z.zone_name) && <Badge tone="warning">Needs attention</Badge>}
              </span>
            ),
          },
          { key: 'biz', header: 'Businesses', align: 'right', cell: (z) => z.business_count },
          { key: 'orders', header: 'Orders', align: 'right', cell: (z) => z.number_of_orders },
          { key: 'avg', header: 'Avg order', align: 'right', cell: (z) => (z.avg_order_total === null ? '—' : money(z.avg_order_total)) },
          { key: 'comm', header: 'Commission', align: 'right', cell: (z) => money(z.platform_commission) },
          { key: 'speed', header: 'Avg ride*', align: 'right', cell: (z) => fmtMin(z.avg_tracking_time) },
          { key: 'del', header: 'Deliveries*', align: 'right', cell: (z) => z.delivery_count },
        ]}
      />
      <p className="text-xs text-stone-500">
        <Clock className="mr-1 inline size-3.5" aria-hidden />
        * All time: delivery speed and deliveries come from ZoneDeliveryPerformance, which covers every delivered part (it has no date filter). Businesses = Active right now.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ 3.3.d revenue */

function RevenueView({ day }: { day: string }) {
  const q = useRevenue(day, !!day);
  if (!day) return <Alert tone="warning" title="Choose a day" />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (q.isPending) return <Loading />;
  const d = q.data;
  // One bar per zone, split by business type (stacked), from the report rows.
  const byZone = Object.values(
    d.rows.reduce<Record<string, { zone_name: string; Restaurant: number; Pharmacy: number }>>((acc, r) => {
      acc[r.zone_name] ??= { zone_name: r.zone_name, Restaurant: 0, Pharmacy: 0 };
      acc[r.zone_name][r.business_type] = r.gross_sales;
      return acc;
    }, {}),
  );

  return (
    <div className={dim(q.isFetching)}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Gross sales" value={money(d.totals.gross_sales)} icon={Receipt} hint={fmtDate(d.date)} />
        <KpiTile label="Platform earned" value={money(d.totals.platform_commission)} icon={Coins} tone="mint" hint="10% commission on sales" />
        <KpiTile label="Delivery fees" value={money(d.totals.delivery_fees)} icon={Truck} tone="powder" />
        <KpiTile label="Order parts" value={d.totals.number_of_suborders} icon={ShoppingBag} tone="sun" hint="Not cancelled" />
      </div>
      {d.rows.length === 0 ? (
        <Card>
          <EmptyState pose="sleepy" title={`No sales on ${fmtDate(d.date)}`} message="No order part was placed that day. The sample orders are from 1–21 September 2026." />
        </Card>
      ) : (
        <>
          <ChartCard
            title="Where the money came from"
            subtitle="Gross sales by zone and business type (Daily_Revenue_Report)"
            legend={[
              { label: 'Restaurant', color: SERIES[0] },
              { label: 'Pharmacy', color: SERIES[1] },
            ]}
          >
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byZone} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="zone_name" {...AXIS} />
                <YAxis width={56} {...AXIS} tickFormatter={(v: number) => `${v}`} />
                <Tooltip cursor={{ fill: 'rgb(124 58 237 / 0.06)' }} content={<ChartTip format={(v) => money(v)} />} />
                <Bar dataKey="Restaurant" stackId="s" fill={SERIES[0]} stroke="#fff" strokeWidth={2} maxBarSize={56} />
                <Bar dataKey="Pharmacy" stackId="s" fill={SERIES[1]} stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <DataTable
            caption="Daily revenue"
            rows={d.rows}
            rowKey={(r) => `${r.zone_name}-${r.business_type}`}
            columns={[
              { key: 'zone', header: 'Zone', primary: true, cell: (r) => r.zone_name },
              { key: 'type', header: 'Type', cell: (r) => r.business_type },
              { key: 'n', header: 'Parts', align: 'right', cell: (r) => r.number_of_suborders },
              { key: 'gross', header: 'Gross sales', align: 'right', cell: (r) => money(r.gross_sales) },
              { key: 'fees', header: 'Delivery fees', align: 'right', cell: (r) => money(r.delivery_fees) },
              { key: 'comm', header: 'Commission', align: 'right', cell: (r) => <span className="font-semibold text-ink">{money(r.platform_commission)}</span> },
            ]}
          />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ 3.3.e riders */

function RidersView({ from, to, valid }: { from: string; to: string; valid: boolean }) {
  const q = useRiders(from, to, valid);
  if (!valid) return <Alert tone="warning" title="Choose a valid period">The start date must be before the end date.</Alert>;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (q.isPending) return <Loading />;
  const d = q.data;
  // "Falling behind" is read straight from RiderPerformanceSummary: no completed
  // delivery yet, or an average rating under 4 stars.
  const behind = (r: (typeof d.all)[number]) => r.completed_deliveries === 0 || (r.avg_rating !== null && r.avg_rating < 4);

  return (
    <div className={dim(q.isFetching)}>
      {d.top.length === 0 ? (
        <Card>
          <EmptyState pose="sleepy" title="No deliveries completed in this period" message="Pick September 2026 to see the sample deliveries." />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <ChartCard title="Top riders" subtitle={`Completed deliveries ${fmtDate(from)} – ${fmtDate(to)} (TopRiders)`}>
            <ResponsiveContainer width="100%" height={d.top.length * 44 + 40}>
              <BarChart data={d.top} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }} barCategoryGap={10}>
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis type="number" allowDecimals={false} {...AXIS} />
                <YAxis type="category" dataKey="rider_name" width={110} {...AXIS} />
                <Tooltip cursor={{ fill: 'rgb(13 148 136 / 0.06)' }} content={<ChartTip />} />
                <Bar dataKey="completed_delivery_count" name="Deliveries" fill={SERIES[1]} radius={[0, 4, 4, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Ranking</h2>
            <ol className="mt-3 space-y-2">
              {d.top.map((r) => (
                <li key={r.rider_id} className="flex items-center gap-3 rounded-xl bg-stone-50 px-3 py-2">
                  <span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${r.rider_rank === 1 ? 'bg-sun-300 text-ink' : 'bg-white text-ink-soft'}`}>{r.rider_rank}</span>
                  <span className="flex-1 font-semibold text-ink">{r.rider_name}</span>
                  <span className="text-sm tabular text-ink-soft">{r.completed_delivery_count} delivered</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      )}

      <div>
        <h2 className="mb-1 font-display text-lg font-semibold text-ink">All riders</h2>
        <p className="mb-3 text-sm text-stone-500">All-time totals from RiderPerformanceSummary, weakest first. Flagged: no completed delivery or an average rating under 4.</p>
        {d.all.length === 0 ? (
          <EmptyState title="No riders yet" />
        ) : (
          <DataTable
            caption="Rider performance"
            rows={d.all}
            rowKey={(r) => r.rider_id}
            columns={[
              {
                key: 'name',
                header: 'Rider',
                primary: true,
                cell: (r) => (
                  <span className="inline-flex items-center gap-2">
                    <Bike className="size-4 text-teal-600" aria-hidden />
                    {r.rider_name}
                    {behind(r) && <Badge tone="warning">Falling behind</Badge>}
                  </span>
                ),
              },
              { key: 'zone', header: 'Zone', cell: (r) => r.zone_name },
              { key: 'done', header: 'Completed', align: 'right', cell: (r) => r.completed_deliveries },
              {
                key: 'rating',
                header: 'Avg rating',
                align: 'right',
                cell: (r) =>
                  r.avg_rating === null ? (
                    'Not rated'
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Star className="size-3.5 fill-star text-star" aria-hidden />
                      {r.avg_rating.toFixed(2)}
                    </span>
                  ),
              },
            ]}
          />
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 3.3.f market */

function MarketView() {
  const q = useMarket();
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (q.isPending) return <Loading />;
  const { products, ratings } = q.data;
  const rated = ratings.filter((r) => r.ratings_count > 0);
  const loved = rated.filter((r) => (r.avg_rating ?? 0) >= 4).slice(0, 5);
  const avoided = [...rated].sort((a, b) => (a.avg_rating ?? 0) - (b.avg_rating ?? 0)).filter((r) => (r.avg_rating ?? 5) < 4);
  const unrated = ratings.filter((r) => r.ratings_count === 0);

  return (
    <div className="space-y-5">
      <p className="text-sm text-stone-500">All-time figures: TopSellingProducts and BusinessRatingsSummary have no date filter.</p>
      {products.length === 0 ? (
        <Card>
          <EmptyState title="Nothing sold yet" />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <ChartCard title="What sells most" subtitle="Units sold in non-cancelled order parts (top 10)">
            <ResponsiveContainer width="100%" height={products.length * 36 + 40}>
              <BarChart data={products} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }} barCategoryGap={8}>
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis type="number" allowDecimals={false} {...AXIS} />
                <YAxis type="category" dataKey="product_name" width={130} {...AXIS} />
                <Tooltip cursor={{ fill: 'rgb(124 58 237 / 0.06)' }} content={<ChartTip />} />
                <Bar dataKey="units_sold" name="Units sold" fill={SERIES[0]} radius={[0, 4, 4, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <DataTable
            caption="Top selling products"
            rows={products}
            rowKey={(p) => p.product_id}
            columns={[
              {
                key: 'p',
                header: 'Product',
                primary: true,
                cell: (p) => (
                  <span>
                    {p.product_name}
                    <span className="block text-xs font-normal text-stone-500">{p.business_name}</span>
                  </span>
                ),
              },
              { key: 'u', header: 'Units', align: 'right', cell: (p) => p.units_sold },
              { key: 'r', header: 'Revenue', align: 'right', cell: (p) => money(p.total_revenue) },
            ]}
          />
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <RatingList title="Customers love" icon={<Heart className="size-5 text-coral-500" aria-hidden />} rows={loved} empty="No business averages 4 stars or more yet." />
        <RatingList title="Customers avoid" icon={<ThumbsDown className="size-5 text-warning" aria-hidden />} rows={avoided} empty="No business averages under 4 stars." />
      </div>
      {unrated.length > 0 && (
        <p className="text-sm text-stone-500">
          Not rated yet: <span className="font-medium text-ink-soft">{unrated.map((r) => r.business_name).join(', ')}</span>
        </p>
      )}
    </div>
  );
}

function RatingList({ title, icon, rows, empty }: { title: string; icon: ReactNode; rows: { business_id: number; business_name: string; avg_rating: number | null; ratings_count: number }[]; empty: string }) {
  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
        {icon} {title}
      </h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-stone-500">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-stone-100">
          {rows.map((r) => (
            <li key={r.business_id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="font-semibold text-ink">{r.business_name}</span>
              <span className="flex items-center gap-1.5 text-sm text-ink-soft">
                <Star className="size-4 fill-star text-star" aria-hidden />
                <span className="font-semibold text-ink tabular">{r.avg_rating?.toFixed(2)}</span>
                <span className="text-xs">({r.ratings_count})</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
