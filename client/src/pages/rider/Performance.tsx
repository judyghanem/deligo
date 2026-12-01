// Rider performance (3.4 g): earnings in a period, speed, ratings, delivery history.
import { useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { CalendarRange, CheckCircle2, Coins, PiggyBank, Timer } from 'lucide-react';
import { periodSchema, type RiderHistoryRow, type RiderPerformance } from '@deligo/shared';
import { money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Input } from '@/components/ui/Field';
import { Badge, Card, Skeleton } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { dateTime, usePerformance, ymd } from '@/features/rider/api';
import { Stars } from '@/features/rider/ui';

const SEED_START = '2026-09-01';

function presets() {
  const now = new Date();
  const today = ymd(now);
  const monthStart = ymd(new Date(now.getFullYear(), now.getMonth(), 1));
  const d30 = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));
  return [
    { label: 'Since Sept 2026', from: SEED_START, to: today },
    { label: 'September 2026', from: '2026-09-01', to: '2026-09-30' },
    { label: 'This month', from: monthStart, to: today },
    { label: 'Last 30 days', from: d30, to: today },
  ];
}

export default function RiderPerformancePage() {
  const options = useMemo(presets, []);
  const [from, setFrom] = useState(options[0].from);
  const [to, setTo] = useState(options[0].to);
  const check = periodSchema.safeParse({ from, to });
  const fields = check.success ? {} : Object.fromEntries(check.error.issues.map((i) => [i.path[0], i.message]));
  const q = usePerformance(from, to, check.success);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">My performance</h1>
        <p className="mt-1 text-sm text-stone-600">How much I earned, how fast I am and how customers rate me.</p>
      </header>

      <Card className="p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <CalendarRange className="size-4 text-brand-600" aria-hidden /> Period
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {options.map((o) => {
            const active = o.from === from && o.to === to;
            return (
              <button
                key={o.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setFrom(o.from);
                  setTo(o.to);
                }}
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors',
                  active ? 'bg-ink text-white' : 'border border-stone-200 bg-white text-ink-soft hover:border-brand-300',
                )}
              >
                {o.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Input label="From" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} error={fields.from} />
          <Input label="To" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} error={fields.to} />
        </div>
      </Card>

      {!check.success ? null : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.isPending ? (
        <PerfSkeleton />
      ) : (
        <div className={cn('space-y-5 transition-opacity', q.isPlaceholderData && 'opacity-60')}>
          <Kpis data={q.data} />
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)]">
            <RatingCard rating={q.data.rating} />
            <History rows={q.data.history} />
          </div>
        </div>
      )}
    </div>
  );
}

function PerfSkeleton() {
  return (
    <div className="space-y-5" aria-busy>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-card" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-card" />
    </div>
  );
}

/* ------------------------------------------------------------------ KPI tiles */

function Tile({ icon, label, value, hint, tone, i }: { icon: ReactNode; label: string; value: string; hint?: string; tone: string; i: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
      <Card className="h-full p-4">
        <span className={cn('grid size-9 place-items-center rounded-xl [&>svg]:size-5', tone)}>{icon}</span>
        <p className="mt-3 text-xs font-semibold text-stone-500">{label}</p>
        <p className="font-display text-2xl font-bold text-ink tabular">{value}</p>
        {hint && <p className="mt-0.5 text-[0.72rem] text-stone-500">{hint}</p>}
      </Card>
    </motion.div>
  );
}

function Kpis({ data }: { data: RiderPerformance }) {
  // Average of the trip times My_Delivery_History returns for this period (display only).
  const trips = data.history.filter((h) => h.status === 'Delivered' && h.tracking_time !== null);
  const avg = trips.length ? Math.round(trips.reduce((s, h) => s + (h.tracking_time ?? 0), 0) / trips.length) : null;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile i={0} icon={<CheckCircle2 />} tone="bg-brand-50 text-brand-700" label="Completed deliveries" value={String(data.earnings.completed_deliveries)} hint="Delivered in this period" />
      <Tile i={1} icon={<Coins />} tone="bg-sun-50 text-amber-700" label="Delivery fees" value={money(data.earnings.total_delivery_fees)} hint="Fees of those deliveries" />
      <Tile i={2} icon={<PiggyBank />} tone="bg-mint-50 text-teal-700" label="My earnings" value={money(data.earnings.total_earnings)} hint="My share of the fees" />
      <Tile i={3} icon={<Timer />} tone="bg-coral-50 text-coral-700" label="Avg. trip time" value={avg === null ? '—' : `${avg} min`} hint="Pickup to door, this period" />
    </div>
  );
}

/* ------------------------------------------------------------------ rating */

function RatingCard({ rating }: { rating: RiderPerformance['rating'] }) {
  const bars = [
    { star: 5, n: rating.five_star },
    { star: 4, n: rating.four_star },
    { star: 3, n: rating.three_star },
    { star: 2, n: rating.two_star },
    { star: 1, n: rating.one_star },
  ];
  const max = Math.max(1, ...bars.map((b) => b.n));
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink">Customer ratings</h2>
        <Badge>All time</Badge>
      </div>
      {!rating.ratings_count ? (
        <EmptyState pose="curious" title="No ratings yet" message="Customers can rate you after a delivery." />
      ) : (
        <>
          <div className="mt-3 flex items-end gap-3">
            <span className="font-display text-5xl font-bold text-ink tabular">{Number(rating.avg_rating).toFixed(1)}</span>
            <div className="pb-1.5">
              <Stars value={Number(rating.avg_rating)} />
              <p className="text-xs text-stone-500">
                {rating.ratings_count} rating{rating.ratings_count === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <ul className="mt-4 space-y-1.5">
            {bars.map((b) => (
              <li key={b.star} className="flex items-center gap-2 text-sm">
                <span className="w-8 shrink-0 font-semibold text-ink-soft tabular">{b.star} ★</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                  <motion.span
                    className="block h-full rounded-full bg-sun-400"
                    initial={{ width: 0 }}
                    animate={{ width: `${(b.n / max) * 100}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  />
                </span>
                <span className="w-6 shrink-0 text-right text-stone-500 tabular">{b.n}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ history */

function StatusPill({ status }: { status: RiderHistoryRow['status'] }) {
  return (
    <Badge tone={status === 'Delivered' ? 'success' : 'danger'} dot>
      {status}
    </Badge>
  );
}

const trip = (h: RiderHistoryRow) => (h.tracking_time === null ? '—' : `${h.tracking_time} min`);

function History({ rows }: { rows: RiderHistoryRow[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="font-display text-lg font-bold text-ink">Delivery history</h2>
        <span className="text-xs font-semibold text-stone-500">By assigned date</span>
      </div>
      {rows.length === 0 ? (
        <EmptyState pose="sleepy" title="No finished deliveries" message="Nothing was delivered or cancelled in this period. Try a wider period." />
      ) : (
        <>
          {/* phone: cards */}
          <ul className="mt-3 divide-y divide-stone-100 md:hidden">
            {rows.map((h) => (
              <li key={h.delivery_id} className="px-5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-ink">{h.business_name}</span>
                  <StatusPill status={h.status} />
                </div>
                <p className="mt-0.5 text-xs text-stone-500">
                  Order #{h.order_id} · Assigned {dateTime(h.assigned_at)}
                </p>
                {h.status === 'Delivered' && (
                  <p className="mt-0.5 text-sm text-ink-soft">
                    Delivered {dateTime(h.delivered_at)} · <span className="font-semibold text-ink">{trip(h)}</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
          {/* desktop: table */}
          <div className="mt-3 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-y border-stone-100 bg-paper text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-5 py-2 font-semibold">Order</th>
                  <th className="px-3 py-2 font-semibold">Business</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Assigned</th>
                  <th className="px-3 py-2 font-semibold">Picked up</th>
                  <th className="px-3 py-2 font-semibold">Delivered</th>
                  <th className="px-5 py-2 text-right font-semibold">Trip time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((h) => (
                  <tr key={h.delivery_id}>
                    <td className="px-5 py-2.5 font-semibold text-ink tabular">#{h.order_id}</td>
                    <td className="px-3 py-2.5 text-ink">{h.business_name}</td>
                    <td className="px-3 py-2.5">
                      <StatusPill status={h.status} />
                    </td>
                    <td className="px-3 py-2.5 text-stone-600 tabular">{dateTime(h.assigned_at)}</td>
                    <td className="px-3 py-2.5 text-stone-600 tabular">{dateTime(h.picked_up_at)}</td>
                    <td className="px-3 py-2.5 text-stone-600 tabular">{dateTime(h.delivered_at)}</td>
                    <td className="px-5 py-2.5 text-right font-semibold text-ink tabular">{trip(h)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
