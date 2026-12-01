import { forwardRef, useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'soft' | 'glow';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const variants: Record<Variant, string> = {
  // Violet gradient, white text (>= 5.7:1). Shine sweep + magnetic pull + ripple.
  primary: 'bg-[linear-gradient(110deg,#7C3AED,#6D28D9_45%,#5B21B6)] text-white shadow-brand hover:shadow-[0_14px_34px_-10px_rgb(124_58_237/0.75)]',
  // Neon-edged button for dark surfaces.
  glow: 'bg-white text-brand-800 shadow-[0_0_0_1px_rgb(255_255_255/0.6),0_10px_30px_-8px_rgb(45_212_191/0.6)] hover:shadow-[0_0_0_1px_#2DD4BF,0_14px_36px_-8px_rgb(45_212_191/0.8)]',
  secondary: 'bg-ink text-white hover:bg-navy-soft',
  soft: 'bg-brand-50 text-brand-800 hover:bg-brand-100',
  outline: 'border border-stone-200 bg-white text-ink hover:border-brand-300 hover:text-brand-800',
  ghost: 'text-ink-soft hover:bg-stone-100 hover:text-ink',
  danger: 'bg-danger text-white hover:bg-coral-700',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-[0.6rem]',
  md: 'h-11 px-5 text-[0.93rem] gap-2 rounded-field',
  lg: 'h-12 px-6 text-[0.95rem] gap-2 rounded-[0.75rem]',
  xl: 'h-16 px-8 text-lg gap-3 rounded-[0.9rem]',
};

type NativeProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart' | 'onAnimationEnd' | 'onAnimationIteration'
>;

export type ButtonProps = NativeProps & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  full?: boolean;
};

const FANCY: Variant[] = ['primary', 'glow', 'danger', 'secondary'];

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, full, className, children, disabled, type = 'button', onPointerDown, ...rest },
  ref,
) {
  const reduce = useReducedMotion();
  const fancy = FANCY.includes(variant) && !reduce;
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 18, mass: 0.4 });
  const y = useSpring(my, { stiffness: 260, damping: 18, mass: 0.4 });
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!fancy || disabled || loading) return;
    const r = e.currentTarget.getBoundingClientRect();
    // Magnetic pull: the button leans a few pixels toward the cursor.
    mx.set(((e.clientX - r.left) / r.width - 0.5) * (full ? 6 : 10));
    my.set(((e.clientY - r.top) / r.height - 0.5) * 6);
  };
  const leave = () => {
    mx.set(0);
    my.set(0);
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (!fancy) return;
    const r = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setRipples((list) => [...list, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
    setTimeout(() => setRipples((list) => list.filter((p) => p.id !== id)), 650);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      style={fancy ? { x, y } : undefined}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerDown={down}
      className={cn(
        'group relative isolate inline-flex select-none items-center justify-center overflow-hidden font-semibold transition-[background,box-shadow,color,border-color] duration-200 disabled:pointer-events-none disabled:opacity-55',
        variants[variant],
        sizes[size],
        full && 'w-full',
        className,
      )}
      {...(rest as object)}
    >
      {fancy && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1/3 -z-0 w-1/4 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[520%]"
        />
      )}
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          aria-hidden
          className="pointer-events-none absolute size-6 rounded-full bg-white/50"
          style={{ left: r.x - 12, top: r.y - 12 }}
          initial={{ scale: 0, opacity: 0.6 }}
          animate={{ scale: 14, opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center justify-center gap-[inherit]">
        {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
        {children}
      </span>
    </motion.button>
  );
});
