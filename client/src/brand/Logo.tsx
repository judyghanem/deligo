import { cn } from '@/lib/cn';
import { Mascot } from './Mascot';

/** Gogo's helmeted head - logo mark, avatar and favicon. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return <Mascot head size={size} className={className} title="DeliGo" />;
}

export function Logo({ className, size = 34, tone = 'dark' }: { className?: string; size?: number; tone?: 'dark' | 'light' }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <LogoMark size={size} />
      <span
        className={cn(
          'font-display text-[1.45rem] font-bold leading-none tracking-[-0.03em]',
          tone === 'dark' ? 'text-ink' : 'text-white',
        )}
      >
        Deli<span className={tone === 'dark' ? 'text-brand-600' : 'text-brand-300'}>Go</span>
      </span>
    </span>
  );
}
