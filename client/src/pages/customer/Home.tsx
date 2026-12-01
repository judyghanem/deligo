import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Heart, History, MapPin, Search, Sparkles, Store, Wallet } from 'lucide-react';
import type { BusinessCardRow } from '@deligo/shared';
import { Mascot } from '@/brand/Mascot';
import { NightBackdrop } from '@/brand/DeliveryNetwork';
import { money } from '@/lib/api';
import { BusinessCard, BusinessCardSkeleton, CategoryTile } from '@/components/market/Market';
import { Skeleton } from '@/components/ui/Surface';
import { ErrorState } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';
import { useHome } from '@/features/customer/api';
import { FavoriteHeart, ProductCard, ProductCardSkeleton, Section, SeeAll, StatusBadge, dateTime } from '@/features/customer/ui';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function BusinessGrid({ list }: { list: BusinessCardRow[] }) {
  const navigate = useNavigate();
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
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

export default function CustomerHomePage() {
  const { data, isPending, isError, error, refetch } = useHome();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/customer/explore${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  };

  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  const prof = data?.profile;

  return (
    <div>
      {/* Hero: edge-to-edge galaxy that starts under the (see-through) header and fades into the page */}
      <section className="relative left-1/2 -mt-[5.5rem] w-screen -translate-x-1/2 overflow-hidden bg-[#120B33] pb-28 pt-[7.5rem] text-white sm:pb-32 sm:pt-[8.5rem]">
        <NightBackdrop className="absolute inset-0" density={1.1} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent via-[#f4f1ff]/40 to-[#f4f1ff]" aria-hidden />
        <div className="relative mx-auto flex max-w-7xl items-center gap-6 px-4 sm:px-6">
          <div className="min-w-0 flex-1">
            {isPending ? (
              <Skeleton className="h-10 w-72 bg-white/10" />
            ) : (
              <h1 className="font-display text-[2.2rem] font-bold leading-tight tracking-[-0.03em] sm:text-[3.2rem]">
                {greeting()}, {prof!.customer_name.split(' ')[0]} <span aria-hidden>👋</span>
              </h1>
            )}
            <p className="mt-1 text-white/65">What are you craving today?</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                to="/customer/profile"
                className="group inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 backdrop-blur transition-colors hover:border-mint-400/60"
              >
                <MapPin className="size-5 fill-coral-500 text-white" aria-hidden />
                <span className="leading-tight">
                  <span className="block text-[0.68rem] font-semibold uppercase tracking-wider text-white/55">Delivering to</span>
                  <span className="text-sm font-bold">{prof?.active_address ? `${prof.active_address} · ${prof.active_zone}` : 'Add an address'}</span>
                </span>
                <ChevronRight className="size-4 text-white/50 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <span className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 backdrop-blur">
                <Wallet className="size-5 text-mint-400" aria-hidden />
                <span className="leading-tight">
                  <span className="block text-[0.68rem] font-semibold uppercase tracking-wider text-white/55">Wallet</span>
                  <span className="text-sm font-bold tabular">{money(prof?.wallet_balance)}</span>
                </span>
              </span>
            </div>
            <form onSubmit={search} role="search" className="mt-5 flex max-w-xl items-center gap-2 rounded-[0.9rem] bg-white p-1.5 pl-4 text-ink ring-1 ring-white/30 focus-within:ring-4 focus-within:ring-mint-400/50">
              <Search className="size-5 text-stone-400" aria-hidden />
              <label htmlFor="home-search" className="sr-only">
                Search businesses in your zone
              </label>
              <input
                id="home-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search businesses in your zone…"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-[0.95rem] placeholder:text-stone-400 focus:outline-none"
              />
              <Button type="submit" size="md" className="h-10 px-4">
                Search
              </Button>
            </form>
          </div>
          <div className="relative hidden shrink-0 md:block">
            <div className="absolute inset-x-4 bottom-2 h-10 rounded-[50%] bg-brand-500/50 blur-2xl" aria-hidden />
            <Mascot pose="delivery" size={300} interactive />
          </div>
        </div>
      </section>

      {/* No address yet */}
      {prof && !prof.active_address_id && (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-card border border-brand-100 bg-white p-6 text-center sm:flex-row sm:text-left">
          <Mascot pose="curious" size={80} />
          <div className="flex-1">
            <p className="font-display text-lg font-bold text-ink">Where should we deliver?</p>
            <p className="text-sm text-ink-soft">Add an address so we can show the businesses that deliver to your zone.</p>
          </div>
          <Button onClick={() => navigate('/customer/profile')}>Add address</Button>
        </div>
      )}

      {/* Active orders */}
      {data?.activeOrders.slice(0, 2).map((o) => (
        <motion.div key={o.order_id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Link
            to={`/customer/orders/${o.order_id}`}
            className="group mt-5 flex items-center gap-4 overflow-hidden rounded-card border border-brand-200 bg-gradient-to-r from-brand-50 via-white to-mint-50 p-4 shadow-card transition-shadow hover:shadow-lift"
          >
            <Mascot pose="delivery" size={110} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Order #{o.order_id} · {o.status}</p>
              <p className="truncate font-display text-lg font-bold text-ink">{o.businesses.join(' + ')}</p>
              <p className="text-sm text-ink-soft">Track every part of your order live.</p>
            </div>
            <span className="hidden items-center gap-1 text-sm font-bold text-brand-700 sm:inline-flex">
              Track <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </motion.div>
      ))}

      {/* Categories */}
      <Section title="Categories" action={<SeeAll to="/customer/explore" />}>
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0 lg:grid-cols-10 [&::-webkit-scrollbar]:hidden">
          {isPending
            ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-28 w-[6.5rem] shrink-0 rounded-2xl sm:w-auto" />)
            : data!.categories.map((c) => (
                <CategoryTile key={c.category} name={c.category} onClick={() => navigate(`/customer/explore?category=${encodeURIComponent(c.category)}`)} />
              ))}
        </div>
      </Section>

      {/* Near you */}
      <Section title={`Popular in ${prof?.active_zone ?? 'your zone'}`} icon={<MapPin className="size-6 fill-coral-500 text-white" />} action={<SeeAll to="/customer/explore" />}>
        {isPending ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <BusinessCardSkeleton key={i} />)}</div>
        ) : data!.nearby.length ? (
          <BusinessGrid list={data!.nearby} />
        ) : (
          <Empty pose="curious" text="No businesses deliver to this zone yet. Try another address." />
        )}
      </Section>

      {/* Recommended */}
      <Section title="Recommended for you" icon={<Sparkles className="size-6 text-brand-500" />}>
        {isPending ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>
        ) : data!.recommended.length ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data!.recommended.map((p) => (
              <ProductCard key={p.product_id} p={p} showBusiness />
            ))}
          </div>
        ) : (
          <Empty pose="excited" text="Order a few things and Gogo will recommend products from the categories you love." />
        )}
      </Section>

      {/* Favorites */}
      {!!data?.favoriteProducts.length && (
        <Section title="Your favorites" icon={<Heart className="size-6 fill-coral-500 text-coral-500" />} action={<SeeAll to="/customer/favorites" />}>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {data.favoriteProducts.slice(0, 3).map((p) => (
              <ProductCard key={p.product_id} p={p} showBusiness />
            ))}
          </div>
        </Section>
      )}

      {/* Recently ordered */}
      {!!data?.recentOrders.length && (
        <Section title="Order again" icon={<History className="size-6 text-teal-600" />} action={<SeeAll to="/customer/orders">All orders</SeeAll>}>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {data.recentOrders.map((o) => (
              <Link
                key={o.order_id}
                to={`/customer/orders/${o.order_id}`}
                className="group rounded-card border border-stone-200/80 bg-white p-4 shadow-card transition-shadow hover:shadow-lift"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-stone-500">{dateTime(o.order_date)}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-2 flex items-center gap-1.5 truncate font-bold text-ink">
                  <Store className="size-4 text-brand-600" aria-hidden /> {o.businesses.join(', ')}
                </p>
                <p className="mt-0.5 truncate text-sm text-stone-500">{o.items.map((i) => `${i.quantity}× ${i.product_name}`).join(', ')}</p>
                <p className="mt-3 text-sm font-bold text-brand-700">Reorder →</p>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function Empty({ text, pose }: { text: string; pose: 'curious' | 'excited' | 'sleepy' }) {
  return (
    <div className="flex items-center gap-4 rounded-card border border-dashed border-stone-300 bg-white/70 p-5">
      <Mascot pose={pose} size={70} />
      <p className="text-sm text-ink-soft">{text}</p>
    </div>
  );
}
