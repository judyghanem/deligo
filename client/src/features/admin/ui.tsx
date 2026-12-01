// Admin building blocks: page header, KPI tile, status badge, tabs, a table that
// turns into cards on phones, a textarea and chart chrome. Built on the shared UI kit.
import { useId, type ReactNode, type TextareaHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Badge, Card, Skeleton } from '@/components/ui/Surface';
import { cn } from '@/lib/cn';

/* ------------------------------------------------------------------ page header */

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-700">{eyebrow}</p>}
        <h1 className="font-display text-[1.9rem] font-bold leading-tight tracking-[-0.03em] text-ink">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-stone-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ KPI tile */

type TileTone = 'brand' | 'mint' | 'sun' | 'coral' | 'powder';
const tileIcon: Record<TileTone, string> = {
  brand: 'bg-brand-50 text-brand-700',
  mint: 'bg-mint-50 text-teal-700',
  sun: 'bg-sun-50 text-sun-700',
  coral: 'bg-coral-50 text-coral-700',
  powder: 'bg-powder-soft text-sky-800',
};

export function KpiTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  loading,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: TileTone;
  loading?: boolean;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.8rem] font-semibold text-stone-600">{label}</p>
        <span className={cn('grid size-8 place-items-center rounded-xl', tileIcon[tone])} aria-hidden>
          <Icon className="size-4" />
        </span>
      </div>
      {loading ? <Skeleton className="mt-3 h-8 w-20" /> : <p className="mt-2 font-display text-[1.9rem] font-bold leading-none text-ink">{value}</p>}
      {hint && <p className="mt-2 text-xs text-stone-500">{hint}</p>}
    </Card>
  );
}

/* ------------------------------------------------------------------ status badge */

const STATUS_TONE = { Pending: 'warning', Active: 'success', Suspended: 'coral', Rejected: 'neutral', Blacklisted: 'coral' } as const;
export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge tone={STATUS_TONE[status as keyof typeof STATUS_TONE] ?? 'neutral'} dot>
      {status}
    </Badge>
  );
}

/* ------------------------------------------------------------------ tabs */

export function Tabs<K extends string>({ tabs, value, onChange, label }: { tabs: { key: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-stone-200/80 bg-white/70 p-1 shadow-soft sm:w-fit">
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            'flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
            value === t.key ? 'bg-ink text-white shadow-soft' : 'text-ink-soft hover:bg-brand-50 hover:text-ink',
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cn('rounded-full px-1.5 text-xs tabular', value === t.key ? 'bg-white/15' : 'bg-stone-100 text-stone-600')}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ responsive table */

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
  /** Shown as the card title on phones. */
  primary?: boolean;
  /** Hide the label on phones (e.g. badges). */
  bare?: boolean;
};

/** A table on wide screens, a stack of cards on phones (no horizontal scrolling). */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  actions,
  rowClassName,
  caption,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (r: T) => string | number;
  actions?: (r: T) => ReactNode;
  rowClassName?: (r: T) => string | undefined;
  caption?: string;
}) {
  const primary = columns.find((c) => c.primary) ?? columns[0];
  const rest = columns.filter((c) => c !== primary);
  return (
    <>
      <Card className="hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-stone-200 bg-stone-50/70 text-left text-xs font-semibold uppercase tracking-wider text-stone-500">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn('whitespace-nowrap px-4 py-3 font-semibold', c.align === 'right' && 'text-right')}>
                  {c.header}
                </th>
              ))}
              {actions && (
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} className={cn('border-b border-stone-100 last:border-0 hover:bg-brand-50/30', rowClassName?.(r))}>
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-4 py-3 align-middle text-ink-soft', c.align === 'right' && 'whitespace-nowrap text-right tabular', c === primary && 'font-semibold text-ink')}>
                    {c.cell(r)}
                  </td>
                ))}
                {actions && (
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-2">{actions(r)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <ul className="grid gap-3 sm:grid-cols-2 lg:hidden" aria-label={caption}>
        {rows.map((r) => (
          <li key={rowKey(r)}>
            <Card className={cn('p-4', rowClassName?.(r))}>
              <div className="font-display text-[1.05rem] font-semibold text-ink">{primary.cell(r)}</div>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {rest.map((c) =>
                  c.bare ? (
                    <div key={c.key} className="col-span-2">
                      {c.cell(r)}
                    </div>
                  ) : (
                    <div key={c.key} className="min-w-0">
                      <dt className="text-[0.72rem] font-semibold uppercase tracking-wider text-stone-500">{c.header}</dt>
                      <dd className="truncate text-ink-soft">{c.cell(r)}</dd>
                    </div>
                  ),
                )}
              </dl>
              {actions && <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-100 pt-3">{actions(r)}</div>}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}

export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-14 rounded-card" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ textarea */

export function TextArea({ label, error, hint, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[0.82rem] font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={cn(
          'w-full rounded-field border bg-white px-3.5 py-2.5 text-[0.93rem] text-ink placeholder:text-stone-400 focus:outline-none focus:ring-4',
          error ? 'border-danger bg-danger-soft/40 focus:ring-coral-100' : 'border-stone-200 focus:border-brand-500 focus:ring-brand-100',
        )}
        {...rest}
      />
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-[0.78rem] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[0.78rem] text-stone-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Why a button is disabled, shown next to it (not only on hover). */
export function Reason({ children }: { children: ReactNode }) {
  return <span className="text-xs font-medium text-stone-500">{children}</span>;
}

/* ------------------------------------------------------------------ charts */

/** Chart palette: violet + teal, validated for colour-vision deficiency (adjacent ΔE 21). */
export const SERIES = ['#7c3aed', '#0d9488'] as const;
export const AXIS = { tick: { fill: '#7b7993', fontSize: 12 }, axisLine: { stroke: '#d2d0e0' }, tickLine: false } as const;
export const GRID = '#efeff6';

export function ChartCard({ title, subtitle, legend, children, className }: { title: string; subtitle?: ReactNode; legend?: { label: string; color: string }[]; children: ReactNode; className?: string }) {
  return (
    <Card className={cn('p-4 sm:p-5', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
          {subtitle && <p className="text-xs text-stone-500">{subtitle}</p>}
        </div>
        {legend && (
          <ul className="flex flex-wrap gap-3 text-xs font-semibold text-ink-soft">
            {legend.map((l) => (
              <li key={l.label} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: l.color }} aria-hidden />
                {l.label}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

type TipPayload = { name?: string; value?: number | string; color?: string; payload?: Record<string, unknown> };
/** Recharts tooltip content in the product's style. */
export function ChartTip({ active, payload, label, format }: { active?: boolean; payload?: TipPayload[]; label?: string | number; format?: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs shadow-lift">
      <p className="mb-1 font-semibold text-ink">{label}</p>
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2 text-ink-soft">
          <span className="size-2 rounded-sm" style={{ background: p.color }} aria-hidden />
          {p.name}: <span className="font-semibold text-ink tabular">{format ? format(Number(p.value)) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

export const fmtMin = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${Number(v).toLocaleString('en', { maximumFractionDigits: 1 })} min`);
export const fmtDate = (v: string) => new Date(`${v}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
