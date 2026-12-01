import type { ReactNode } from 'react';
import { RotateCw } from 'lucide-react';
import { Mascot, type MascotPose } from '@/brand/Mascot';
import { ApiError } from '@/lib/api';
import { Button } from './Button';

export function EmptyState({
  title,
  message,
  action,
  pose = 'empty',
}: {
  title: string;
  message?: string;
  action?: ReactNode;
  pose?: MascotPose;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <Mascot pose={pose} size={120} />
      <h3 className="mt-4 font-display text-xl font-semibold text-ink">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-stone-600">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** What happened, why, and what to do - never a raw error. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const f =
    error instanceof ApiError
      ? error.failure
      : { title: 'Something went wrong', message: 'This part of the page could not load.', fix: 'Please try again.' };
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center" role="alert">
      <Mascot pose="error" size={110} />
      <h3 className="mt-4 font-display text-xl font-semibold text-ink">{f.title}</h3>
      <p className="mt-1 max-w-sm text-sm text-stone-600">{f.message}</p>
      {f.fix && <p className="mt-1 max-w-sm text-sm font-medium text-ink-soft">{f.fix}</p>}
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" icon={<RotateCw className="size-4" />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function FullPageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <Mascot pose="loading" size={96} />
        <p className="text-sm font-medium text-stone-500">{label}…</p>
      </div>
    </div>
  );
}
