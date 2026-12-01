// Customer home in a dense marketplace layout (category rail + promo carousel + account card,
// then colourful "floors"). Every number and name shown comes from the database.
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  History,
  MapPin,
  Package,
  Search,
  Sparkles,

  Store,
  Ticket,
  User,
  Wallet,
} from 'lucide-react';
import type { BusinessCardRow, ProductRow, Voucher } from '@deligo/shared';
import { artFor } from '@/brand/art';
import { Photo } from '@/brand/Photo';
import { Mascot } from '@/brand/Mascot';
import { NightBackdrop } from '@/brand/DeliveryNetwork';
import { money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { BusinessCard, BusinessCardSkeleton } from '@/components/market/Market';
import { Skeleton } from '@/components/ui/Surface';
import { ErrorState } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';
import { useHome, useVouchers } from '@/features/customer/api';
import { FavoriteHeart, ProductCard, StatusBadge, dateTime } from '@/features/customer/ui';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function BusinessGrid({ list, dense }: { list: BusinessCardRow[]; dense?: boolean }) {
  const navigate = useNavigate();
  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3', dense ? 'lg:grid-cols-5' : 'lg:grid-cols-4')}>
      {list.map((b) => (
        <BusinessCard
          key={b.business_id}
          b={b}
          onOpen={() => navigate(`/customer/business/${b.business_id}`)}
          heart={<FavoriteHeart type="Business" id={b.business_id} initial={!!b.is_favorite} label={b.business_name} />}
          footer={
            b.same_zone === false ? (
              <p className="mt-2 inline-flex rounded-md bg-sun-50 px-2 py-0.5 text-[0.72rem] font-bold text-sun-700">Outside your zone</p>
            ) : undefined
          }
        />
      ))}
    </div>
  );
}

const voucherText = (v: Voucher) => (v.is_percentage ? `${v.amount}% off` : `${money(v.amount)} off`);
const exploreCat = (c: string) => `/customer/explore?category=${encodeURIComponent(c)}`;

export default function CustomerHomePage() {
  const { data, isPending, isError, error, refetch } = useHome();
  const vouchers = useVouchers();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/customer/explore${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  const deals = useMemo(() => {
    const seen = new Set<number>();
    return [...(data?.recommended ?? []), ...(data?.favoriteProducts ?? [])]
      .filter((p) => p.price > p.final_price && !seen.has(p.product_id) && seen.add(p.product_id))
      .sort((a, b) => (b.price - b.final_price) / b.price - (a.price - a.final_price) / a.price);
  }, [data]);

  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  const prof = data?.profile;
  const cats = data?.categories ?? [];
  const myVouchers = vouchers.data ?? [];

  return (
    <div>
      {/* ---------- Galaxy band: search + three-column marketplace head ---------- */}
      <section className="relative left-1/2 -mt-[5.5rem] w-screen -translate-x-1/2 overflow-hidden bg-[#120B33] pb-8 pt-[6.25rem] text-white">
        <NightBackdrop className="absolute inset-0" density={1.1} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#2a1670]/60" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          {/* search row */}
          <div className="flex items-center gap-4">
            <Mascot pose="welcome" size={64} className="hidden shrink-0 sm:block" />
            <div className="min-w-0 flex-1">
              <form
                onSubmit={search}
                role="search"
                className="flex items-center gap-2 rounded-full bg-white p-1 pl-4 text-ink ring-[3px] ring-brand-400 focus-within:ring-mint-400"
              >
                <Search className="size-5 text-brand-500" aria-hidden />
                <label htmlFor="home-search" className="sr-only">
                  Search businesses in your zone
                </label>
                <input
                  id="home-search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search pizza, sushi, vitamins, pharmacies…"
                  className="min-w-0 flex-1 bg-transparent py-2 text-[0.95rem] placeholder:text-stone-400 focus:outline-none"
                />
                <Button type="submit" size="md" className="h-10 rounded-full px-6">
                  Search
                </Button>
              </form>
              <div className="mt-2 flex gap-x-3 gap-y-1 overflow-hidden whitespace-nowrap pl-4 text-xs">
                <span className="font-bold text-coral-300">Hot:</span>
                {cats.slice(0, 9).map((c) => (
                  <Link key={c.category} to={exploreCat(c.category)} className="text-white/70 hover:text-white">
                    {c.category}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* three columns */}
          <div className="mt-5 grid gap-4 lg:grid-cols-[13rem_1fr_17rem]">
            {/* category rail */}
            <nav aria-label="Categories" className="hidden rounded-2xl bg-white/95 p-2 text-ink shadow-lift lg:block">
              <p className="flex items-center gap-1.5 px-2 pb-1.5 pt-1 text-xs font-extrabold uppercase tracking-wider text-brand-700">
                <Sparkles className="size-3.5" /> Categories
              </p>
              {isPending
                ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="mx-2 my-2 h-6" />)
                : cats.slice(0, 9).map((c) => (
                    <Link
                      key={c.category}
                      to={exploreCat(c.category)}
                      className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold transition-colors hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Photo art={artFor(c.category)} className="size-7 shrink-0 rounded-md" emojiClassName="text-base" />
                      <span className="min-w-0 flex-1 truncate">{c.category}</span>
                      <span className="text-[0.68rem] text-stone-400">{c.business_count}</span>
                      <ChevronRight className="size-3.5 text-stone-300 group-hover:text-brand-500" aria-hidden />
                    </Link>
                  ))}
            </nav>

            {/* promo carousel */}
            <PromoCarousel loading={isPending} vouchers={myVouchers} nearby={data?.nearby ?? []} deals={deals} zone={prof?.active_zone ?? null} />

            {/* account card */}
            <aside className="hidden flex-col rounded-2xl bg-white/95 p-4 text-ink shadow-lift md:flex">
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-coral-500 text-lg font-bold text-white">
                  {prof?.customer_name?.[0] ?? <User className="size-5" />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-stone-500">{greeting()},</p>
                  {isPending ? <Skeleton className="h-5 w-28" /> : <p className="truncate font-display text-lg font-bold">{prof!.customer_name.split(' ')[0]} 👋</p>}
                </div>
              </div>
              <Link to="/customer/profile" className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-100">
                <MapPin className="size-4 shrink-0 fill-coral-500 text-white" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{prof?.active_address ? `${prof.active_address} · ${prof.active_zone}` : 'Add a delivery address'}</span>
                <ChevronRight className="size-3.5" aria-hidden />
              </Link>
              <div className="mt-3 grid grid-cols-3 gap-1 text-center">
                <Stat label="Wallet" value={money(prof?.wallet_balance)} icon={<Wallet className="size-4 text-teal-600" />} to="/customer/profile" />
                <Stat label="Active" value={String(data?.activeOrders.length ?? 0)} icon={<Package className="size-4 text-brand-600" />} to="/customer/orders" />
                <Stat label="Vouchers" value={String(myVouchers.length)} icon={<Ticket className="size-4 text-coral-500" />} to="/customer/checkout" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-stone-100 pt-3 text-[0.72rem] font-bold">
                <Quick to="/customer/orders" icon={<History className="size-4" />} label="Orders" tone="bg-sky-50 text-sky-700" />
                <Quick to="/customer/favorites" icon={<Heart className="size-4" />} label="Favorites" tone="bg-coral-50 text-coral-600" />
                <Quick to="/customer/explore" icon={<Store className="size-4" />} label="Explore" tone="bg-mint-50 text-teal-700" />
              </div>
              <div className="mt-auto flex items-end justify-between pt-3">
                <p className="text-xs font-semibold text-stone-500">
                  {data?.activeOrders.length ? 'GoGo is on the way!' : 'Ready when you are.'}
                </p>
                <Mascot pose={data?.activeOrders.length ? 'delivery' : 'confident'} size={data?.activeOrders.length ? 110 : 74} />
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* ---------- No address yet ---------- */}
      {prof && !prof.active_address_id && (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl bg-white p-5 text-center shadow-card sm:flex-row sm:text-left">
          <Mascot pose="curious" size={70} />
          <div className="flex-1">
            <p className="font-display text-lg font-bold text-ink">Where should we deliver?</p>
            <p className="text-sm text-ink-soft">Add an address so we can show the businesses that deliver to your zone.</p>
          </div>
          <Button onClick={() => navigate('/customer/profile')}>Add address</Button>
        </div>
      )}

      {/* ---------- Active orders ticker ---------- */}
      {!!data?.activeOrders.length && (
        <div className={cn("mt-5 grid gap-3", data.activeOrders.length > 1 && "md:grid-cols-2")}>
          {data.activeOrders.slice(0, 2).map((o) => (
            <Link
              key={o.order_id}
              to={`/customer/orders/${o.order_id}`}
              className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-800 p-3 pr-4 text-white shadow-brand"
            >
              <Mascot pose="delivery" size={84} />
              <div className="min-w-0 flex-1">
                <p className="text-[0.7rem] font-bold uppercase tracking-wider text-mint-300">Order #{o.order_id} · {o.status}</p>
                <p className="truncate font-bold">{o.businesses.join(' + ')}</p>
              </div>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold group-hover:bg-white/25">Track →</span>
            </Link>
          ))}
        </div>
      )}

      {/* ---------- Category icon wall ---------- */}
      <div className="mt-5 rounded-2xl bg-white p-3 shadow-card sm:p-4">
        <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-10">
          {isPending
            ? Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="mx-auto size-14 rounded-2xl" />)
            : cats.map((c, i) => (
                <motion.button
                  key={c.category}
                  type="button"
                  whileHover={{ y: -3 }}
                  onClick={() => navigate(exploreCat(c.category))}
                  className="group flex flex-col items-center gap-1"
                >
                  <span className={cn('rounded-2xl p-0.5', RINGS[i % RINGS.length])}>
                    <Photo art={artFor(c.category)} className="size-12 rounded-[0.85rem] ring-2 ring-white sm:size-14" imgClassName="group-hover:scale-110" emojiClassName="text-2xl" />
                  </span>
                  <span className="line-clamp-1 text-center text-[0.74rem] font-semibold text-ink">{c.category}</span>
                  <span className="-mt-1 text-[0.62rem] text-stone-400">{c.product_count} items</span>
                </motion.button>
              ))}
        </div>
      </div>

      {/* ---------- Deals + vouchers row ---------- */}
      {(deals.length > 0 || myVouchers.length > 0) && (
        <div className={cn("mt-5 grid items-start gap-4", deals.length >= 4 ? "lg:grid-cols-[1fr_20rem]" : "lg:grid-cols-[auto_1fr]")}>
          {deals.length > 0 ? (
            <Floor
              title="Deals for you"
              sub="Discounts set by the businesses"
              icon={<Flame className="size-5" />}
              tone="from-coral-500 via-coral-400 to-sun-400"
            >
              <div className="flex gap-2.5 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
                {deals.slice(0, 4).map((p) => (
                  <div key={p.product_id} className="w-40 shrink-0 sm:w-44"><ProductCard p={p} showBusiness tile /></div>
                ))}
              </div>
            </Floor>
          ) : (
            <div />
          )}
          {myVouchers.length > 0 && (
            <Floor title="Your vouchers" sub="Apply them at checkout" icon={<Ticket className="size-5" />} tone="from-brand-600 via-brand-500 to-sky-500">
              <div className={cn("grid gap-2", deals.length < 4 && "sm:grid-cols-2")}>
                {myVouchers.slice(0, 4).map((v) => (
                  <div key={v.voucher_id} className="relative flex items-stretch overflow-hidden rounded-xl border border-coral-300 bg-gradient-to-r from-coral-50 to-sun-50">
                    <div className="grid w-24 shrink-0 place-items-center border-r-2 border-dashed border-coral-300 px-2 text-center font-display text-base font-extrabold leading-tight text-coral-600">
                      {voucherText(v)}
                    </div>
                    <div className="min-w-0 flex-1 px-3 py-2">
                      <p className="font-mono text-sm font-bold text-ink">{v.promo_code}</p>
                      <p className="flex items-center gap-1 text-[0.7rem] text-stone-500">
                        <Clock className="size-3" /> Until {dateTime(v.expiry_date).split(',')[0]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Floor>
          )}
        </div>
      )}

      {/* ---------- Businesses in your zone ---------- */}
      <Floor
        className="mt-5"
        title={`Popular in ${prof?.active_zone ?? 'your zone'}`}
        sub="Open now first, then the best rated"
        icon={<Store className="size-5" />}
        tone="from-teal-500 via-mint-400 to-sky-400"
        action={<FloorLink to="/customer/explore">All businesses</FloorLink>}
      >
        {isPending ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <BusinessCardSkeleton key={i} />)}</div>
        ) : data!.nearby.length ? (
          <BusinessGrid list={data!.nearby.slice(0, 10)} dense />
        ) : (
          <Empty pose="curious" text="No businesses deliver to this zone yet. Try another address." />
        )}
      </Floor>

      {/* ---------- Order again ---------- */}
      {!!data?.recentOrders.length && (
        <Floor
          className="mt-5"
          title="Order again"
          sub="Your recent orders"
          icon={<History className="size-5" />}
          tone="from-sky-500 via-brand-400 to-brand-600"
          action={<FloorLink to="/customer/orders">All orders</FloorLink>}
        >
          <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 [&::-webkit-scrollbar]:hidden">
            {data.recentOrders.map((o) => (
              <Link
                key={o.order_id}
                to={`/customer/orders/${o.order_id}`}
                className="group w-60 shrink-0 rounded-xl border border-stone-200 bg-white p-3 transition-shadow hover:shadow-lift"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.7rem] font-semibold text-stone-500">{dateTime(o.order_date)}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-1.5 truncate text-sm font-bold text-ink">{o.businesses.join(', ')}</p>
                <p className="truncate text-xs text-stone-500">{o.items.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}</p>
                <p className="mt-2 flex items-center justify-between text-xs">
                  <span className="font-bold text-coral-600 tabular">{money(o.total_amount)}</span>
                  <span className="font-bold text-brand-700">Reorder →</span>
                </p>
              </Link>
            ))}
          </div>
        </Floor>
      )}

      {/* ---------- Guess you like (product wall) ---------- */}
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-center gap-3">
          <span className="h-px w-12 bg-gradient-to-r from-transparent to-brand-400" />
          <h2 className="flex items-center gap-2 font-display text-[1.45rem] font-bold tracking-[-0.02em] text-ink">
            <Sparkles className="size-5 text-coral-500" /> Picked for you
          </h2>
          <span className="h-px w-12 bg-gradient-to-l from-transparent to-brand-400" />
        </div>
        {isPending ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />)}
          </div>
        ) : data!.recommended.length || data!.favoriteProducts.length ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {uniq([...data!.recommended, ...data!.favoriteProducts]).map((p) => (
              <ProductCard key={p.product_id} p={p} showBusiness tile />
            ))}
          </div>
        ) : (
          <Empty pose="excited" text="Order a few things and GoGo will pick products from the categories you love." />
        )}
      </section>
    </div>
  );
}

const RINGS = [
  'bg-gradient-to-br from-brand-400 to-brand-600',
  'bg-gradient-to-br from-coral-400 to-sun-400',
  'bg-gradient-to-br from-teal-400 to-sky-400',
  'bg-gradient-to-br from-sun-400 to-coral-400',
  'bg-gradient-to-br from-sky-400 to-brand-500',
];

function uniq(list: ProductRow[]) {
  const seen = new Set<number>();
  return list.filter((p) => !seen.has(p.product_id) && seen.add(p.product_id));
}

/* ------------------------------------------------------------------ promo carousel */

type Slide = { key: string; kicker: string; title: string; text: string; cta: string; to: string; tone: string; art?: ReturnType<typeof artFor>; pose: 'celebrate' | 'excited' | 'delivery' | 'confident' };

function PromoCarousel({ loading, vouchers, nearby, deals, zone }: { loading: boolean; vouchers: Voucher[]; nearby: BusinessCardRow[]; deals: ProductRow[]; zone: string | null }) {
  const slides = useMemo<Slide[]>(() => {
    const s: Slide[] = [];
    const v = vouchers[0];
    if (v)
      s.push({
        key: 'v',
        kicker: 'Your voucher',
        title: `${voucherText(v)} with ${v.promo_code}`,
        text: `Apply it at checkout before ${dateTime(v.expiry_date).split(',')[0]}.`,
        cta: 'Start shopping',
        to: '/customer/explore',
        tone: 'from-coral-500 via-coral-400 to-sun-400',
        pose: 'celebrate',
      });
    const top = [...nearby].filter((b) => b.avg_rating !== null).sort((a, b) => (b.avg_rating ?? 0) - (a.avg_rating ?? 0))[0];
    if (top)
      s.push({
        key: 'b',
        kicker: `Top rated in ${zone ?? 'your zone'}`,
        title: top.business_name,
        text: `★ ${top.avg_rating!.toFixed(1)} from ${top.ratings_count} ratings · about ${top.expected_delivery_time} min`,
        cta: 'Order now',
        to: `/customer/business/${top.business_id}`,
        tone: 'from-brand-700 via-brand-600 to-brand-400',
        art: artFor(top.food_category, top.cuisine_type, top.pharmacy_type && 'pharmacy', top.business_type),
        pose: 'confident',
      });
    const d = deals[0];
    if (d)
      s.push({
        key: 'd',
        kicker: 'Biggest discount for you',
        title: d.product_name,
        text: `${money(d.final_price)} instead of ${money(d.price)} at ${d.business_name}`,
        cta: 'See the deal',
        to: `/customer/business/${d.business_id}`,
        tone: 'from-teal-600 via-teal-500 to-sky-400',
        art: artFor(d.category),
        pose: 'excited',
      });
    s.push({
      key: 'z',
      kicker: 'DeliGo',
      title: 'Local businesses, delivered fast',
      text: `${nearby.length} business${nearby.length === 1 ? '' : 'es'} deliver to ${zone ?? 'your zone'}. Track every part of your order live.`,
      cta: 'Explore',
      to: '/customer/explore',
      tone: 'from-[#2a1670] via-brand-700 to-coral-500',
      pose: 'delivery',
    });
    return s;
  }, [vouchers, nearby, deals, zone]);

  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [paused, slides.length]);
  const cur = slides[i % slides.length];

  if (loading) return <Skeleton className="h-64 rounded-2xl bg-white/10 lg:h-auto" />;

  return (
    <div
      className="relative min-h-64 overflow-hidden rounded-2xl shadow-lift"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={cur.key}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.45 }}
          className={cn('absolute inset-0 bg-gradient-to-br', cur.tone)}
        >
          {cur.art && (
            <div className="absolute inset-y-0 right-0 w-1/2 [mask-image:linear-gradient(to_left,black_55%,transparent)]">
              <Photo art={cur.art} className="size-full" emojiClassName="text-8xl" />
            </div>
          )}
          <span className="absolute -left-10 -top-10 size-40 rounded-full bg-white/15 blur-2xl" aria-hidden />
          <div className="relative flex h-full flex-col justify-center p-6 pr-36 sm:p-8 sm:pr-48">
            <span className="w-fit rounded-full bg-white/20 px-2.5 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-wider">{cur.kicker}</span>
            <h2 className="mt-2 font-display text-[1.7rem] font-extrabold leading-tight tracking-[-0.02em] drop-shadow sm:text-[2.2rem]">{cur.title}</h2>
            <p className="mt-1 max-w-md text-sm text-white/85">{cur.text}</p>
            <Link to={cur.to} className="mt-4 w-fit rounded-full bg-white px-5 py-2 text-sm font-extrabold text-brand-700 shadow-soft transition-transform hover:-translate-y-0.5">
              {cur.cta} →
            </Link>
          </div>
          <div className="absolute bottom-2 right-3">
            <Mascot pose={cur.pose} size={cur.pose === 'delivery' ? 170 : 130} />
          </div>
        </motion.div>
      </AnimatePresence>
      {slides.length > 1 && (
        <>
          <button onClick={() => setI((x) => (x - 1 + slides.length) % slides.length)} className="absolute left-2 top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/20 text-white hover:bg-black/35" aria-label="Previous slide">
            <ChevronLeft className="size-4" />
          </button>
          <button onClick={() => setI((x) => (x + 1) % slides.length)} className="absolute right-2 top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/20 text-white hover:bg-black/35" aria-label="Next slide">
            <ChevronRight className="size-4" />
          </button>
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {slides.map((s, n) => (
              <button
                key={s.key}
                onClick={() => setI(n)}
                className={cn('h-1.5 rounded-full transition-all', n === i % slides.length ? 'w-6 bg-white' : 'w-1.5 bg-white/50')}
                aria-label={`Slide ${n + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ small pieces */

function Floor({ title, sub, icon, tone, action, children, className }: { title: string; sub?: string; icon: ReactNode; tone: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('overflow-hidden rounded-2xl bg-white shadow-card', className)}>
      <header className={cn('flex items-center gap-2 bg-gradient-to-r px-4 py-2.5 text-white', tone)}>
        <span className="grid size-8 place-items-center rounded-full bg-white/20">{icon}</span>
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em]">{title}</h2>
        {sub && <span className="hidden text-xs font-semibold text-white/80 sm:inline">· {sub}</span>}
        <span className="ml-auto">{action}</span>
      </header>
      <div className="p-3 sm:p-4">{children}</div>
    </section>
  );
}

function FloorLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-0.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold hover:bg-white/30">
      {children} <ChevronRight className="size-3.5" />
    </Link>
  );
}

function Stat({ label, value, icon, to }: { label: string; value: string; icon: ReactNode; to: string }) {
  return (
    <Link to={to} className="rounded-lg px-1 py-1.5 hover:bg-stone-50">
      <span className="mx-auto mb-0.5 block w-fit">{icon}</span>
      <span className="block truncate text-sm font-extrabold tabular">{value}</span>
      <span className="text-[0.66rem] font-semibold text-stone-500">{label}</span>
    </Link>
  );
}

function Quick({ to, icon, label, tone }: { to: string; icon: ReactNode; label: string; tone: string }) {
  return (
    <Link to={to} className={cn('flex flex-col items-center gap-1 rounded-lg py-2 transition-transform hover:-translate-y-0.5', tone)}>
      {icon}
      {label}
    </Link>
  );
}

function Empty({ text, pose }: { text: string; pose: 'curious' | 'excited' | 'sleepy' }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-dashed border-stone-300 bg-white/70 p-5">
      <Mascot pose={pose} size={70} />
      <p className="text-sm text-ink-soft">{text}</p>
    </div>
  );
}


