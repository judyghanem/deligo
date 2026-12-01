import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { ApiError } from '@/lib/api';

type ToastTone = 'success' | 'error' | 'info';
type Toast = { id: number; tone: ToastTone; title: string; message?: string };

type Ctx = {
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  /** Show the friendly server message from an ApiError (title + message + fix). */
  fromError: (err: unknown) => void;
};

const ToastContext = createContext<Ctx | null>(null);

const icon = { success: CheckCircle2, error: XCircle, info: Info };
const tone = {
  success: 'border-mint-200 [&_svg.lead]:text-teal-600',
  error: 'border-red-200 [&_svg.lead]:text-danger',
  info: 'border-powder [&_svg.lead]:text-sky-700',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-3), { ...t, id }]);
      setTimeout(() => dismiss(id), t.tone === 'error' ? 7000 : 4000);
    },
    [dismiss],
  );

  const value = useMemo<Ctx>(
    () => ({
      success: (title, message) => push({ tone: 'success', title, message }),
      error: (title, message) => push({ tone: 'error', title, message }),
      info: (title, message) => push({ tone: 'info', title, message }),
      fromError: (err) => {
        if (err instanceof ApiError) {
          const f = err.failure;
          push({ tone: 'error', title: f.title, message: [f.message, f.fix].filter(Boolean).join(' ') });
        } else push({ tone: 'error', title: 'Something went wrong', message: 'Please try again.' });
      },
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-auto sm:left-auto sm:right-4 sm:top-20 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const Icon = icon[t.tone];
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={cn(
                  'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-white px-4 py-3 shadow-lift',
                  tone[t.tone],
                )}
                role={t.tone === 'error' ? 'alert' : 'status'}
              >
                <Icon className="lead mt-0.5 size-5 shrink-0" aria-hidden />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold text-ink">{t.title}</p>
                  {t.message && <p className="mt-0.5 text-stone-600">{t.message}</p>}
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  className="-m-1 rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-ink"
                  aria-label="Dismiss"
                >
                  <X className="size-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
