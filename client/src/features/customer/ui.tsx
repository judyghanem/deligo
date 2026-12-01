import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Heart, Minus, Plus, Star } from 'lucide-react';
import type { ProductRow } from '@deligo/shared';
import { artFor } from '@/brand/art';
import { Photo } from '@/brand/Photo';
import { money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Surface';
import { useAddToCart, useToggleFavorite } from './api';

/* ------------------------------------------------------------------ section header */

export function Section({ title, icon, action, children, className }: { title: string; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('mt-10', className)}>
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-[1.45rem] font-bold tracking-[-0.02em] text-ink">
          {icon}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SeeAll({ to, children = 'See all' }: { to: string; children?: ReactNode }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:text-brand-800">
      {children} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/* ------------------------------------------------------------------ favorite heart (optimistic) */

export function FavoriteHeart({
  type,
  id,
  initial,
  label,
  className,
}: {
  type: 'Business' | 'Product';
  id: number;
  initial: boolean;
  label: string;
  className?: string;
}) {
  const [on, setOn] = useState(initial);
  const [burst, setBurst] = useState(0);
  const m = useToggleFavorite();
  useEffect(() => setOn(initial), [initial]);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.8 }}
      aria-pressed={on}
      aria-label={on ? `Remove ${label} from favorites` : `Add ${label} to favorites`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = !on;
        setOn(next); // optimistic
        if (next) setBurst((b) => b + 1);
        m.mutate({ item_type: type, item_id: id }, { onError: () => setOn(!next) });
      }}
      className={cn('relative grid size-9 place-items-center rounded-full bg-white/95 shadow-soft ring-1 ring-stone-200/70', className)}
    >
      <motion.span key={burst} initial={burst ? { scale: 0.6 } : false} animate={{ scale: [0.6, 1.25, 1] }} transition={{ duration: 0.35 }}>
        <Heart className={cn('size-[1.1rem] transition-colors', on ? 'fill-coral-500 text-coral-500' : 'text-stone-500')} />
      </motion.span>
      <AnimatePresence>
        {burst > 0 && on && (
          <motion.span
            key={`ring-${burst}`}
            className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-coral-400"
            initial={{ scale: 0.8, opacity: 0.8 }}
            animate={{ scale: 1.8, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/* ------------------------------------------------------------------ stars */

export function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(size === 'sm' ? 'size-3.5' : 'size-[1.1rem]', i <= Math.round(value) ? 'fill-star text-star' : 'text-stone-300')} aria-hidden />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const [hover, setHover] = useState(0);
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <motion.button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} star${i > 1 ? 's' : ''}`}
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
          onMouseEnter={() => setHover(i)}
          onClick={() => onChange(i)}
          className="rounded-md p-0.5"
        >
          <Star className={cn('size-7 transition-colors', i <= (hover || value) ? 'fill-star text-star' : 'text-stone-300')} />
        </motion.button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ status */

const STATUS: Record<string, string> = {
  Placed: 'bg-sky-50 text-sky-500 ring-sky-100',
  Assigned: 'bg-brand-50 text-brand-700 ring-brand-100',
  'In Progress': 'bg-brand-50 text-brand-700 ring-brand-100',
  'Picked Up': 'bg-mint-50 text-teal-700 ring-mint-100',
  Delivered: 'bg-success-soft text-green-700 ring-green-100',
  Cancelled: 'bg-stone-100 text-stone-600 ring-stone-200',
};
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1', STATUS[status] ?? STATUS.Placed)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {status}
    </span>
  );
}

/* ------------------------------------------------------------------ qty stepper */

export function Stepper({ value, onChange, min = 1, max = 10, disabled }: { value: number; onChange: (v: number) => void; min?: number; max?: number; disabled?: boolean }) {
  return (
    <div className="inline-flex items-center rounded-[0.65rem] border border-stone-200 bg-white">
      <button
        type="button"
        className="grid size-9 place-items-center text-ink-soft hover:text-brand-700 disabled:opacity-40"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="size-4" />
      </button>
      <motion.span key={value} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-7 text-center text-sm font-bold tabular">
        {value}
      </motion.span>
      <button
        type="button"
        className="grid size-9 place-items-center text-ink-soft hover:text-brand-700 disabled:opacity-40"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ price */

export function Price({ final, original, className }: { final: number; original?: number; className?: string }) {
  const discounted = original !== undefined && original > final;
  return (
    <span className={cn('inline-flex items-baseline gap-1.5', className)}>
      <span className="font-bold text-ink tabular">{money(final)}</span>
      {discounted && <span className="text-xs text-stone-400 line-through tabular">{money(original)}</span>}
      {discounted && (
        <span className="rounded bg-coral-50 px-1 text-[0.68rem] font-bold text-coral-600">-{Math.round(((original! - final) / original!) * 100)}%</span>
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ product card + add sheet */

export function ProductCard({ p, showBusiness, compact, tile }: { p: ProductRow; showBusiness?: boolean; compact?: boolean; tile?: boolean }) {
  const art = artFor(p.category);
  const [open, setOpen] = useState(false);
  const add = useAddToCart();
  const orderable = p.is_orderable !== false && p.is_available !== false;
  if (tile) {
    const off = p.price > p.final_price ? Math.round(((p.price - p.final_price) / p.price) * 100) : 0;
    return (
      <>
        <motion.article
          whileHover={{ y: -3 }}
          className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-brand-100 transition-shadow hover:shadow-[0_18px_40px_-20px_rgb(76_29_149/0.5)]"
        >
          <button type="button" onClick={() => setOpen(true)} className="flex flex-1 flex-col text-left" aria-label={`View ${p.product_name}`}>
            <span className="relative block aspect-square overflow-hidden">
              <Photo art={art} className="size-full" imgClassName="group-hover:scale-110" emojiClassName="text-5xl" />
              {off > 0 && (
                <span className="absolute left-0 top-2 rounded-r-full bg-gradient-to-r from-coral-500 to-sun-500 px-2 py-0.5 text-[0.7rem] font-extrabold text-white">-{off}%</span>
              )}
            </span>
            <span className="flex flex-1 flex-col gap-0.5 p-2.5 pr-11">
              <span className="line-clamp-2 text-[0.82rem] font-semibold leading-snug text-ink">{p.product_name}</span>
              {showBusiness && <span className="truncate text-[0.7rem] font-semibold text-brand-700">{p.business_name}</span>}
              <span className="mt-auto flex flex-wrap items-baseline gap-x-1 pt-1">
                <span className="font-display text-[1.05rem] font-extrabold text-coral-600 tabular">{money(p.final_price)}</span>
                {off > 0 && <span className="text-[0.7rem] text-stone-400 line-through tabular">{money(p.price)}</span>}
              </span>
            </span>
          </button>
          <div className="absolute right-2 top-2">
            <FavoriteHeart type="Product" id={p.product_id} initial={!!p.is_favorite} label={p.product_name} className="size-8" />
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            disabled={!orderable || add.isPending}
            onClick={() => add.mutate({ product_id: p.product_id, quantity: 1 })}
            className="absolute bottom-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-brand-700 text-white shadow-brand disabled:opacity-40"
            aria-label={`Add one ${p.product_name} to cart`}
          >
            <Plus className="size-4" />
          </motion.button>
        </motion.article>
        <AddToCartSheet product={p} open={open} onClose={() => setOpen(false)} orderable={orderable} />
      </>
    );
  }
  return (
    <>
      <motion.article
        whileHover={{ y: -3 }}
        className="group flex overflow-hidden rounded-card border border-stone-200/80 bg-white shadow-card transition-shadow hover:shadow-[0_18px_40px_-20px_rgb(76_29_149/0.45)]"
      >
        <button type="button" onClick={() => setOpen(true)} className="flex min-w-0 flex-1 items-stretch text-left" aria-label={`View ${p.product_name}`}>
          <Photo art={art} className={cn('shrink-0', compact ? 'w-20' : 'w-24 sm:w-28')} imgClassName="group-hover:scale-110" emojiClassName={compact ? 'text-4xl' : 'text-[2.6rem]'} />
          <span className="flex min-w-0 flex-1 flex-col gap-1 p-3.5">
            <span className="truncate font-bold text-ink">{p.product_name}</span>
            {showBusiness ? (
              <span className="truncate text-xs font-semibold text-brand-700">{p.business_name}</span>
            ) : (
              p.description && <span className="line-clamp-2 text-xs text-stone-500">{p.description}</span>
            )}
            <span className="mt-auto pt-1">
              <Price final={p.final_price} original={p.price} />
            </span>
          </span>
        </button>
        <div className="flex flex-col items-end justify-between gap-2 p-3 pl-0">
          <FavoriteHeart type="Product" id={p.product_id} initial={!!p.is_favorite} label={p.product_name} className="size-8" />
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            disabled={!orderable || add.isPending}
            onClick={() => add.mutate({ product_id: p.product_id, quantity: 1 })}
            className="grid size-9 place-items-center rounded-[0.65rem] bg-gradient-to-br from-brand-600 to-brand-700 text-white shadow-brand transition-transform hover:-translate-y-px disabled:opacity-40"
            aria-label={`Add one ${p.product_name} to cart`}
          >
            <Plus className="size-[1.1rem]" />
          </motion.button>
        </div>
      </motion.article>
      <AddToCartSheet product={p} open={open} onClose={() => setOpen(false)} orderable={orderable} />
    </>
  );
}

function AddToCartSheet({ product: p, open, onClose, orderable }: { product: ProductRow; open: boolean; onClose: () => void; orderable: boolean }) {
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const add = useAddToCart();
  const art = artFor(p.category);
  return (
    <Modal open={open} onClose={onClose} title={p.product_name} description={<span className="font-semibold text-brand-700">{p.business_name}</span>}>
      <Photo art={art} className="h-48 rounded-card" emojiClassName="text-[5.5rem]" />
      <p className="mt-1.5 text-[0.7rem] text-stone-400">Illustration · photo for this category</p>
      {p.description && <p className="mt-4 text-sm text-ink-soft">{p.description}</p>}
      <div className="mt-4 flex items-center justify-between">
        <Price final={p.final_price} original={p.price} className="text-lg" />
        <Stepper value={qty} onChange={setQty} />
      </div>
      <label className="mt-4 block text-[0.82rem] font-semibold text-ink" htmlFor={`note-${p.product_id}`}>
        Note for the business <span className="font-normal text-stone-500">(optional)</span>
      </label>
      <textarea
        id={`note-${p.product_id}`}
        maxLength={255}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="e.g. extra sauce, no onions"
        className="mt-1.5 w-full rounded-field border border-stone-200 p-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
        rows={2}
      />
      <Button
        full
        size="lg"
        className="mt-5"
        disabled={!orderable}
        loading={add.isPending}
        onClick={() =>
          add.mutate(
            { product_id: p.product_id, quantity: qty, notes: notes || undefined },
            {
              onSuccess: () => {
                setQty(1);
                setNotes('');
                onClose();
              },
            },
          )
        }
      >
        {orderable ? `Add ${qty} to cart · ${money(p.final_price * qty)}` : 'Not available right now'}
      </Button>
    </Modal>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex h-28 overflow-hidden rounded-card border border-stone-200 bg-white">
      <Skeleton className="w-24 rounded-none" />
      <div className="flex-1 space-y-2 p-3.5">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

/** Relative "x min" text for an ISO time. */
export function minutesFromNow(iso: string) {
  return Math.round((new Date(iso).getTime() - Date.now()) / 60000);
}
export function clock(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
export function dateTime(iso: string) {
  return new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
