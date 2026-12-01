// Rider building blocks: online switch, journey stepper, "next delivery" card,
// success reaction, stars.
import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Banknote, Check, Clock, CreditCard, MapPin, Package, PackageCheck, Phone, Star, Store, UserRound, Wallet } from 'lucide-react';
import type { ActiveDelivery, RiderProfile } from '@deligo/shared';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';
import { Mascot } from '@/brand/Mascot';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Surface';
import { ConfirmDialog } from '@/components/ui/Modal';
import { dateTime, timeOnly, useRiderAction, useSetAvailability } from './api';

/* ------------------------------------------------------------------ online switch */

export function AvailabilitySwitch({ profile }: { profile: RiderProfile }) {
  const set = useSetAvailability();
  // Show the requested state while saving, the database's state otherwise.
  const online = set.isPending && set.variables !== undefined ? set.variables : profile.is_available;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={online}
      aria-label={online ? 'You are online. Tap to go offline.' : 'You are offline. Tap to go online.'}
      disabled={set.isPending}
      onClick={() => set.mutate(!online)}
      className={cn(
        'group relative flex w-full items-center gap-4 overflow-hidden rounded-panel border p-4 text-left shadow-card transition-colors duration-300 sm:p-5',
        online ? 'border-mint-200 bg-gradient-to-br from-mint-50 via-white to-mint-100/60' : 'border-stone-200 bg-gradient-to-br from-stone-100 via-white to-brand-50/60',
        set.isPending && 'opacity-80',
      )}
    >
      <div className="grid size-16 shrink-0 place-items-center">
        {online ? (
          <span className="relative flex size-6" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-400 opacity-70" />
            <span className="relative inline-flex size-6 rounded-full bg-mint-500 ring-4 ring-mint-100" />
          </span>
        ) : (
          <Mascot pose="sleepy" size={64} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('font-display text-2xl font-bold tracking-[-0.02em]', online ? 'text-teal-700' : 'text-ink')}>
          {online ? "You're online" : "You're offline"}
        </p>
        <p className="mt-0.5 text-sm text-stone-600">
          {online ? `New deliveries in ${profile.zone_name} can come to you.` : 'No new deliveries will be assigned to you.'}
        </p>
      </div>
      {/* the visual toggle */}
      <span
        aria-hidden
        className={cn(
          'relative h-9 w-16 shrink-0 rounded-full transition-colors duration-300',
          online ? 'bg-mint-500' : 'bg-stone-300',
        )}
      >
        <motion.span
          className="absolute top-1 size-7 rounded-full bg-white shadow-md"
          animate={{ left: online ? 32 : 4 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        />
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ journey stepper */

const STEPS = ['Assigned', 'Picked Up', 'Delivered'] as const;

export function JourneyStepper({ status, assignedAt, pickedUpAt }: { status: string; assignedAt: string; pickedUpAt: string | null }) {
  const current = STEPS.indexOf(status as (typeof STEPS)[number]);
  const times = [timeOnly(assignedAt), pickedUpAt ? timeOnly(pickedUpAt) : null, null];
  return (
    <ol className="flex items-start" aria-label={`Journey: ${status}`}>
      {STEPS.map((s, i) => {
        const done = i <= current;
        const next = i === current + 1;
        return (
          <li key={s} className="relative flex flex-1 flex-col items-center text-center" aria-current={i === current ? 'step' : undefined}>
            {i > 0 && (
              <span
                aria-hidden
                className={cn('absolute right-1/2 top-4 h-1 w-full -translate-y-1/2 rounded-full', i <= current ? 'bg-brand-500' : 'bg-stone-200')}
              />
            )}
            <span
              className={cn(
                'relative z-10 grid size-8 place-items-center rounded-full border-2 text-xs font-bold transition-colors',
                done ? 'border-brand-600 bg-brand-600 text-white' : next ? 'border-brand-400 bg-white text-brand-700' : 'border-stone-200 bg-white text-stone-400',
              )}
            >
              {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : i + 1}
            </span>
            <span className={cn('mt-1.5 text-xs font-semibold', done ? 'text-ink' : next ? 'text-brand-700' : 'text-stone-400')}>{s}</span>
            <span className="text-[0.7rem] text-stone-500 tabular">{times[i] ?? (next ? 'Next' : '')}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ delivery card */

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 [&>svg]:size-4">{icon}</span>
      <div className="min-w-0">
        <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-stone-500">{label}</p>
        <div className="text-[0.95rem] font-semibold text-ink">{children}</div>
      </div>
    </div>
  );
}

function PhoneLink({ phone }: { phone: string | null }) {
  if (!phone) return null;
  return (
    <a href={`tel:${phone}`} className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 underline-offset-4 hover:underline">
      <Phone className="size-3.5" aria-hidden /> {phone}
    </a>
  );
}

function Payment({ method }: { method: string | null }) {
  if (!method) return null;
  const cash = method === 'Cash';
  const Icon = cash ? Banknote : method === 'Card' ? CreditCard : Wallet;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold',
        cash ? 'bg-sun-100 text-amber-900' : 'bg-mint-50 text-teal-700',
      )}
    >
      <Icon className="size-3.5" aria-hidden /> {cash ? 'Customer pays cash' : `Paid by ${method.toLowerCase()}`}
    </span>
  );
}

export type Reaction = { kind: 'picked' | 'delivered'; message?: string };

export function DeliveryCard({ d, index, onDone }: { d: ActiveDelivery; index: number; onDone: (r: Reaction) => void }) {
  const [confirm, setConfirm] = useState(false);
  const picked = d.status === 'Picked Up';
  const pickUp = useRiderAction((id: number) => api.post(`/rider/deliveries/${id}/picked-up`), {
    onSuccess: (m) => onDone({ kind: 'picked', message: m }),
  });
  const deliver = useRiderAction((id: number) => api.post(`/rider/deliveries/${id}/delivered`), {
    onSuccess: (m) => {
      setConfirm(false);
      onDone({ kind: 'delivered', message: m });
    },
  });

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ delay: index * 0.04 }}>
      <Card className={cn('overflow-hidden', index === 0 && 'ring-2 ring-brand-200')}>
        <div className={cn('flex items-center justify-between gap-3 px-4 py-3 sm:px-5', picked ? 'bg-mint-50' : 'bg-brand-50')}>
          <div className="min-w-0">
            <p className={cn('text-xs font-bold uppercase tracking-wider', picked ? 'text-teal-700' : 'text-brand-700')}>
              {index === 0 ? 'Next delivery' : `Delivery ${index + 1}`} · Step {picked ? 2 : 1} of 2
            </p>
            <p className="truncate font-display text-lg font-bold text-ink">
              {picked ? `Deliver to ${d.customer_name}` : `Pick up at ${d.business_name}`}
            </p>
          </div>
          <span className="shrink-0 text-xs font-semibold text-stone-500 tabular">Order #{d.order_id}</span>
        </div>

        <div className="space-y-5 p-4 sm:p-5">
          <JourneyStepper status={d.status} assignedAt={d.assigned_at} pickedUpAt={d.picked_up_at} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Row icon={<Store />} label="Pick up from">
              {d.business_name}
              <div>
                <PhoneLink phone={d.business_phone} />
              </div>
            </Row>
            <Row icon={<UserRound />} label="Deliver to">
              {d.customer_name}
              <div>
                <PhoneLink phone={d.customer_phone} />
              </div>
            </Row>
            <Row icon={<MapPin />} label="Address">
              {d.address_description}
              <span className="block text-sm font-medium text-stone-500">{d.zone_name}</span>
            </Row>
            <Row icon={<Clock />} label="Assigned">
              {dateTime(d.assigned_at)}
              {d.picked_up_at && <span className="block text-sm font-medium text-stone-500">Picked up {dateTime(d.picked_up_at)}</span>}
            </Row>
          </div>

          {d.items.length > 0 && (
            <div className="rounded-2xl border border-stone-200/80 bg-paper px-4 py-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-500">
                <Package className="size-3.5" aria-hidden /> In this parcel
              </p>
              <ul className="mt-1.5 space-y-0.5 text-sm text-ink">
                {d.items.map((i) => (
                  <li key={i.product_name}>
                    <span className="font-bold tabular">{i.quantity}×</span> {i.product_name}
                    {i.notes && <span className="text-stone-500"> · “{i.notes}”</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Payment method={d.payment_method} />
          </div>

          {picked ? (
            <Button
              size="xl"
              full
              className="min-h-14 bg-[linear-gradient(110deg,#14B8A6,#0D9488_50%,#0F766E)] shadow-[0_14px_30px_-12px_rgb(13_148_136/0.7)]"
              icon={<PackageCheck className="size-6" aria-hidden />}
              loading={deliver.isPending}
              onClick={() => setConfirm(true)}
            >
              DELIVERED
            </Button>
          ) : (
            <Button size="xl" full className="min-h-14" icon={<Package className="size-6" aria-hidden />} loading={pickUp.isPending} onClick={() => pickUp.mutate(d.delivery_id)}>
              PICKED UP
            </Button>
          )}
        </div>
      </Card>

      <ConfirmDialog
        open={confirm}
        onCancel={() => setConfirm(false)}
        onConfirm={() => deliver.mutate(d.delivery_id)}
        loading={deliver.isPending}
        destructive={false}
        title={`Delivered to ${d.customer_name}?`}
        consequence={
          d.payment_method === 'Cash'
            ? 'Confirm only after you handed over the parcel and collected the cash. This cannot be undone.'
            : 'Confirm only after you handed over the parcel. This cannot be undone.'
        }
        confirmLabel="Yes, delivered"
        cancelLabel="Not yet"
      />
    </motion.div>
  );
}

/* ------------------------------------------------------------------ success reaction */

export function ReactionOverlay({ reaction, onClose }: { reaction: Reaction | null; onClose: () => void }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {reaction && (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-center bg-ink/25 px-6 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="status"
          aria-live="polite"
        >
          <motion.div
            className="flex flex-col items-center rounded-panel bg-white px-8 py-6 text-center shadow-lift"
            initial={reduce ? false : { scale: 0.85, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          >
            <Mascot pose={reaction.kind === 'delivered' ? 'celebrate' : 'confident'} size={120} />
            <p className="mt-2 font-display text-2xl font-bold text-ink">{reaction.kind === 'delivered' ? 'Delivered!' : 'Picked up!'}</p>
            <p className="mt-1 max-w-xs text-sm text-stone-600">
              {reaction.kind === 'delivered' ? 'Great job. Your earnings are updated.' : 'Now take it to the customer.'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ stars */

export function Stars({ value, size = 'size-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} aria-hidden className={cn(size, value >= s - 0.25 ? 'fill-sun-400 text-sun-400' : value >= s - 0.75 ? 'fill-sun-300/60 text-sun-400' : 'text-stone-300')} />
      ))}
    </span>
  );
}
