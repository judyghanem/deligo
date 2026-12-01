import type { PointerEvent, ReactNode } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

/** 3D tilt that follows the cursor, plus a moving glare highlight. */
function useTilt(max = 8) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), { stiffness: 220, damping: 20 });
  const ry = useSpring(useTransform(px, [0, 1], [-max, max]), { stiffness: 220, damping: 20 });
  const gx = useTransform(px, (v) => `${v * 100}%`);
  const gy = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / 0.45), transparent 55%)`;
  return {
    glare,
    style: reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 900 },
    handlers: reduce
      ? {}
      : {
          onPointerMove: (e: PointerEvent<HTMLElement>) => {
            const r = e.currentTarget.getBoundingClientRect();
            px.set((e.clientX - r.left) / r.width);
            py.set((e.clientY - r.top) / r.height);
          },
          onPointerLeave: () => {
            px.set(0.5);
            py.set(0.5);
          },
        },
  };
}
import { Clock, Heart, Star } from 'lucide-react';
import { artFor } from '@/brand/art';
import { cn } from '@/lib/cn';
import { money } from '@/lib/api';
import { Skeleton } from '@/components/ui/Surface';

export function RatingPill({ rating, count, className }: { rating: number | null; count: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-bold text-ink shadow-soft', className)}>
      <Star className="size-3.5 fill-star text-star" aria-hidden />
      {rating === null ? (
        'New'
      ) : (
        <>
          {rating.toFixed(1)}
          <span className="font-medium text-stone-500">({count})</span>
        </>
      )}
      <span className="sr-only">{rating === null ? 'No ratings yet' : `${rating.toFixed(1)} stars from ${count} ratings`}</span>
    </span>
  );
}

export function CategoryTile({ name, sub, onClick, active }: { name: string; sub?: string; onClick?: () => void; active?: boolean }) {
  const art = artFor(name);
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.96 }}
      className={cn(
        'group flex w-[6.5rem] shrink-0 flex-col items-center gap-1.5 rounded-2xl border bg-white px-2 pb-3 pt-3.5 shadow-card transition-[border,box-shadow] duration-200 hover:shadow-[0_14px_30px_-14px_rgb(124_58_237/0.5)] sm:w-auto',
        active ? 'border-brand-400 ring-2 ring-brand-100' : 'border-stone-200/80 hover:border-brand-300',
      )}
    >
      <span className={cn('relative grid size-12 place-items-center rounded-2xl bg-gradient-to-br text-[1.7rem]', art.tint)} aria-hidden>
        <span className={cn('absolute inset-x-2 bottom-0.5 h-2 rounded-full opacity-60 blur-[6px]', art.glow)} />
        <span className="relative drop-shadow-sm transition-transform group-hover:scale-110">{art.emoji}</span>
      </span>
      <span className="text-center text-[0.8rem] font-semibold leading-tight text-ink">{name}</span>
      {sub && <span className="text-[0.7rem] text-stone-500">{sub}</span>}
    </motion.button>
  );
}

export type BusinessCardData = {
  business_id: number;
  business_name: string;
  business_type: string;
  cuisine_type?: string | null;
  food_category?: string | null;
  pharmacy_type?: string | null;
  zone_name: string;
  delivery_fee: number;
  is_open_now: boolean;
  expected_delivery_time: number;
  avg_rating: number | null;
  ratings_count: number;
};

export function BusinessCard({
  b,
  onOpen,
  favorite,
  onFavorite,
  footer,
  heart,
}: {
  b: BusinessCardData;
  onOpen?: () => void;
  favorite?: boolean;
  onFavorite?: () => void;
  footer?: ReactNode;
  /** Custom favorite control (e.g. the optimistic heart in the customer area). */
  heart?: ReactNode;
}) {
  const art = artFor(b.food_category, b.cuisine_type, b.pharmacy_type && 'pharmacy', b.business_type);
  const sub = b.business_type === 'Pharmacy' ? 'Pharmacy' : (b.cuisine_type ?? b.business_type);
  const tilt = useTilt();
  return (
    <motion.article
      {...tilt.handlers}
      style={tilt.style}
      className="group relative overflow-hidden rounded-card border border-stone-200/80 bg-white shadow-card transition-shadow duration-300 [transform-style:preserve-3d] hover:shadow-[0_24px_48px_-20px_rgb(76_29_149/0.45)]"
    >
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: tilt.glare }}
      />
      <button type="button" onClick={onOpen} className="block w-full text-left" aria-label={`Open ${b.business_name}`}>
        <div className={cn('relative grid aspect-[16/10] place-items-center overflow-hidden bg-gradient-to-br', art.tint)}>
          <span className={cn('absolute bottom-3 h-6 w-2/3 rounded-full opacity-60 blur-xl', art.glow)} aria-hidden />
          <span className="relative text-[4.2rem] drop-shadow-md transition-transform duration-300 group-hover:scale-110" aria-hidden>
            {art.emoji}
          </span>
          <RatingPill rating={b.avg_rating} count={b.ratings_count} className="absolute bottom-2.5 left-2.5" />
          {!b.is_open_now && (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-ink/80 px-2 py-0.5 text-xs font-semibold text-white">Closed now</span>
          )}
        </div>
        <div className="px-3.5 pb-3.5 pt-3">
          <h3 className="truncate font-bold text-ink">{b.business_name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-[0.8rem] text-stone-500">
            <span className="truncate">{sub}</span>
            <span aria-hidden>·</span>
            <Clock className="size-3.5 shrink-0" aria-hidden />
            <span className="shrink-0">{b.expected_delivery_time} min</span>
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[0.72rem] font-bold text-brand-800">{money(b.delivery_fee)} delivery</span>
            <span className="truncate text-[0.72rem] font-medium text-stone-500">{b.zone_name}</span>
          </div>
          {footer}
        </div>
      </button>
      {heart && <div className="absolute right-2.5 top-2.5 z-30">{heart}</div>}
      {!heart && onFavorite && (
        <motion.button
          type="button"
          onClick={onFavorite}
          whileTap={{ scale: 0.8 }}
          aria-pressed={!!favorite}
          aria-label={favorite ? `Remove ${b.business_name} from favorites` : `Add ${b.business_name} to favorites`}
          className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-white/95 shadow-soft"
        >
          <Heart className={cn('size-4.5 transition-colors', favorite ? 'fill-brand-500 text-brand-500' : 'text-stone-500')} />
        </motion.button>
      )}
    </motion.article>
  );
}

export function BusinessCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-brand-100/70 bg-white">
      <Skeleton className="aspect-[16/10] rounded-none" />
      <div className="space-y-2 p-3.5">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-5 w-24" />
      </div>
    </div>
  );
}

/** Pastel city skyline used behind heroes and the tracking header. */
export function Skyline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 800 160" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <g fill="#E4DEFD" opacity="0.8">
        <rect x="10" y="60" width="50" height="100" rx="6" />
        <rect x="70" y="30" width="38" height="130" rx="6" />
        <rect x="118" y="80" width="60" height="80" rx="6" />
        <rect x="560" y="40" width="44" height="120" rx="6" />
        <rect x="612" y="74" width="70" height="86" rx="6" />
        <rect x="690" y="20" width="40" height="140" rx="6" />
        <rect x="738" y="66" width="60" height="94" rx="6" />
      </g>
      <g fill="#DCECFF" opacity="0.85">
        <rect x="40" y="96" width="46" height="64" rx="6" />
        <rect x="190" y="70" width="40" height="90" rx="6" />
        <rect x="520" y="90" width="48" height="70" rx="6" />
        <rect x="650" y="104" width="54" height="56" rx="6" />
      </g>
      <g fill="#fff" opacity="0.7">
        {[78, 86, 94].map((y) => (
          <rect key={y} x="80" y={y} width="6" height="5" rx="1" />
        ))}
        {[56, 66, 76].map((y) => (
          <rect key={y} x="700" y={y} width="6" height="5" rx="1" />
        ))}
      </g>
      <path d="M0 150 Q200 128 400 146 T800 140 V160 H0 Z" fill="#EEEAFE" />
    </svg>
  );
}
