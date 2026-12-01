import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, XCircle } from 'lucide-react';
import type { MyBusiness, RatingBreakdown } from '@deligo/shared';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { money } from '@/lib/api';
import { cn } from '@/lib/cn';

export const STATUS_UI: Record<MyBusiness['status'], { label: string; icon: typeof CheckCircle2; cls: string; text: string }> = {
  Active: { label: 'Active', icon: CheckCircle2, cls: 'bg-success-soft text-green-700 ring-green-100', text: 'Customers in your zone can order from you.' },
  Pending: { label: 'Pending approval', icon: Clock3, cls: 'bg-sun-50 text-sun-700 ring-sun-100', text: 'An admin of your zone will review your business soon.' },
  Suspended: { label: 'Suspended', icon: AlertTriangle, cls: 'bg-coral-50 text-coral-700 ring-coral-100', text: 'Customers cannot order and your products are hidden.' },
  Rejected: { label: 'Rejected', icon: XCircle, cls: 'bg-stone-100 text-stone-600 ring-stone-200', text: 'Your application was not approved. You can register it again.' },
};

export function BusinessStatus({ status }: { status: MyBusiness['status'] }) {
  const s = STATUS_UI[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1', s.cls)}>
      <s.icon className="size-3.5" aria-hidden /> {s.label}
    </span>
  );
}

export function Kpi({ label, value, sub, icon, tone = 'brand' }: { label: string; value: ReactNode; sub?: ReactNode; icon: ReactNode; tone?: 'brand' | 'mint' | 'sun' | 'coral' }) {
  const tones = { brand: 'bg-brand-50 text-brand-700', mint: 'bg-mint-50 text-teal-700', sun: 'bg-sun-50 text-sun-700', coral: 'bg-coral-50 text-coral-600' };
  return (
    <div className="rounded-card border border-stone-200/80 bg-white p-4 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-[0.82rem] font-semibold text-ink-soft sm:text-sm">{label}</span>
        <span className={cn('grid size-9 place-items-center rounded-lg [&>svg]:size-[1.1rem]', tones[tone])}>{icon}</span>
      </div>
      <p className="mt-2 break-words font-display text-[1.45rem] font-bold leading-none tracking-[-0.02em] text-ink tabular sm:text-[1.8rem]">{value}</p>
      {sub && <p className="mt-1.5 text-xs text-stone-500">{sub}</p>}
    </div>
  );
}

/** Single-series horizontal bars: revenue per product (BusinessSalesReport). */
export function RevenueBars({ rows }: { rows: { name: string; revenue: number; units: number }[] }) {
  const height = Math.max(160, rows.length * 44 + 30);
  return (
    <div style={{ height }} role="img" aria-label="Revenue per product">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 72, bottom: 4, left: 4 }} barCategoryGap={10}>
          <CartesianGrid horizontal={false} stroke="#E5E4EF" strokeDasharray="3 4" />
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={130} tickLine={false} axisLine={false} tick={{ fill: '#4A4A6A', fontSize: 12, fontWeight: 600 }} />
          <Tooltip
            cursor={{ fill: 'rgb(124 58 237 / 0.06)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as { name: string; revenue: number; units: number };
              return (
                <div className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs shadow-lift">
                  <p className="font-bold text-ink">{d.name}</p>
                  <p className="text-ink-soft">
                    {money(d.revenue)} · {d.units} sold
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey="revenue" fill="#7C3AED" radius={[0, 4, 4, 0]} maxBarSize={22}>
            <LabelList dataKey="revenue" position="right" formatter={(v: unknown) => money(Number(v))} style={{ fill: '#4A4A6A', fontSize: 12, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RatingBars({ r }: { r: RatingBreakdown | null }) {
  const total = r?.number_of_feedbacks ?? 0;
  const rows = [
    [5, r?.five_star ?? 0],
    [4, r?.four_star ?? 0],
    [3, r?.three_star ?? 0],
    [2, r?.two_star ?? 0],
    [1, r?.one_star ?? 0],
  ] as const;
  return (
    <div className="flex gap-6">
      <div className="text-center">
        <p className="font-display text-5xl font-bold text-ink tabular">{r?.avg_rating == null ? '–' : Number(r.avg_rating).toFixed(1)}</p>
        <p className="text-xs text-stone-500">
          {total} review{total === 1 ? '' : 's'}
        </p>
      </div>
      <dl className="flex-1 space-y-1.5">
        {rows.map(([star, n]) => (
          <div key={star} className="flex items-center gap-2 text-xs">
            <dt className="w-6 font-semibold text-ink-soft">{star}★</dt>
            <dd className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
              <span className="block h-full rounded-full bg-star" style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
            </dd>
            <dd className="w-6 text-right text-stone-500 tabular">{n}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">{title}</h1>
        {sub && <p className="mt-1 text-ink-soft">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
