import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, Check, CreditCard, MapPin, Store, Ticket, Wallet } from 'lucide-react';
import { PAYMENT_METHODS } from '@deligo/shared';
import { Mascot } from '@/brand/Mascot';
import { api, ApiError, money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { Alert, Skeleton } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useCards, useCart, useCustomerAction, useProfile, useVouchers } from '@/features/customer/api';
import { Receipt } from '@/features/customer/CartDrawer';

type Method = (typeof PAYMENT_METHODS)[number];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [method, setMethod] = useState<Method>('Cash');
  const [cardId, setCardId] = useState<number | null>(null);
  const [voucherId, setVoucherId] = useState<number | null>(null);
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [placed, setPlaced] = useState<number | null>(null);

  const cart = useCart(voucherId);
  const cards = useCards();
  const vouchers = useVouchers();
  const profile = useProfile();
  const usableCards = (cards.data ?? []).filter((c) => !c.is_expired);
  const voucher = vouchers.data?.find((v) => v.voucher_id === voucherId);

  const place = useCustomerAction(
    (v: { payment_method: Method; card_id: number | null; voucher_id: number | null }) => api.post<{ order_id: number }>('/customer/cart/checkout', v),
    {
      quiet: true,
      quietError: true, // the failure is shown inline next to the total instead
      onSuccess: (d) => {
        const id = (d as { order_id: number }).order_id;
        setPlaced(id);
        setTimeout(() => navigate(`/customer/orders/${id}`, { replace: true }), 2200);
      },
    },
  );

  const groups = useMemo(() => {
    const m = new Map<string, { qty: number; name: string }[]>();
    for (const it of cart.data?.items ?? []) {
      if (!m.has(it.business_name)) m.set(it.business_name, []);
      m.get(it.business_name)!.push({ qty: it.quantity, name: it.product_name });
    }
    return [...m.entries()];
  }, [cart.data]);

  if (cart.isError) return <ErrorState error={cart.error} onRetry={() => cart.refetch()} />;
  if (cart.isPending) return <Skeleton className="h-96 rounded-panel" />;
  if (!cart.data.items.length && !placed)
    return (
      <EmptyState
        pose="sleepy"
        title="Your cart is empty"
        message="Add products before checking out."
        action={
          <Link to="/customer/explore" className="font-semibold text-brand-700 underline underline-offset-4">
            Explore businesses
          </Link>
        }
      />
    );

  const submit = () => {
    setFailure(null);
    if (method === 'Card' && !cardId) {
      setFailure(new ApiError(400, { ok: false, title: 'Choose a card', message: 'Pick one of your saved cards, or choose Cash or Wallet.' }));
      return;
    }
    place.mutate(
      { payment_method: method, card_id: method === 'Card' ? cardId : null, voucher_id: voucherId },
      { onError: (e) => setFailure(e instanceof ApiError ? e : null) },
    );
  };

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">Checkout</h1>
      <p className="mt-1 text-ink-soft">Check where it goes, how you pay, and exactly what you will pay.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <Step n={1} title="Delivery address" icon={<MapPin className="size-5" />}>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/60 p-4">
              <div>
                <p className="font-bold text-ink">{cart.data.address}</p>
                <p className="text-sm text-ink-soft">{cart.data.zone}</p>
              </div>
              <Link to="/customer/profile" className="text-sm font-bold text-brand-700 hover:underline">
                Change
              </Link>
            </div>
            <p className="mt-2 text-xs text-stone-500">This cart belongs to your active address. Changing it opens that address’s cart.</p>
          </Step>

          <Step n={2} title="Payment" icon={<CreditCard className="size-5" />}>
            <div className="grid gap-2 sm:grid-cols-3">
              <PayOption active={method === 'Cash'} onClick={() => setMethod('Cash')} icon={<Banknote />} title="Cash" sub="Pay on delivery" />
              <PayOption active={method === 'Card'} onClick={() => setMethod('Card')} icon={<CreditCard />} title="Card" sub={`${usableCards.length} saved`} />
              <PayOption
                active={method === 'Wallet'}
                onClick={() => setMethod('Wallet')}
                icon={<Wallet />}
                title="Wallet"
                sub={profile.data ? `Balance ${money(profile.data.wallet_balance)}` : '…'}
              />
            </div>
            <AnimatePresence>
              {method === 'Card' && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(cards.data ?? []).map((c) => (
                      <button
                        key={c.card_id}
                        disabled={c.is_expired}
                        onClick={() => setCardId(c.card_id)}
                        className={cn(
                          'flex items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:opacity-50',
                          cardId === c.card_id ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-stone-200 bg-white hover:border-brand-300',
                        )}
                      >
                        <span className="grid h-8 w-12 place-items-center rounded-md bg-gradient-to-br from-navy to-brand-700 text-[0.6rem] font-bold text-white">CARD</span>
                        <span className="text-sm">
                          <span className="block font-bold text-ink tabular">•••• {c.last_four_digits}</span>
                          <span className="text-xs text-stone-500">{c.is_expired ? 'Expired' : `Expires ${c.expiration_date.slice(0, 7)}`}</span>
                        </span>
                      </button>
                    ))}
                    <Link to="/customer/profile" className="grid place-items-center rounded-xl border border-dashed border-stone-300 p-3 text-sm font-semibold text-brand-700 hover:border-brand-300">
                      + Add a card
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Step>

          <Step n={3} title="Voucher" icon={<Ticket className="size-5" />}>
            {vouchers.data?.length ? (
              <div className="flex flex-wrap gap-2">
                <VoucherChip active={!voucherId} onClick={() => setVoucherId(null)} code="No voucher" />
                {vouchers.data.map((v) => (
                  <VoucherChip
                    key={v.voucher_id}
                    active={voucherId === v.voucher_id}
                    onClick={() => setVoucherId(v.voucher_id)}
                    code={v.promo_code}
                    sub={v.is_percentage ? `${v.amount}% off` : `${money(v.amount)} off`}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-500">You have no vouchers right now.</p>
            )}
          </Step>

          <Step n={4} title="Review" icon={<Store className="size-5" />}>
            <ul className="space-y-3">
              {groups.map(([name, items]) => (
                <li key={name}>
                  <p className="text-sm font-bold text-ink">{name}</p>
                  <p className="text-sm text-ink-soft">{items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
                </li>
              ))}
            </ul>
          </Step>
        </div>

        {/* Summary */}
        <aside className="self-start lg:sticky lg:top-24">
          <div className="rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
            <h2 className="font-display text-lg font-bold text-ink">What you will pay</h2>
            <ul className="mt-3 space-y-1 border-b border-stone-100 pb-3 text-sm">
              {cart.data.businesses.map((b) => (
                <li key={b.business_id} className="flex justify-between text-ink-soft">
                  <span className="truncate pr-2">{b.business_name}</span>
                  <span className="shrink-0 tabular">
                    {money(b.business_subtotal)} <span className="text-stone-400">+ {money(b.delivery_fee)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3">{cart.data.quote && <Receipt quote={cart.data.quote} voucherCode={voucher?.promo_code} />}</div>
            {failure && (
              <Alert tone="danger" title={failure.failure.title} fix={failure.failure.fix} className="mt-4">
                {failure.failure.message}
              </Alert>
            )}
            <Button full size="lg" className="mt-5" loading={place.isPending} onClick={submit}>
              Place order · {money(cart.data.quote?.total)}
            </Button>
            <p className="mt-2 text-center text-xs text-stone-500">Each business gets its own rider.</p>
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {placed && (
          <motion.div className="fixed inset-0 z-[95] grid place-items-center bg-paper/85 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              className="flex flex-col items-center rounded-panel border border-stone-200 bg-white px-10 py-8 text-center shadow-lift"
            >
              <Mascot pose="celebrate" size={140} />
              <p className="mt-3 font-display text-2xl font-bold text-ink">Order #{placed} placed!</p>
              <p className="mt-1 text-sm text-ink-soft">Riders are being assigned. Taking you to live tracking…</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Step({ n, title, icon, children }: { n: number; title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
      <h2 className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-ink">
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-sm text-white">{n}</span>
        {title}
        <span className="ml-auto text-stone-300">{icon}</span>
      </h2>
      {children}
    </section>
  );
}

function PayOption({ active, onClick, icon, title, sub }: { active: boolean; onClick: () => void; icon: ReactNode; title: string; sub: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'relative flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all',
        active ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-stone-200 bg-white hover:border-brand-300',
      )}
    >
      <span className={cn('grid size-10 place-items-center rounded-lg [&>svg]:size-5', active ? 'bg-brand-600 text-white' : 'bg-stone-100 text-ink-soft')}>{icon}</span>
      <span>
        <span className="block font-bold text-ink">{title}</span>
        <span className="text-xs text-stone-500">{sub}</span>
      </span>
      {active && <Check className="absolute right-3 top-3 size-4 text-brand-600" />}
    </button>
  );
}

function VoucherChip({ active, onClick, code, sub }: { active: boolean; onClick: () => void; code: string; sub?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'relative overflow-hidden rounded-xl border-2 border-dashed px-4 py-2 text-left transition-colors',
        active ? 'border-mint-500 bg-mint-50' : 'border-stone-200 bg-white hover:border-mint-300',
      )}
    >
      <span className="block text-sm font-bold tracking-wide text-ink">{code}</span>
      {sub && <span className="text-xs font-semibold text-teal-700">{sub}</span>}
    </button>
  );
}
