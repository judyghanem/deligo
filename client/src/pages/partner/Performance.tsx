import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, MessageSquareText, Star, TrendingUp, Wallet } from 'lucide-react';
import { money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Mascot } from '@/brand/Mascot';
import { defaultPeriod, useMyBusiness, usePerformance } from '@/features/partner/api';
import { Kpi, PageTitle, RatingBars, RevenueBars } from '@/features/partner/ui';
import { Stars, dateTime } from '@/features/customer/ui';

export default function PartnerPerformancePage() {
  const biz = useMyBusiness();
  const [period, setPeriod] = useState(defaultPeriod);
  const bad = period.from > period.to;
  const { data, isPending, isError, error, refetch, isFetching } = usePerformance(period.from, period.to, !!biz.data && !bad);
  const [stars, setStars] = useState(0);

  if (biz.isError) return <ErrorState error={biz.error} onRetry={() => biz.refetch()} />;
  if (biz.data === null)
    return (
      <EmptyState
        pose="curious"
        title="Register your business first"
        message="Performance appears once your business has orders."
        action={
          <Link to="/partner/business">
            <Button>Register business</Button>
          </Link>
        }
      />
    );

  const sales = data?.sales ?? [];
  const revenue = sales.reduce((s, x) => s + x.revenue_per_product, 0);
  const units = sales.reduce((s, x) => s + x.units_sold, 0);
  const reviews = (data?.reviews ?? []).filter((r) => !stars || r.rating === stars);

  return (
    <div>
      <PageTitle title="Performance" sub="Which products bring your revenue in a period, and what customers think of you." />

      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-panel border border-stone-200/80 bg-white p-4 shadow-card">
        <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
          <Input label="From" type="date" value={period.from} max={period.to || undefined} onChange={(e) => setPeriod((p) => ({ ...p, from: e.target.value }))} className="sm:w-44" />
          <Input
            label="To"
            type="date"
            value={period.to}
            min={period.from || undefined}
            onChange={(e) => setPeriod((p) => ({ ...p, to: e.target.value }))}
            className="sm:w-44"
            error={bad ? 'Must be on or after the start date.' : undefined}
          />
        </div>
        <div className="flex gap-1.5 pb-0.5">
          {[
            ['Sept 2026', '2026-09-01', '2026-09-30'],
            ['All time', '2020-01-01', defaultPeriod().to],
          ].map(([label, f, t]) => (
            <button key={label} onClick={() => setPeriod({ from: f, to: t })} className="h-11 rounded-[0.7rem] border border-stone-200 px-3 text-sm font-semibold text-ink-soft hover:border-brand-300 hover:text-brand-700">
              {label}
            </button>
          ))}
        </div>
        {isFetching && <span className="pb-3 text-xs text-stone-400">Updating…</span>}
      </div>

      {isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            <div className="col-span-2 sm:col-span-1">
              <Kpi label="Revenue" icon={<Wallet />} value={isPending ? '…' : money(revenue)} sub="From parts that were not cancelled" />
            </div>
            <Kpi label="Units sold" icon={<TrendingUp />} tone="mint" value={isPending ? '…' : units} />
            <Kpi label="Products sold" icon={<BarChart3 />} tone="sun" value={isPending ? '…' : sales.length} />
          </div>

          <section className="mt-6 rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
            <h2 className="mb-3 font-display text-lg font-bold text-ink">Revenue per product</h2>
            {isPending ? (
              <Skeleton className="h-48" />
            ) : sales.length ? (
              <>
                <RevenueBars rows={sales.map((s) => ({ name: s.product_name, revenue: s.revenue_per_product, units: s.units_sold }))} />
                <table className="mt-4 w-full text-sm">
                  <caption className="sr-only">Sales per product</caption>
                  <thead>
                    <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wider text-stone-500">
                      <th className="py-2 font-semibold">Product</th>
                      <th className="py-2 text-right font-semibold">Units</th>
                      <th className="py-2 text-right font-semibold">Revenue</th>
                      <th className="py-2 text-right font-semibold">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((s) => (
                      <tr key={s.product_id} className="border-b border-stone-100">
                        <td className="py-2 font-semibold text-ink">{s.product_name}</td>
                        <td className="py-2 text-right tabular">{s.units_sold}</td>
                        <td className="py-2 text-right tabular">{money(s.revenue_per_product)}</td>
                        <td className="py-2 text-right text-stone-500 tabular">{revenue ? Math.round((s.revenue_per_product / revenue) * 100) : 0}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <div className="flex items-center gap-4 py-6">
                <Mascot pose="sleepy" size={80} />
                <p className="text-sm text-ink-soft">No sales in this period. Try “All time” or another range.</p>
              </div>
            )}
          </section>

          <section className="mt-6 grid gap-6 lg:grid-cols-[22rem_1fr]">
            <div className="self-start rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
              <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-ink">
                <Star className="size-5 fill-star text-star" /> Ratings
              </h2>
              {isPending ? <Skeleton className="h-28" /> : <RatingBars r={data?.ratings ?? null} />}
            </div>
            <div className="rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                  <MessageSquareText className="size-5 text-brand-600" /> Customer feedback
                </h2>
                <div className="flex gap-1">
                  {[0, 5, 4, 3, 2, 1].map((s) => (
                    <button
                      key={s}
                      onClick={() => setStars(s)}
                      className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', stars === s ? 'bg-ink text-white' : 'bg-stone-100 text-ink-soft hover:bg-stone-200')}
                    >
                      {s ? `${s}★` : 'All'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                {reviews.length ? (
                  reviews.map((r) => (
                    <article key={r.feedback_id} className="rounded-xl border border-stone-100 p-3">
                      <p className="flex items-center gap-2 font-semibold text-ink">
                        <Stars value={r.rating} /> {r.headline}
                      </p>
                      {r.description && <p className="mt-1 text-sm text-ink-soft">{r.description}</p>}
                      <p className="mt-1 text-xs text-stone-500">
                        {r.reviewer_name} · {dateTime(r.feedback_date)}
                      </p>
                    </article>
                  ))
                ) : (
                  <p className="py-6 text-center text-sm text-stone-500">{data?.reviews.length ? 'No feedback with this rating.' : 'No feedback yet.'}</p>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
