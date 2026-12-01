import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, MapPin, ShoppingBag, Store, Trash2, X } from 'lucide-react';
import { artFor } from '@/brand/art';
import { Mascot } from '@/brand/Mascot';
import { api, money } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Surface';
import { useCart, useCartUI, useCustomerAction } from './api';
import { Stepper } from './ui';

export function CartButton() {
  const ui = useCartUI();
  const { data } = useCart();
  const count = (data?.items ?? []).reduce((n, i) => n + i.quantity, 0);
  const [react, setReact] = useState(false);
  useEffect(() => {
    if (!ui.bump) return;
    setReact(true);
    const t = setTimeout(() => setReact(false), 1400);
    return () => clearTimeout(t);
  }, [ui.bump]);
  return (
    <div className="relative">
      <motion.button
        key={ui.bump}
        type="button"
        onClick={ui.open}
        initial={ui.bump ? { scale: 1 } : false}
        animate={ui.bump ? { scale: [1, 1.18, 0.95, 1] } : undefined}
        transition={{ duration: 0.45 }}
        className="relative grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-brand-50"
        aria-label={`Open cart, ${count} item${count === 1 ? '' : 's'}`}
      >
        <ShoppingBag className="size-5" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-gradient-to-br from-coral-400 to-coral-600 px-1 text-[0.68rem] font-bold text-white ring-2 ring-white">
            {count}
          </span>
        )}
      </motion.button>
      {/* Gogo pops up briefly when something is added to the cart */}
      <AnimatePresence>
        {react && (
          <motion.div
            className="pointer-events-none absolute -bottom-16 right-0 z-50"
            initial={{ opacity: 0, y: -10, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
            aria-hidden
          >
            <Mascot pose="package" size={58} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function CartDrawer() {
  const ui = useCartUI();
  const navigate = useNavigate();
  const { data: cart, isPending } = useCart();
  const setQty = useCustomerAction((v: { product_id: number; quantity: number }) => api.patch(`/customer/cart/items/${v.product_id}`, { quantity: v.quantity }), { quiet: true });
  const remove = useCustomerAction((v: { product_id: number }) => api.del(`/customer/cart/items/${v.product_id}`));

  useEffect(() => {
    if (!ui.isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && ui.close();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [ui]);

  const groups = useMemo(() => {
    const by = new Map<number, { name: string; items: NonNullable<typeof cart>['items'] }>();
    for (const it of cart?.items ?? []) {
      if (!by.has(it.business_id)) by.set(it.business_id, { name: it.business_name, items: [] });
      by.get(it.business_id)!.items.push(it);
    }
    return [...by.entries()];
  }, [cart]);
  const unavailable = (cart?.items ?? []).some((i) => !i.is_available);

  return createPortal(
    <AnimatePresence>
      {ui.isOpen && (
        <div className="fixed inset-0 z-[80]">
          <motion.div className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={ui.close} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            className="absolute inset-y-0 right-0 flex w-full flex-col bg-paper shadow-lift sm:max-w-md"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
          >
            <header className="flex items-center gap-3 border-b border-stone-200 bg-white px-5 py-4">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold text-ink">Your cart</h2>
                <p className="flex items-center gap-1 truncate text-xs font-semibold text-stone-500">
                  <MapPin className="size-3.5 fill-coral-400 text-white" aria-hidden />
                  {cart?.address ? `${cart.address} · ${cart.zone}` : 'No active address'}
                </p>
              </div>
              <button onClick={ui.close} className="grid size-9 place-items-center rounded-full text-stone-500 hover:bg-stone-100" aria-label="Close cart">
                <X className="size-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {isPending ? (
                <div className="space-y-3">
                  <Skeleton className="h-20" />
                  <Skeleton className="h-20" />
                </div>
              ) : !cart?.items.length ? (
                <div className="flex flex-col items-center py-14 text-center">
                  <Mascot pose="sleepy" size={120} />
                  <p className="mt-3 font-display text-xl font-bold text-ink">Your cart is empty</p>
                  <p className="mt-1 max-w-xs text-sm text-stone-500">Add something from a business in your zone and it will show up here.</p>
                  <Button
                    className="mt-5"
                    onClick={() => {
                      ui.close();
                      navigate('/customer/explore');
                    }}
                  >
                    Explore businesses
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {unavailable && (
                    <p className="flex gap-2 rounded-xl border border-sun-100 bg-sun-50 p-3 text-xs font-semibold text-sun-700">
                      <AlertTriangle className="size-4 shrink-0" aria-hidden /> Some items are no longer available. Remove them before checking out.
                    </p>
                  )}
                  {groups.map(([bid, g]) => {
                    const sub = cart.businesses.find((b) => b.business_id === bid);
                    return (
                      <section key={bid} className="rounded-card border border-stone-200/80 bg-white">
                        <h3 className="flex items-center gap-2 border-b border-stone-100 px-4 py-2.5 text-sm font-bold text-ink">
                          <Store className="size-4 text-brand-600" aria-hidden /> {g.name}
                        </h3>
                        <ul className="divide-y divide-stone-100">
                          <AnimatePresence initial={false}>
                            {g.items.map((it) => (
                              <motion.li
                                key={it.product_id}
                                layout
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -30, height: 0 }}
                                className="flex items-center gap-3 px-4 py-3"
                              >
                                <span className={`grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-2xl ${artFor(it.category).tint}`} aria-hidden>
                                  {artFor(it.category).emoji}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-ink">{it.product_name}</p>
                                  {it.notes && <p className="truncate text-xs text-stone-500">“{it.notes}”</p>}
                                  {!it.is_available ? (
                                    <p className="text-xs font-bold text-coral-600">Not available</p>
                                  ) : (
                                    <p className="text-xs text-stone-500 tabular">{money(it.unit_price)} each</p>
                                  )}
                                </div>
                                <div className="flex flex-col items-end gap-1.5">
                                  <span className="text-sm font-bold text-ink tabular">{money(it.line_total)}</span>
                                  <div className="flex items-center gap-1">
                                    <Stepper
                                      value={it.quantity}
                                      disabled={setQty.isPending || !it.is_available}
                                      onChange={(q) => setQty.mutate({ product_id: it.product_id, quantity: q })}
                                    />
                                    <button
                                      onClick={() => remove.mutate({ product_id: it.product_id })}
                                      className="grid size-9 place-items-center rounded-lg text-stone-400 hover:bg-coral-50 hover:text-coral-600"
                                      aria-label={`Remove ${it.product_name}`}
                                    >
                                      <Trash2 className="size-4" />
                                    </button>
                                  </div>
                                </div>
                              </motion.li>
                            ))}
                          </AnimatePresence>
                        </ul>
                        {sub && (
                          <p className="flex justify-between border-t border-stone-100 px-4 py-2 text-xs text-stone-500">
                            <span>Subtotal + delivery</span>
                            <span className="font-semibold tabular text-ink-soft">
                              {money(sub.business_subtotal)} + {money(sub.delivery_fee)}
                            </span>
                          </p>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>

            {cart?.quote && cart.items.length > 0 && (
              <footer className="border-t border-stone-200 bg-white px-5 py-4">
                <Receipt quote={cart.quote} />
                <Button
                  full
                  size="lg"
                  className="mt-4"
                  disabled={unavailable}
                  onClick={() => {
                    ui.close();
                    navigate('/customer/checkout');
                  }}
                >
                  Checkout · {money(cart.quote.total)}
                </Button>
              </footer>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** How the total is built - every number comes from h_CartQuote / Calculate_Voucher_Discount. */
export function Receipt({ quote, voucherCode }: { quote: { subtotal: number; delivery_fees: number; business_count: number; voucher_discount: number; total: number }; voucherCode?: string }) {
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between text-ink-soft">
        <dt>Items subtotal</dt>
        <dd className="tabular">{money(quote.subtotal)}</dd>
      </div>
      <div className="flex justify-between text-ink-soft">
        <dt>
          Delivery <span className="text-stone-400">({quote.business_count} business{quote.business_count === 1 ? '' : 'es'})</span>
        </dt>
        <dd className="tabular">{money(quote.delivery_fees)}</dd>
      </div>
      {quote.voucher_discount > 0 && (
        <div className="flex justify-between font-semibold text-teal-700">
          <dt>Voucher{voucherCode ? ` ${voucherCode}` : ''}</dt>
          <dd className="tabular">− {money(quote.voucher_discount)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-dashed border-stone-300 pt-2 text-base font-bold text-ink">
        <dt>Total</dt>
        <motion.dd key={quote.total} initial={{ scale: 1.08, color: '#7C3AED' }} animate={{ scale: 1, color: '#1B1B3A' }} className="tabular">
          {money(quote.total)}
        </motion.dd>
      </div>
    </dl>
  );
}
