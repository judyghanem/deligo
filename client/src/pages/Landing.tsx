import { useRef, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Bike, Check, MapPin, Search, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import { Logo } from '@/brand/Logo';
import { Mascot } from '@/brand/Mascot';
import { api } from '@/lib/api';
import { HOME_PATH, useSession } from '@/lib/session';
import { BusinessCard, BusinessCardSkeleton, CategoryTile, type BusinessCardData } from '@/components/market/Market';
import { Skeleton } from '@/components/ui/Surface';
import { cn } from '@/lib/cn';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { NightBackdrop } from '@/brand/DeliveryNetwork';

type Showcase = {
  categories: { category: string; product_count: number; business_count: number }[];
  businesses: BusinessCardData[];
};

export default function Landing() {
  const { data: user } = useSession();
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const showcase = useQuery({ queryKey: ['public', 'showcase'], queryFn: () => api.get<Showcase>('/public/showcase') });

  if (user) return <Navigate to={HOME_PATH[user.role]} replace />;

  // Browsing needs a signed-in customer: their active address decides the zone.
  const goCustomer = () => navigate('/auth/customer/login', { state: { from: '/customer' } });
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    goCustomer();
  };

  return (
    <div className="min-h-dvh overflow-x-clip">
      <main id="top">
        {/* Hero: full-bleed night city with the interactive delivery network */}
        <section className="relative overflow-hidden rounded-b-[2.5rem] bg-[#120B33] text-white">
          <NightBackdrop className="absolute inset-0" density={1.2} />
          <div className="relative">
            <PublicHeader tone="dark" />
          </div>
          <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:pb-20">
            <div className="relative grid items-center gap-6 lg:grid-cols-[1.05fr_1fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80 backdrop-blur">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-400 opacity-70" />
                    <span className="relative inline-flex size-2 rounded-full bg-mint-400" />
                  </span>
                  Deliveries moving across your city right now
                </span>
                <motion.h1
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
                  className="mt-5 font-display text-[2.7rem] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[4rem]"
                >
                  Discover local favorites, delivered with <span className="text-shimmer">DeliGo</span>
                </motion.h1>
                <p className="mt-5 max-w-md text-lg text-white/70">
                  Food, pharmacy and more from businesses in your zone. Fast, friendly and tracked every step of the way.
                </p>
                <form
                  onSubmit={onSearch}
                  className="mt-8 flex max-w-lg items-center gap-2 rounded-[0.9rem] bg-white p-1.5 pl-4 text-ink shadow-[0_20px_50px_-20px_rgb(45_212_191/0.6)] ring-1 ring-white/30 transition-shadow focus-within:ring-4 focus-within:ring-mint-400/60"
                  role="search"
                >
                  <Search className="size-5 shrink-0 text-stone-400" aria-hidden />
                  <label htmlFor="hero-search" className="sr-only">
                    Search for food, products or businesses
                  </label>
                  <input
                    id="hero-search"
                    ref={searchRef}
                    placeholder="Search for food, products or businesses…"
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-[0.95rem] placeholder:text-stone-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="grid size-11 shrink-0 place-items-center rounded-[0.65rem] bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-brand transition-transform hover:-translate-y-px"
                    aria-label="Search"
                  >
                    <Search className="size-5" />
                  </button>
                </form>
                <p className="mt-2.5 pl-1 text-xs font-medium text-white/55">You’ll sign in first, so we know which zone delivers to you.</p>
              </div>

              <div className="relative mx-auto w-full max-w-[28rem]" aria-hidden>
                <div className="absolute bottom-6 left-1/2 h-16 w-80 -translate-x-1/2 rounded-[50%] bg-brand-500/50 blur-2xl" />
                <motion.div
                  className="absolute bottom-2 left-1/2 h-24 w-[28rem] max-w-full -translate-x-1/2 rounded-[50%] border border-white/15"
                  animate={reduce ? undefined : { rotate: 360 }}
                  transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
                >
                  <span className="absolute -top-1 left-1/2 size-2 rounded-full bg-mint-400 shadow-[0_0_12px_#2DD4BF]" />
                </motion.div>
                <div className="absolute left-[4%] top-[2%]">
                  <MapPin className="size-11 fill-coral-500 text-white drop-shadow-[0_0_14px_rgb(242_84_107/0.7)]" strokeWidth={1.6} />
                </div>
                <motion.div
                  initial={reduce ? false : { x: 60, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 90, damping: 16, delay: 0.15 }}
                >
                  <Mascot pose="delivery" size={420} className="relative h-auto w-full" interactive />
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section id="categories" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-8 sm:px-6" aria-label="Categories">
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0 lg:grid-cols-10 [&::-webkit-scrollbar]:hidden">
            {showcase.isPending
              ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-28 w-[6.5rem] shrink-0 rounded-2xl sm:w-auto" />)
              : (showcase.data?.categories ?? []).map((c) => (
                  <CategoryTile key={c.category} name={c.category} onClick={goCustomer} />
                ))}
          </div>
        </section>

        {/* Popular businesses */}
        <section id="businesses" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-10 sm:px-6" aria-labelledby="popular-title">
          <div className="flex items-end justify-between">
            <h2 id="popular-title" className="flex items-center gap-2 font-display text-2xl font-semibold text-ink sm:text-[1.7rem]">
              <MapPin className="size-6 fill-brand-500 text-white" aria-hidden /> Popular on DeliGo
            </h2>
            <button onClick={goCustomer} className="inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline">
              See all <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
          {showcase.isError ? (
            <p className="mt-4 rounded-2xl bg-white p-6 text-center text-sm text-stone-600 shadow-card">
              Businesses could not load right now. <button className="font-semibold text-brand-700 underline" onClick={() => showcase.refetch()}>Try again</button>
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {showcase.isPending
                ? Array.from({ length: 4 }, (_, i) => <BusinessCardSkeleton key={i} />)
                : showcase.data!.businesses.map((b) => <BusinessCard key={b.business_id} b={b} onOpen={goCustomer} onFavorite={goCustomer} />)}
            </div>
          )}
        </section>

        {/* Roles */}
        <section id="about" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6" aria-labelledby="join-title">
          <h2 id="join-title" className="font-display text-2xl font-semibold text-ink sm:text-[1.7rem]">
            One platform, four ways in
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <RoleCard
              role="partner"
              title="Partner (Business)"
              icon={Store}
              tone="lavender"
              points={['Manage business info', 'Products & availability', 'Discounts & promotions', 'Performance & feedback']}
              art={<span className="text-[5.5rem] leading-none">🏪</span>}
            />
            <RoleCard
              role="rider"
              title="Rider"
              icon={Bike}
              tone="mint"
              points={['Go online / offline', 'View assigned deliveries', 'Update pickup & delivery', 'Earnings & history']}
              art={<Mascot pose="delivery" size={190} />}
            />
            <RoleCard
              role="customer"
              title="Customer"
              icon={ShoppingBag}
              tone="peach"
              points={['Browse businesses in your zone', 'One cart, many businesses', 'Track every part of your order', 'Favorites & reorder']}
              art={<Mascot pose="success" size={140} />}
            />
            <RoleCard
              role="admin"
              title="Admin"
              icon={ShieldCheck}
              tone="powder"
              points={['Approve & govern businesses', 'Vouchers & blacklists', 'Zones & delivery fees', 'Platform health & analytics']}
              art={<Mascot pose="celebrate" size={140} />}
              registerable={false}
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-brand-100/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-7 text-sm text-stone-500 sm:flex-row sm:px-6">
          <Logo size={28} />
          <p>Databases I · Milestone 3 · Team 128</p>
        </div>
      </footer>
    </div>
  );
}

const TONES = {
  lavender: { box: 'from-brand-50 to-white border-brand-100', icon: 'bg-brand-600 text-white', check: 'text-brand-600' },
  mint: { box: 'from-mint-50 to-white border-mint-100', icon: 'bg-teal-700 text-white', check: 'text-teal-600' },
  peach: { box: 'from-lavender-soft to-white border-lavender', icon: 'bg-periwinkle text-white', check: 'text-periwinkle' },
  powder: { box: 'from-sun-50 to-white border-sun-100', icon: 'bg-sun-400 text-ink', check: 'text-sun-700' },
};

function RoleCard({
  role,
  title,
  icon: Icon,
  tone,
  points,
  art,
  registerable = true,
}: {
  role: 'customer' | 'partner' | 'rider' | 'admin';
  title: string;
  icon: typeof Store;
  tone: keyof typeof TONES;
  points: string[];
  art: React.ReactNode;
  registerable?: boolean;
}) {
  const t = TONES[tone];
  return (
    <article className={cn('relative flex overflow-hidden rounded-card border bg-gradient-to-br p-6 shadow-card', t.box)}>
      <div className="relative z-10 flex-1">
        <h3 className="flex items-center gap-2.5 text-lg font-bold text-ink">
          <span className={cn('grid size-9 place-items-center rounded-xl shadow-soft', t.icon)}>
            <Icon className="size-5" aria-hidden />
          </span>
          {title}
        </h3>
        <ul className="mt-4 space-y-1.5">
          {points.map((p) => (
            <li key={p} className="flex items-center gap-2 text-sm font-medium text-ink-soft">
              <Check className={cn('size-4', t.check)} strokeWidth={3} aria-hidden /> {p}
            </li>
          ))}
        </ul>
        <div className="mt-5 flex gap-2">
          <Link to={`/auth/${role}/login`} className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-navy-soft">
            Log in
          </Link>
          {registerable && (
            <Link to={`/auth/${role}/register`} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-ink shadow-soft hover:bg-stone-50">
              Register
            </Link>
          )}
        </div>
      </div>
      <div className="pointer-events-none absolute -bottom-2 right-3 hidden sm:block" aria-hidden>
        {art}
      </div>
    </article>
  );
}
