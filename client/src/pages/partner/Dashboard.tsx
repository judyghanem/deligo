import { Link } from 'react-router-dom';
import { BarChart3, Clock, Package, Star, TrendingUp, Wallet } from 'lucide-react';
import { Mascot } from '@/brand/Mascot';
import { NightBackdrop } from '@/brand/DeliveryNetwork';
import { money } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Surface';
import { ErrorState } from '@/components/ui/States';
import { defaultPeriod, niceDate, useOverview, usePerformance } from '@/features/partner/api';
import { BusinessStatus, Kpi, RatingBars, RevenueBars, STATUS_UI } from '@/features/partner/ui';
import { Stars, dateTime } from '@/features/customer/ui';

export default function PartnerDashboard() {
  const { data, isPending, isError, error, refetch } = useOverview();
  const period = defaultPeriod();
  const perf = usePerformance(period.from, period.to, !!data?.business);

  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 rounded-panel" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>
      </div>
    );

  const b = data.business;
  if (!b)
    return (
      <section className="relative overflow-hidden rounded-panel bg-[#120B33] p-8 text-white sm:p-12">
        <NightBackdrop className="absolute inset-0" density={0.7} />
        <div className="relative flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <Mascot pose="excited" size={150} />
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.03em] sm:text-4xl">Welcome, {data.partner_name.split(' ')[0]}! Let’s open your shop.</h1>
            <p className="mt-2 max-w-lg text-white/70">Register your business. An admin of your zone reviews it, and then customers nearby can start ordering.</p>
            <Link to="/partner/business">
              <Button variant="glow" size="lg" className="mt-6">
                Register my business
              </Button>
            </Link>
          </div>
        </div>
      </section>
    );

  const sales = perf.data?.sales ?? [];
  const revenue = sales.reduce((s, x) => s + x.revenue_per_product, 0);
  const units = sales.reduce((s, x) => s + x.units_sold, 0);
  const available = data.products.filter((p) => p.is_available).length;
  const st = STATUS_UI[b.status];

  return (
    <div>
      <section className="relative overflow-hidden rounded-panel bg-[#120B33] p-6 text-white sm:p-8">
        <NightBackdrop className="absolute inset-0" density={0.6} />
        <div className="relative flex items-center gap-6">
          <div className="min-w-0 flex-1">
            <BusinessStatus status={b.status} />
            <h1 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] sm:text-[2.4rem]">{b.business_name}</h1>
            <p className="mt-1 text-white/70">
              {b.business_type} · {b.zone_name} · <Clock className="inline size-4 -translate-y-px" /> {b.expected_delivery_time} min
            </p>
            <p className="mt-3 max-w-xl text-sm text-white/80">{st.text}</p>
            {b.status === 'Suspended' && b.suspension_reason && (
              <p className="mt-2 inline-flex rounded-lg border border-coral-300/40 bg-coral-500/20 px-3 py-1.5 text-sm font-semibold">Reason: {b.suspension_reason}</p>
            )}
            {b.status === 'Rejected' && (
              <Link to="/partner/business">
                <Button variant="glow" size="sm" className="mt-4">
                  Register again
                </Button>
              </Link>
            )}
          </div>
          <div className="hidden shrink-0 md:block">
            <Mascot pose={b.status === 'Active' ? 'confident' : b.status === 'Pending' ? 'thinking' : 'sad'} size={140} interactive />
          </div>
        </div>
      </section>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Revenue" icon={<Wallet />} value={perf.isPending ? '…' : money(revenue)} sub={`Since ${niceDate(period.from)}`} />
        <Kpi label="Units sold" icon={<TrendingUp />} tone="mint" value={perf.isPending ? '…' : units} sub="Not counting cancelled parts" />
        <Kpi label="Products" icon={<Package />} tone="sun" value={`${available}/${data.products.length}`} sub="Available / total" />
        <Kpi
          label="Rating"
          icon={<Star />}
          tone="coral"
          value={data.ratings?.avg_rating == null ? '–' : Number(data.ratings.avg_rating).toFixed(1)}
          sub={`${data.ratings?.number_of_feedbacks ?? 0} reviews`}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <BarChart3 className="size-5 text-brand-600" /> What brings your revenue
            </h2>
            <Link to="/partner/performance" className="text-sm font-bold text-brand-700 hover:underline">
              Details
            </Link>
          </div>
          {perf.isPending ? (
            <Skeleton className="h-40" />
          ) : sales.length ? (
            <RevenueBars rows={sales.slice(0, 6).map((s) => ({ name: s.product_name, revenue: s.revenue_per_product, units: s.units_sold }))} />
          ) : (
            <p className="py-10 text-center text-sm text-stone-500">No sales in this period yet.</p>
          )}
        </section>
        <section className="rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Star className="size-5 fill-star text-star" /> What customers think
          </h2>
          <RatingBars r={data.ratings} />
          <div className="mt-4 space-y-3 border-t border-stone-100 pt-4">
            {(perf.data?.reviews ?? []).slice(0, 2).map((r) => (
              <div key={r.feedback_id}>
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Stars value={r.rating} /> {r.headline}
                </p>
                <p className="text-xs text-stone-500">
                  {r.reviewer_name} · {dateTime(r.feedback_date)}
                </p>
              </div>
            ))}
            {perf.data && !perf.data.reviews.length && <p className="text-sm text-stone-500">No reviews yet.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
