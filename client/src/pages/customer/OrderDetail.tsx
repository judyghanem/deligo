import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Bike, Check, Clock, MapPin, MessageSquarePlus, RotateCcw, Star, Store, XCircle } from 'lucide-react';
import type { OrderDetail, SubOrder } from '@deligo/shared';
import { Mascot } from '@/brand/Mascot';
import { api, money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Surface';
import { ErrorState } from '@/components/ui/States';
import { useAddresses, useCartUI, useCustomerAction, useOrder } from '@/features/customer/api';
import { StarInput, StatusBadge, clock, dateTime, minutesFromNow } from '@/features/customer/ui';

export default function OrderDetailPage() {
  const id = Number(useParams().id);
  const { data, isPending, isError, error, refetch } = useOrder(id);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);
  const cancel = useCustomerAction(() => api.post(`/customer/orders/${id}/cancel`), { onSuccess: () => setCancelOpen(false) });

  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 rounded-panel" />
        <Skeleton className="h-64 rounded-panel" />
      </div>
    );

  const o = data;
  const moving = o.suborders.filter((s) => s.eta);
  const earliest = moving.length ? Math.min(...moving.map((s) => new Date(s.eta!.eta_earliest).getTime())) : null;
  const latest = moving.length ? Math.max(...moving.map((s) => new Date(s.eta!.eta_latest).getTime())) : null;
  const late = moving.some((s) => s.eta!.is_late);

  return (
    <div>
      <Link to="/customer/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand-700">
        <ArrowLeft className="size-4" /> All orders
      </Link>

      {/* Header / ETA */}
      <section className="relative overflow-hidden rounded-panel border border-stone-200/80 bg-white shadow-card">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[1.9rem] font-bold tracking-[-0.03em] text-ink">Order #{o.order_id}</h1>
              <StatusBadge status={o.status} />
            </div>
            <p className="mt-1 text-sm text-ink-soft">
              {dateTime(o.order_date)} · {o.number_of_suborders} business{o.number_of_suborders === 1 ? '' : 'es'} · {o.zone_name}
            </p>
            {earliest && latest && (
              <div className="mt-4 inline-flex flex-col rounded-xl border border-brand-100 bg-gradient-to-r from-brand-50 to-mint-50 px-4 py-3">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-700">Estimated arrival</span>
                {late ? (
                  <span className="font-display text-2xl font-bold text-ink">Running late</span>
                ) : (
                  <span className="font-display text-2xl font-bold text-ink tabular">
                    {Math.max(1, minutesFromNow(new Date(earliest).toISOString()))}–{Math.max(2, minutesFromNow(new Date(latest).toISOString()))} min
                  </span>
                )}
                <span className="text-xs text-ink-soft">
                  {late ? `Expected by ${clock(new Date(latest).toISOString())}. ` : `Around ${clock(new Date(earliest).toISOString())} – ${clock(new Date(latest).toISOString())}. `}
                  Based on each business’s expected delivery time and {o.zone_name}’s real delivery times.
                </span>
              </div>
            )}
          </div>
          <div className="hidden shrink-0 sm:block">
            <Mascot pose={o.status === 'Delivered' ? 'confident' : o.status === 'Cancelled' ? 'sad' : moving.length ? 'delivery' : 'package'} size={o.status === 'Placed' || o.status === 'In Progress' ? 200 : 120} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-stone-100 bg-stone-50/60 px-5 py-3 text-sm sm:px-7">
          <span>
            Total <b className="text-ink tabular">{money(o.total_amount)}</b>
          </span>
          {o.discount_amount > 0 && <span className="font-semibold text-teal-700">Voucher −{money(o.discount_amount)}</span>}
          <span>Paid by {o.payment_method}</span>
          {o.refunded_amount > 0 && <span className="font-semibold text-teal-700">Refunded {money(o.refunded_amount)}</span>}
          <div className="ml-auto flex gap-2">
            {o.cancel?.can_cancel && (
              <Button variant="outline" size="sm" icon={<XCircle className="size-4" />} onClick={() => setCancelOpen(true)}>
                Cancel order
              </Button>
            )}
            <Button variant="soft" size="sm" icon={<RotateCcw className="size-4" />} onClick={() => setReorderOpen(true)}>
              Reorder
            </Button>
          </div>
        </div>
      </section>

      {/* Parts */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {o.suborders.map((s) => (
          <SubOrderCard key={s.suborder_id} s={s} orderDate={o.order_date} />
        ))}
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onCancel={() => setCancelOpen(false)}
        onConfirm={() => cancel.mutate(undefined)}
        loading={cancel.isPending}
        title={`Cancel order #${o.order_id}?`}
        consequence={
          o.cancel && o.cancel.refund_to === 'Wallet' ? (
            <>
              All parts that are not picked up yet will be cancelled and <b className="text-ink">{money(o.cancel.refund_amount)}</b> will be refunded to your wallet. This cannot be undone.
            </>
          ) : (
            <>All parts that are not picked up yet will be cancelled. You paid with cash, so nothing needs to be refunded. This cannot be undone.</>
          )
        }
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
      />
      <ReorderDialog open={reorderOpen} onClose={() => setReorderOpen(false)} order={o} />
    </div>
  );
}

/* ------------------------------------------------------------------ part of an order */

function SubOrderCard({ s, orderDate }: { s: SubOrder; orderDate: string }) {
  const [fb, setFb] = useState(false);
  const [rate, setRate] = useState(false);
  const cancelled = s.status === 'Cancelled';
  const steps = [
    { label: 'Order placed', at: orderDate, done: true },
    { label: s.rider_name ? `Rider assigned · ${s.rider_name}` : 'Rider assigned', at: s.assigned_at, done: !!s.assigned_at && !cancelled },
    { label: 'Picked up', at: s.picked_up_at, done: !!s.picked_up_at },
    { label: 'Delivered', at: s.delivered_at, done: !!s.delivered_at },
  ];
  const current = cancelled ? -1 : steps.findIndex((x) => !x.done);

  return (
    <section className="rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
      <header className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Store className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-bold text-ink">{s.business_name}</h2>
          <p className="text-xs text-stone-500 tabular">
            {money(s.total_price)} + {money(s.delivery_fee)} delivery
          </p>
        </div>
        <StatusBadge status={s.status} />
      </header>

      {cancelled ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-sm font-semibold text-stone-600">
          <XCircle className="size-4" /> This part was cancelled.
        </p>
      ) : (
        <ol className="relative mt-5 space-y-4 pl-1">
          {steps.map((st, i) => {
            const isCurrent = i === current;
            return (
              <li key={st.label} className="relative flex gap-3">
                {i < steps.length - 1 && (
                  <span className="absolute left-[0.9rem] top-8 h-[calc(100%-0.5rem)] w-0.5 overflow-hidden rounded bg-stone-200" aria-hidden>
                    <motion.span
                      className="block w-full bg-gradient-to-b from-mint-400 to-brand-500"
                      initial={{ height: 0 }}
                      animate={{ height: steps[i + 1].done ? '100%' : '0%' }}
                      transition={{ duration: 0.6, delay: i * 0.15 }}
                    />
                  </span>
                )}
                <span
                  className={cn(
                    'relative z-10 grid size-[1.85rem] shrink-0 place-items-center rounded-full border-2',
                    st.done ? 'border-mint-500 bg-mint-500 text-white' : isCurrent ? 'border-brand-500 bg-white text-brand-600' : 'border-stone-200 bg-white text-stone-300',
                  )}
                >
                  {st.done ? <Check className="size-4" strokeWidth={3} /> : isCurrent ? <span className="size-2.5 animate-pulse rounded-full bg-brand-500" /> : <span className="size-2 rounded-full bg-current" />}
                  {isCurrent && <span className="absolute inset-0 animate-ping rounded-full border-2 border-brand-400 opacity-60" aria-hidden />}
                </span>
                <div className="pt-0.5">
                  <p className={cn('text-sm font-semibold', st.done || isCurrent ? 'text-ink' : 'text-stone-400')}>{st.label}</p>
                  <p className="text-xs text-stone-500">{st.at && st.done ? dateTime(st.at) : isCurrent ? 'In progress' : ''}</p>
                </div>
                {isCurrent && st.label.startsWith('Delivered') && (
                  <Bike className="ml-auto size-5 animate-bounce text-brand-500" aria-hidden />
                )}
              </li>
            );
          })}
        </ol>
      )}

      {s.eta && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50/70 px-3 py-2 text-xs text-ink-soft">
          <Clock className="size-4 text-brand-600" aria-hidden />
          {s.eta.is_late ? `Expected by ${clock(s.eta.eta_latest)}` : `Arrives ${clock(s.eta.eta_earliest)} – ${clock(s.eta.eta_latest)}`} · business estimate{' '}
          {s.expected_delivery_time} min{s.eta.zone_avg_ride_time !== null ? `, zone average ride ${Math.round(s.eta.zone_avg_ride_time)} min` : ''}
        </p>
      )}

      <ul className="mt-4 space-y-1 border-t border-stone-100 pt-3 text-sm">
        {s.items.map((it) => (
          <li key={it.product_id} className="flex justify-between gap-3 text-ink-soft">
            <span className="truncate">
              {it.quantity}× {it.product_name}
              {it.notes && <span className="text-stone-400"> · “{it.notes}”</span>}
            </span>
            <span className="shrink-0 tabular">{money(it.line_total)}</span>
          </li>
        ))}
      </ul>

      {s.status === 'Delivered' && (
        <div className="mt-4 flex flex-wrap gap-2">
          {s.has_feedback ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-success-soft px-2.5 py-1 text-xs font-bold text-green-700">
              <Check className="size-3.5" /> Feedback sent
            </span>
          ) : (
            <Button size="sm" variant="soft" icon={<MessageSquarePlus className="size-4" />} onClick={() => setFb(true)}>
              Leave feedback
            </Button>
          )}
          {s.rider_rating ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-sun-50 px-2.5 py-1 text-xs font-bold text-sun-700">
              <Star className="size-3.5 fill-star text-star" /> You rated the rider {s.rider_rating}
            </span>
          ) : (
            s.delivery_id && (
              <Button size="sm" variant="outline" icon={<Star className="size-4" />} onClick={() => setRate(true)}>
                Rate rider
              </Button>
            )
          )}
        </div>
      )}
      <FeedbackDialog open={fb} onClose={() => setFb(false)} s={s} />
      <RateRiderDialog open={rate} onClose={() => setRate(false)} s={s} />
    </section>
  );
}

function FeedbackDialog({ open, onClose, s }: { open: boolean; onClose: () => void; s: SubOrder }) {
  const [rating, setRating] = useState(0);
  const [headline, setHeadline] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const send = useCustomerAction(() => api.post(`/customer/suborders/${s.suborder_id}/feedback`, { headline, description, rating }), { onSuccess: onClose });
  return (
    <Modal open={open} onClose={onClose} title={`How was ${s.business_name}?`} description="Your feedback helps other customers and the business.">
      <div className="flex justify-center">
        <StarInput value={rating} onChange={setRating} label="Rating" />
      </div>
      <div className="mt-4 space-y-4">
        <Input label="Headline" requiredMark value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={100} placeholder="e.g. Hot and tasty" error={err ?? undefined} />
        <div>
          <label className="text-[0.82rem] font-semibold text-ink" htmlFor="fb-desc">
            Details <span className="font-normal text-stone-500">(optional)</span>
          </label>
          <textarea id="fb-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} className="mt-1.5 w-full rounded-field border border-stone-200 p-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" />
        </div>
      </div>
      <Button
        full
        className="mt-5"
        loading={send.isPending}
        onClick={() => {
          if (!rating) return setErr('Choose a rating from 1 to 5 stars.');
          if (!headline.trim()) return setErr('Write a short headline.');
          setErr(null);
          send.mutate(undefined);
        }}
      >
        Send feedback
      </Button>
    </Modal>
  );
}

function RateRiderDialog({ open, onClose, s }: { open: boolean; onClose: () => void; s: SubOrder }) {
  const [rating, setRating] = useState(0);
  const send = useCustomerAction(() => api.post(`/customer/suborders/${s.suborder_id}/rate-rider`, { rating }), { onSuccess: onClose });
  return (
    <Modal open={open} onClose={onClose} title={`Rate ${s.rider_name ?? 'your rider'}`} description={`For your delivery from ${s.business_name}.`} size="sm">
      <div className="flex flex-col items-center gap-3">
        <Mascot pose="delivery" size={150} />
        <StarInput value={rating} onChange={setRating} label="Rider rating" />
      </div>
      <Button full className="mt-5" disabled={!rating} loading={send.isPending} onClick={() => send.mutate(undefined)}>
        Send rating
      </Button>
    </Modal>
  );
}

function ReorderDialog({ open, onClose, order }: { open: boolean; onClose: () => void; order: OrderDetail }) {
  const { data: addresses } = useAddresses();
  const [addr, setAddr] = useState<number | null>(null);
  const ui = useCartUI();
  const navigate = useNavigate();
  const go = useCustomerAction((v: { address_id: number }) => api.post(`/customer/orders/${order.order_id}/reorder`, v), {
    onSuccess: () => {
      onClose();
      navigate('/customer');
      ui.open();
    },
  });
  return (
    <Modal open={open} onClose={onClose} title={`Reorder #${order.order_id}`} description={`Available items are copied into a new cart for the address you pick. It must be in ${order.zone_name}.`}>
      <div className="space-y-2">
        {(addresses ?? []).map((a) => (
          <button
            key={a.address_id}
            onClick={() => setAddr(a.address_id)}
            className={cn(
              'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors',
              addr === a.address_id ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-stone-200 hover:border-brand-300',
            )}
          >
            <MapPin className="size-5 shrink-0 fill-coral-400 text-white" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-ink">{a.description}</span>
              <span className="text-xs text-stone-500">{a.zone_name}</span>
            </span>
            {a.zone_name !== order.zone_name && <span className="rounded bg-sun-50 px-1.5 py-0.5 text-[0.68rem] font-bold text-sun-700">Other zone</span>}
          </button>
        ))}
      </div>
      <Button full className="mt-5" disabled={!addr} loading={go.isPending} onClick={() => addr && go.mutate({ address_id: addr })}>
        Copy to a new cart
      </Button>
    </Modal>
  );
}
