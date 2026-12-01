import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  AtSign,
  BadgeCheck,
  BarChart3,
  Bike,
  Calendar,
  Crown,
  Gauge,
  Hash,
  Lock,
  Mail,
  MapPin,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Timer,
  TrendingUp,
  Truck,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  ROLES,
  ROLE_LABEL,
  VEHICLE_TYPES,
  customerRegisterSchema,
  loginSchema,
  partnerRegisterSchema,
  riderRegisterSchema,
  type Role,
  type SessionUser,
  type Zone,
} from '@deligo/shared';
import { Mascot } from '@/brand/Mascot';
import { NightBackdrop } from '@/brand/DeliveryNetwork';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { api, ApiError } from '@/lib/api';
import { HOME_PATH, sessionKey, useSession } from '@/lib/session';
import { useZodForm } from '@/lib/useZodForm';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Surface';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';

/* ---------------------------------------------------------------- copy */

type Benefit = { icon: LucideIcon; label: string; tone: keyof typeof CHIP };
const CHIP = {
  brand: 'bg-brand-100 text-brand-700',
  coral: 'bg-coral-50 text-coral-600',
  mint: 'bg-mint-50 text-teal-700',
  sky: 'bg-sky-50 text-sky-500',
  sun: 'bg-sun-50 text-sun-700',
};

const SIDE: Record<Role, { lead: string; text: string; benefits: Benefit[] }> = {
  customer: {
    lead: 'Local favorites, delivered with',
    text: 'Order food, pharmacy and more from businesses in your zone, and follow every part of your order to your door.',
    benefits: [
      { icon: Store, label: 'Businesses in your zone', tone: 'brand' },
      { icon: ShoppingBag, label: 'One cart, many businesses', tone: 'coral' },
      { icon: Truck, label: 'Live order tracking', tone: 'mint' },
      { icon: Wallet, label: 'Vouchers & wallet', tone: 'sky' },
    ],
  },
  partner: {
    lead: 'Grow your business with',
    text: 'Reach more customers, manage your products, and get fast, reliable deliveries across your zone.',
    benefits: [
      { icon: BarChart3, label: 'More customers', tone: 'brand' },
      { icon: Store, label: 'Easy business management', tone: 'coral' },
      { icon: Bike, label: 'Reliable delivery network', tone: 'mint' },
      { icon: TrendingUp, label: 'Live performance reports', tone: 'sky' },
    ],
  },
  rider: {
    lead: 'Ride, deliver and earn with',
    text: 'Go online when it suits you, see exactly what to do next, and track your earnings and ratings.',
    benefits: [
      { icon: Timer, label: 'Go online anytime', tone: 'mint' },
      { icon: Truck, label: 'Clear next delivery', tone: 'brand' },
      { icon: Receipt, label: 'Earnings per delivery', tone: 'sun' },
      { icon: Gauge, label: 'Speed & rating insights', tone: 'sky' },
    ],
  },
  admin: {
    lead: 'Keep the platform running with',
    text: 'Approve businesses, manage zones and vouchers, and see how the platform is doing today.',
    benefits: [
      { icon: ShieldCheck, label: 'Business governance', tone: 'brand' },
      { icon: MapPin, label: 'Zones & delivery fees', tone: 'mint' },
      { icon: Users, label: 'Customers & vouchers', tone: 'coral' },
      { icon: BarChart3, label: 'Platform health', tone: 'sky' },
    ],
  },
};

const SUBTITLE: Record<Role, { login: string; register: string }> = {
  customer: { login: 'Log in to order from businesses in your zone.', register: 'Sign up to start ordering from local businesses on DeliGo.' },
  partner: { login: 'Log in to manage your business on DeliGo.', register: 'Register as a business partner and start selling on DeliGo.' },
  rider: { login: 'Log in to see your next delivery.', register: 'Register as a rider and start delivering with DeliGo.' },
  admin: { login: 'Admin accounts are created by a Super Admin.', register: '' },
};

/* ---------------------------------------------------------------- role switch */

const ROLE_UI: Record<Role, { icon: LucideIcon; idle: string; active: string }> = {
  customer: { icon: User, idle: 'bg-lavender-soft text-periwinkle hover:bg-lavender', active: 'bg-periwinkle text-white' },
  partner: { icon: Store, idle: 'bg-brand-50 text-brand-700 hover:bg-brand-100', active: 'bg-gradient-to-r from-brand-600 to-brand-700 text-white' },
  rider: { icon: Bike, idle: 'bg-mint-50 text-teal-700 hover:bg-mint-100', active: 'bg-teal-700 text-white' },
  admin: { icon: Crown, idle: 'bg-sun-50 text-sun-700 hover:bg-sun-100', active: 'bg-sun-400 text-ink' },
};

function RoleSwitch({ role, mode }: { role: Role; mode: 'login' | 'register' }) {
  return (
    <div role="tablist" aria-label="Account type" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {ROLES.map((r) => {
        const ui = ROLE_UI[r];
        const active = r === role;
        return (
          <Link
            key={r}
            role="tab"
            aria-selected={active}
            to={`/auth/${r}/${r === 'admin' ? 'login' : mode}`}
            className={cn(
              'relative flex h-11 items-center justify-center gap-2 overflow-hidden rounded-[0.7rem] text-sm font-semibold transition-colors',
              active ? 'text-white' : ui.idle,
            )}
          >
            {active && (
              <motion.span
                layoutId="role-fill"
                className={cn('absolute inset-0 shadow-card', ui.active)}
                transition={{ type: 'spring', stiffness: 480, damping: 38 }}
              />
            )}
            <ui.icon className={cn('relative size-4', active && r === 'admin' && 'text-ink')} aria-hidden />
            <span className={cn('relative', active && r === 'admin' && 'text-ink')}>{ROLE_LABEL[r]}</span>
          </Link>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- page */

export default function AuthPage() {
  const params = useParams();
  const role = (ROLES as readonly string[]).includes(params.role ?? '') ? (params.role as Role) : null;
  const mode = params.mode === 'register' ? 'register' : 'login';
  const { data: user } = useSession();
  const [welcome, setWelcome] = useState<string | null>(null);

  if (!role) return <Navigate to="/" replace />;
  if (role === 'admin' && mode === 'register') return <Navigate to="/auth/admin/login" replace />;
  if (user && !welcome) return <Navigate to={HOME_PATH[user.role]} replace />;

  const side = SIDE[role];

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#120B33]">
      {/* Interactive night-city delivery network: move the cursor to light up the routes. */}
      <NightBackdrop className="fixed inset-0" />

      <PublicHeader loginRole={role} tone="dark" />

      <main className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-8 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pt-12">
        {/* Brand side */}
        <aside className="hidden flex-col self-start text-white lg:sticky lg:top-24 lg:flex">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80 backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-400 opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-mint-400" />
            </span>
            Live delivery network · move your cursor
          </span>
          <h1 className="mt-5 font-display text-[3.5rem] font-bold leading-[1.02] tracking-[-0.035em]">
            {side.lead}{' '}
            <span className="relative inline-block text-shimmer">
              DeliGo
              <Underline className="absolute -bottom-3 left-0 h-4 w-[110%]" />
            </span>
          </h1>
          <p className="mt-7 max-w-md text-[1.05rem] leading-relaxed text-white/70">{side.text}</p>
          <ul className="mt-7 grid max-w-lg grid-cols-2 gap-3">
            {side.benefits.map((b, i) => (
              <motion.li
                key={b.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.06 }}
                whileHover={{ y: -3 }}
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3 text-[0.9rem] font-semibold backdrop-blur transition-colors hover:border-mint-400/50 hover:bg-white/10"
              >
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', CHIP[b.tone])}>
                  <b.icon className="size-[1.1rem]" aria-hidden />
                </span>
                {b.label}
              </motion.li>
            ))}
          </ul>

          {/* Mascot stage: orbit rings + floating feature chips */}
          <div className="relative mt-6 h-72">
            <div className="absolute bottom-4 left-1/2 h-16 w-80 -translate-x-1/2 rounded-[50%] bg-brand-500/40 blur-2xl" aria-hidden />
            <motion.div
              className="absolute bottom-0 left-1/2 h-24 w-[26rem] -translate-x-1/2 rounded-[50%] border border-white/15"
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
              aria-hidden
            >
              <span className="absolute -top-1 left-1/2 size-2 rounded-full bg-mint-400 shadow-[0_0_12px_#2DD4BF]" />
            </motion.div>
            <div className="absolute bottom-3 left-1/2 -translate-x-[44%]">
              <Mascot pose={role === 'admin' ? 'confident' : 'delivery'} size={role === 'admin' ? 160 : 270} interactive />
            </div>
            <FloatChip className="left-0 top-8" delay={0} icon={Truck} label="Live tracking" />
            <FloatChip className="right-4 top-0" delay={1.2} icon={MapPin} label="Zone delivery" tone="coral" />
          </div>
        </aside>

        {/* Form card with an animated gradient edge */}
        <div className="relative self-start">
          <div
            className="absolute -inset-[1.5px] rounded-[1.6rem] bg-[linear-gradient(120deg,#A78BFA,#2DD4BF,#FF9FAE,#A78BFA)] bg-[length:300%_300%] opacity-90 [animation:shimmer-text_8s_linear_infinite]"
            aria-hidden
          />
          <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-brand-500/30 blur-3xl" aria-hidden />
        <section className="relative rounded-panel bg-white p-6 sm:p-9">
          <Squiggle className="absolute right-8 top-8 hidden h-7 w-9 sm:block" />
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-[1.9rem] font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[2.1rem]">
                {mode === 'register' ? `Create your ${ROLE_LABEL[role]} account` : 'Welcome back'}
              </h2>
              <p className="mt-1.5 text-[0.95rem] text-ink-soft">{SUBTITLE[role][mode]}</p>
            </div>
            {mode === 'login' && (
              <div className="-mt-2 shrink-0 sm:mr-10">
                <Mascot pose="happy" size={64} />
              </div>
            )}
          </div>

          <div className="mt-6">
            <RoleSwitch role={role} mode={mode} />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${role}-${mode}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mt-6"
            >
              {mode === 'login' ? (
                <LoginForm role={role} />
              ) : (
                <RegisterForm role={role as 'customer' | 'partner' | 'rider'} onRegistered={setWelcome} />
              )}
            </motion.div>
          </AnimatePresence>

          {role !== 'admin' && (
            <p className="mt-6 text-center text-sm text-ink-soft">
              {mode === 'login' ? 'New to DeliGo? ' : 'Already have an account? '}
              <Link
                to={`/auth/${role}/${mode === 'login' ? 'register' : 'login'}`}
                className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
              >
                {mode === 'login' ? 'Create an account' : 'Log in'}
              </Link>
            </p>
          )}
        </section>
        </div>
      </main>

      <AnimatePresence>{welcome && <WelcomeOverlay name={welcome} />}</AnimatePresence>
    </div>
  );
}

/* ---------------------------------------------------------------- decorations */

function FloatChip({ className, delay, icon: Icon, label, tone = 'mint' }: { className: string; delay: number; icon: LucideIcon; label: string; tone?: 'mint' | 'coral' }) {
  return (
    <motion.div
      className={cn(
        'absolute flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md',
        className,
      )}
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay }}
      aria-hidden
    >
      <span className={cn('grid size-6 place-items-center rounded-md', tone === 'mint' ? 'bg-mint-400 text-navy' : 'bg-coral-400 text-white')}>
        <Icon className="size-3.5" />
      </span>
      {label}
    </motion.div>
  );
}

function Squiggle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 30" className={className} aria-hidden fill="none" strokeLinecap="round" strokeWidth="3.2">
      <path d="M6 4 L9 12" stroke="#7C3AED" />
      <path d="M17 13 L27 7" stroke="#7C3AED" />
      <path d="M20 24 L32 24" stroke="#2DD4BF" />
    </svg>
  );
}

function Underline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 16" preserveAspectRatio="none" className={className} aria-hidden fill="none">
      <path d="M4 10 Q60 2 120 8 T216 6" stroke="#2DD4BF" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Registration success: Gogo celebrates, then we continue to the user's home. */
function WelcomeOverlay({ name }: { name: string }) {
  return (
    <motion.div
      className="fixed inset-0 z-[95] grid place-items-center bg-paper/85 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="status"
      aria-live="polite"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="flex flex-col items-center rounded-panel border border-stone-200 bg-white px-10 py-8 text-center shadow-lift"
      >
        <Mascot pose="celebrate" size={130} />
        <p className="mt-3 font-display text-2xl font-bold text-ink">Welcome to DeliGo, {name}!</p>
        <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-soft">
          <Sparkles className="size-4 text-brand-500" aria-hidden /> Your account is ready. Taking you in…
        </p>
      </motion.div>
    </motion.div>
  );
}

/* ---------------------------------------------------------------- forms */

function useSignedIn() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  return (user: SessionUser, message?: string) => {
    qc.setQueryData(sessionKey, user);
    if (message) toast.success(message);
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from && from.startsWith(HOME_PATH[user.role]) ? from : HOME_PATH[user.role], { replace: true });
  };
}

function FormError({ error }: { error: ApiError | null }) {
  if (!error || error.failure.fields) return null;
  const f = error.failure;
  return (
    <Alert tone="danger" title={f.title} fix={f.fix}>
      {f.message !== f.title ? f.message : undefined}
    </Alert>
  );
}

function LoginForm({ role }: { role: Role }) {
  const form = useZodForm(loginSchema, { username: '', password: '' });
  const signedIn = useSignedIn();
  const [failure, setFailure] = useState<ApiError | null>(null);
  const m = useMutation({
    mutationFn: (body: unknown) => api.post<SessionUser>(`/auth/${role}/login`, body),
    onSuccess: (r) => signedIn(r.data, r.message),
    onError: (e) => {
      form.applyServerErrors(e);
      setFailure(e instanceof ApiError ? e : null);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const data = form.validate();
    if (data) m.mutate(data);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <FormError error={failure} />
      <Input label="Username" requiredMark icon={<AtSign />} autoComplete="username" autoFocus placeholder="your.username" {...form.bind('username')} />
      <Input label="Password" requiredMark icon={<Lock />} type="password" autoComplete="current-password" placeholder="••••••••" {...form.bind('password')} />
      <CTA loading={m.isPending}>Log in</CTA>
    </form>
  );
}

const REGISTER_SCHEMA = {
  customer: customerRegisterSchema,
  partner: partnerRegisterSchema,
  rider: riderRegisterSchema,
};

function RegisterForm({ role, onRegistered }: { role: 'customer' | 'partner' | 'rider'; onRegistered: (name: string) => void }) {
  const isRider = role === 'rider';
  const reduce = useReducedMotion();
  const form = useZodForm(REGISTER_SCHEMA[role], {
    first_name: '',
    middle_name: '',
    last_name: '',
    username: '',
    email: '',
    password: '',
    phone: '',
    dob: '',
    vehicle_type: '',
    plate_no: '',
    license_no: '',
    zone_id: '',
  });
  const zones = useQuery({
    queryKey: ['zones'],
    queryFn: () => api.get<Zone[]>('/lookup/zones'),
    enabled: isRider,
    staleTime: 5 * 60_000,
  });
  const signedIn = useSignedIn();
  const [failure, setFailure] = useState<ApiError | null>(null);
  const [done, setDone] = useState<{ user: SessionUser; message?: string } | null>(null);

  // Let Gogo celebrate briefly before moving on.
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => signedIn(done.user, done.message), reduce ? 500 : 1500);
    return () => clearTimeout(t);
  }, [done, reduce, signedIn]);

  const m = useMutation({
    mutationFn: (body: unknown) => api.post<SessionUser>(`/auth/${role}/register`, body),
    onSuccess: (r) => {
      onRegistered(String(form.values.first_name));
      setDone({ user: r.data, message: r.message });
    },
    onError: (e) => {
      form.applyServerErrors(e);
      setFailure(e instanceof ApiError ? e : null);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const data = form.validate();
    if (data) m.mutate(data);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <FormError error={failure} />
      <Row>
        <Input label="First name" requiredMark icon={<User />} autoComplete="given-name" placeholder="Layla" {...form.bind('first_name')} />
        <Input label="Last name" requiredMark icon={<User />} autoComplete="family-name" placeholder="Hassan" {...form.bind('last_name')} />
      </Row>
      <Input label="Middle name" optional icon={<User />} autoComplete="additional-name" {...form.bind('middle_name')} />
      <Row>
        <Input label="Username" requiredMark icon={<AtSign />} autoComplete="username" placeholder="laylahassan" {...form.bind('username')} />
        <Input
          label="Phone number"
          requiredMark
          adornment={<FlagEG />}
          inputMode="numeric"
          maxLength={11}
          placeholder="01012345678"
          autoComplete="tel"
          hint="11 digits"
          {...form.bind('phone')}
        />
      </Row>
      <Input label="Email" requiredMark icon={<Mail />} type="email" autoComplete="email" placeholder="you@example.com" {...form.bind('email')} />
      <Row>
        <Input label="Password" requiredMark icon={<Lock />} type="password" autoComplete="new-password" hint="At least 6 characters" {...form.bind('password')} />
        <Input label="Date of birth" optional icon={<Calendar />} type="date" max={new Date().toISOString().slice(0, 10)} {...form.bind('dob')} />
      </Row>

      {isRider && (
        <fieldset className="mt-1 flex flex-col gap-4 rounded-card border border-mint-100 bg-mint-50/40 p-4">
          <legend className="px-1.5 text-[0.82rem] font-bold text-teal-700">Vehicle & zone</legend>
          <Row>
            <Select label="Vehicle type" requiredMark icon={<Bike />} options={VEHICLE_TYPES.map((v) => ({ value: v, label: v }))} {...form.bind('vehicle_type')} />
            <Select
              label="Zone you ride in"
              requiredMark
              icon={<MapPin />}
              placeholder={zones.isPending ? 'Loading zones…' : 'Choose a zone'}
              options={(zones.data ?? []).map((z) => ({ value: z.zone_id, label: z.zone_name }))}
              {...form.bind('zone_id')}
              error={form.errors.zone_id ?? (zones.isError ? 'Zones could not load. Refresh the page.' : undefined)}
            />
          </Row>
          <Row>
            <Input label="Plate number" requiredMark icon={<Hash />} placeholder="MAA-1234" {...form.bind('plate_no')} />
            <Input label="License number" requiredMark icon={<BadgeCheck />} {...form.bind('license_no')} />
          </Row>
        </fieldset>
      )}

      <CTA loading={m.isPending || !!done}>Create {ROLE_LABEL[role]} Account</CTA>
    </form>
  );
}

/** Drawn flag (Windows browsers do not render flag emoji). Phone numbers are local 11-digit Egyptian numbers. */
function FlagEG() {
  return (
    <svg viewBox="0 0 18 12" className="h-3 w-[1.15rem] rounded-[2px] ring-1 ring-stone-200" role="img" aria-label="Egypt">
      <rect width="18" height="4" fill="#CE1126" />
      <rect y="4" width="18" height="4" fill="#fff" />
      <rect y="8" width="18" height="4" fill="#111" />
      <circle cx="9" cy="6" r="1.2" fill="#C09300" />
    </svg>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

function CTA({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <Button type="submit" size="lg" full loading={loading} className="group mt-2 h-[3.25rem] text-base">
      {children}
      {!loading && <ArrowRight className="size-[1.1rem] transition-transform group-hover:translate-x-0.5" aria-hidden />}
    </Button>
  );
}
