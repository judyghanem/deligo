import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, Clock, Globe, MapPin, MessageSquareText, Phone, Star, Truck } from 'lucide-react';
import { artFor } from '@/brand/art';
import { Mascot } from '@/brand/Mascot';
import { money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Surface';
import { useBusiness } from '@/features/customer/api';
import { FavoriteHeart, ProductCard, Stars, dateTime } from '@/features/customer/ui';

export default function BusinessPage() {
  const id = Number(useParams().id);
  const { data, isPending, isError, error, refetch } = useBusiness(id);
  const [filter, setFilter] = useState<number | 0>(0);
  const [cat, setCat] = useState<string>('All');

  const cats = useMemo(() => ['All', ...new Set((data?.products ?? []).map((p) => p.category))], [data]);
  const products = (data?.products ?? []).filter((p) => cat === 'All' || p.category === cat);
  const reviews = (data?.reviews ?? []).filter((r) => !filter || r.rating === filter);

  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-56 rounded-panel" />
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );

  const b = data.business;
  const art = artFor(b.food_category, b.cuisine_type, b.pharmacy_type && 'pharmacy', b.business_type);
  const r = data.ratings;
  const dist = [
    [5, r.five_star],
    [4, r.four_star],
    [3, r.three_star],
    [2, r.two_star],
    [1, r.one_star],
  ] as const;
  const active = b.status === 'Active';

  return (
    <div>
      <Link to="/customer/explore" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand-700">
        <ArrowLeft className="size-4" /> Back to explore
      </Link>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-panel border border-stone-200/80 bg-white shadow-card">
        <div className={cn('relative grid h-44 place-items-center overflow-hidden bg-gradient-to-br sm:h-52', art.tint)}>
          <div className="bg-dots absolute inset-0 opacity-60" aria-hidden />
          <span className={cn('absolute bottom-8 h-10 w-56 rounded-full opacity-60 blur-2xl', art.glow)} aria-hidden />
          <motion.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative text-[6.5rem] drop-shadow-xl" aria-hidden>
            {art.emoji}
          </motion.span>
          <div className="absolute right-4 top-4">
            <FavoriteHeart type="Business" id={b.business_id} initial={b.is_favorite} label={b.business_name} className="size-11" />
          </div>
        </div>
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            {b.business_type && <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{b.business_type}</span>}
            {(b.cuisine_type || b.pharmacy_type) && (
              <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-600">{b.cuisine_type ?? b.pharmacy_type}</span>
            )}
            <span className={cn('rounded-md px-2 py-0.5 text-xs font-bold', b.is_open_now ? 'bg-success-soft text-green-700' : 'bg-stone-100 text-stone-600')}>
              {b.is_open_now ? 'Open now' : 'Closed now'}
            </span>
          </div>
          <h1 className="mt-2 font-display text-[2.1rem] font-bold leading-tight tracking-[-0.03em] text-ink">{b.business_name}</h1>
          {b.description && <p className="mt-1 text-ink-soft">{b.description}</p>}
          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Fact icon={<Star className="size-4 fill-star text-star" />} label={b.avg_rating === null ? 'No ratings yet' : `${b.avg_rating.toFixed(1)} (${b.number_of_ratings} ratings)`} />
            <Fact icon={<Clock className="size-4 text-brand-600" />} label={`${b.expected_delivery_time} min delivery`} />
            {b.delivery_fee !== null && <Fact icon={<Truck className="size-4 text-teal-600" />} label={`${money(b.delivery_fee)} delivery fee`} />}
            <Fact icon={<MapPin className="size-4 text-coral-500" />} label={b.zone_name} />
            <Fact
              icon={<Clock className="size-4 text-stone-400" />}
              label={b.opening_hour === b.closing_hour ? 'Open 24 hours' : `${b.opening_hour} – ${b.closing_hour}`}
            />
            {data.phones.map((ph) => (
              <a key={ph} href={`tel:${ph}`} className="inline-flex items-center gap-1.5 font-medium text-ink-soft hover:text-brand-700">
                <Phone className="size-4 text-stone-400" /> {ph}
              </a>
            ))}
            {b.link_website && (
              <a
                href={/^https?:\/\//.test(b.link_website) ? b.link_website : `https://${b.link_website}`}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline"
              >
                <Globe className="size-4" /> {b.link_website}
              </a>
            )}
          </dl>
          {!active ? (
            <Banner tone="danger">This business is not taking orders right now.</Banner>
          ) : !b.delivers_to_you ? (
            <Banner tone="warning">This business does not deliver to your active address. Change your active address in your profile to order from it.</Banner>
          ) : !b.is_open_now ? (
            <Banner tone="warning">It is closed right now. You can fill your cart, but checkout will wait until it opens.</Banner>
          ) : null}
        </div>
      </section>

      {/* Products */}
      <section className="mt-8">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-2xl font-bold text-ink">Menu</h2>
          <span className="text-sm text-stone-500">{data.products.length} available</span>
        </div>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          {cats.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                'shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
                c === cat ? 'bg-ink text-white' : 'border border-stone-200 bg-white text-ink-soft hover:border-brand-300 hover:text-brand-700',
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-4">
          {products.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {products.map((p) => (
                <ProductCard key={p.product_id} p={p} />
              ))}
            </div>
          ) : (
            <EmptyState pose="sleepy" title="No products available" message="This business has nothing available to order right now." />
          )}
        </div>
      </section>

      {/* Reviews */}
      <section className="mt-10">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-ink">
          <MessageSquareText className="size-6 text-brand-600" /> Customer reviews
        </h2>
        <div className="mt-4 grid gap-6 rounded-card border border-stone-200/80 bg-white p-5 shadow-card md:grid-cols-[14rem_1fr]">
          <div className="flex flex-col items-center justify-center text-center md:border-r md:border-stone-100 md:pr-6">
            <p className="font-display text-5xl font-bold text-ink tabular">{r.avg_rating === null || r.avg_rating === undefined ? '–' : Number(r.avg_rating).toFixed(1)}</p>
            <Stars value={Number(r.avg_rating ?? 0)} size="md" />
            <p className="mt-1 text-sm text-stone-500">
              {r.number_of_feedbacks} review{r.number_of_feedbacks === 1 ? '' : 's'}
            </p>
          </div>
          <div className="space-y-1.5">
            {dist.map(([star, count]) => {
              const pct = r.number_of_feedbacks ? (count / r.number_of_feedbacks) * 100 : 0;
              return (
                <button
                  key={star}
                  onClick={() => setFilter(filter === star ? 0 : star)}
                  className={cn('flex w-full items-center gap-3 rounded-lg px-2 py-1 text-sm transition-colors hover:bg-brand-50', filter === star && 'bg-brand-50')}
                  aria-pressed={filter === star}
                >
                  <span className="w-8 shrink-0 font-semibold text-ink-soft">{star}★</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                    <motion.span className="block h-full rounded-full bg-gradient-to-r from-star to-sun-500" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
                  </span>
                  <span className="w-8 shrink-0 text-right text-stone-500 tabular">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {[0, 5, 4, 3, 2, 1].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors',
                filter === s ? 'bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-brand' : 'border border-stone-200 bg-white text-ink-soft hover:border-brand-300',
              )}
            >
              {s === 0 ? `All (${data.reviews.length})` : `${s}★ (${data.reviews.filter((x) => x.rating === s).length})`}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {reviews.length === 0 ? (
            <div className="flex items-center gap-4 rounded-card border border-dashed border-stone-300 bg-white/70 p-5">
              <Mascot pose="curious" size={64} />
              <p className="text-sm text-ink-soft">{data.reviews.length ? 'No reviews with this rating.' : 'No reviews yet. Order and be the first to leave one!'}</p>
            </div>
          ) : (
            reviews.map((rv) => (
              <motion.article key={rv.feedback_id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-card border border-stone-200/80 bg-white p-4 shadow-card">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-sm font-bold text-white" aria-hidden>
                    {rv.reviewer_name[0]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">{rv.reviewer_name}</p>
                    <p className="flex items-center gap-2 text-xs text-stone-500">
                      <Stars value={rv.rating} /> {dateTime(rv.feedback_date)}
                    </p>
                  </div>
                </div>
                <p className="mt-3 font-semibold text-ink">{rv.headline}</p>
                {rv.description && <p className="mt-0.5 text-sm text-ink-soft">{rv.description}</p>}
              </motion.article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function Fact({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 font-medium text-ink-soft">
      {icon}
      {label}
    </div>
  );
}

function Banner({ tone, children }: { tone: 'warning' | 'danger'; children: React.ReactNode }) {
  return (
    <p
      className={cn(
        'mt-5 flex gap-2 rounded-xl border p-3 text-sm font-semibold',
        tone === 'warning' ? 'border-sun-100 bg-sun-50 text-sun-700' : 'border-coral-100 bg-coral-50 text-coral-700',
      )}
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {children}
    </p>
  );
}
