import type { HTMLAttributes, ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-card border border-stone-200/80 bg-white shadow-card', className)} {...rest} />;
}

type Tone = 'neutral' | 'brand' | 'coral' | 'mint' | 'success' | 'warning' | 'danger' | 'lavender' | 'powder' | 'sun';
const tones: Record<Tone, string> = {
  neutral: 'bg-stone-100 text-stone-700',
  brand: 'bg-brand-50 text-brand-800',
  coral: 'bg-coral-50 text-coral-700',
  sun: 'bg-sun-50 text-sun-700',
  mint: 'bg-mint-50 text-teal-700',
  success: 'bg-success-soft text-green-800',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-red-700',
  lavender: 'bg-lavender-soft text-indigo-800',
  powder: 'bg-powder-soft text-sky-800',
};

export function Badge({ tone = 'neutral', className, children, dot }: { tone?: Tone; className?: string; children: ReactNode; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-stone-200/70', className)} aria-hidden />;
}

type AlertTone = 'info' | 'success' | 'warning' | 'danger';
const alertStyle: Record<AlertTone, { box: string; Icon: typeof Info }> = {
  info: { box: 'border-powder bg-powder-soft text-sky-900', Icon: Info },
  success: { box: 'border-mint-200 bg-mint-50 text-teal-700', Icon: CheckCircle2 },
  warning: { box: 'border-amber-200 bg-warning-soft text-amber-900', Icon: AlertTriangle },
  danger: { box: 'border-coral-100 bg-danger-soft text-coral-700', Icon: XCircle },
};

/** Inline message: what happened + how to fix it (requirement 3.1.a). */
export function Alert({ tone = 'info', title, children, fix, className }: { tone?: AlertTone; title: string; children?: ReactNode; fix?: string; className?: string }) {
  const { box, Icon } = alertStyle[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-2xl border px-4 py-3', box, className)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="text-sm">
        <p className="font-semibold">{title}</p>
        {children && <p className="mt-0.5 opacity-90">{children}</p>}
        {fix && <p className="mt-1 font-medium">{fix}</p>}
      </div>
    </div>
  );
}
