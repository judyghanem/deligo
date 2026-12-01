// Admin home (3.2.a) + platform health (3.3.a): "is the platform healthy today, is
// anything wrong?" Platform_Health_Snapshot + Reconcile_Order_Totals.
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowRight,
  BarChart3,
  Bike,
  CheckCircle2,
  Clock,
  Hourglass,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import { money } from '@/lib/api';
import { Mascot } from '@/brand/Mascot';
import { Badge, Card, Skeleton } from '@/components/ui/Surface';
import { ErrorState } from '@/components/ui/States';
import { useAdminProfile, useDashboard } from '@/features/admin/api';
import { KpiTile, fmtMin } from '@/features/admin/ui';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function Hello() {
  const { data: p, isPending, isError, error, refetch } = useAdminProfile();
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <section className="relative overflow-hidden rounded-panel bg-navy px-6 py-6 text-white shadow-lift sm:px-8">
      <div className="absolute -right-16 -top-24 size-72 rounded-full bg-brand-600/40 blur-3xl" aria-hidden />
      <div className="absolute -bottom-24 left-1/3 size-64 rounded-full bg-mint-400/15 blur-3xl" aria-hidden />
      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/50">Operations · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          {isPending ? (
            <Skeleton className="mt-2 h-9 w-64 bg-white/10" />
          ) : (
            <h1 className="mt-1 font-display text-[2rem] font-bold leading-tight tracking-[-0.03em]">
              {greeting()}, {p.admin_name.split(' ')[0]}
            </h1>
          )}
          {p && (
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
                <ShieldCheck className="size-3.5 text-mint-300" aria-hidden /> {p.role}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
                <MapPin className="size-3.5 text-coral-300" aria-hidden /> {p.zone_name ? `Zone: ${p.zone_name}` : 'All zones'}
              </span>
            </div>
          )}
        </div>
        <div className="hidden shrink-0 sm:block">
          <Mascot pose="welcome" size={96} />
        </div>
      </div>
    </section>
  );
}

const INSIGHTS = [
  { to: '/admin/analytics?tab=zones', title: 'Zone comparison', text: 'Which zone is strongest, which needs help', icon: MapPin },
  { to: '/admin/analytics?tab=revenue', title: 'Revenue of a day', text: 'Where the money came from', icon: TrendingUp },
  { to: '/admin/analytics?tab=riders', title: 'Riders', text: 'Best of the period, who is falling behind', icon: Bike },
  { to: '/admin/analytics?tab=market', title: 'Market', text: 'What sells, which businesses customers love', icon: Star },
];

export default function AdminDashboard() {
  const { data, isPending, isError, error, refetch } = useDashboard();
  const { data: profile } = useAdminProfile();
  const isSuper = profile?.role === 'Super Admin';
  const h = data?.health;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Hello />

      {isError ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} />
        </Card>
      ) : (
        <>
          {/* Reconcile first: a mismatch is the one thing the admin must not miss. */}
          {isPending ? (
            <Skeleton className="h-20 rounded-card" />
          ) : data.mismatches.length > 0 ? (
            <motion.section
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="rounded-card border-2 border-danger bg-danger-soft p-5"
            >
              <div className="flex items-start gap-3">
                <AlertOctagon className="mt-0.5 size-6 shrink-0 text-danger" aria-hidden />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-bold text-coral-700">
                    {data.mismatches.length} order{data.mismatches.length > 1 ? 's do' : ' does'} not add up
                  </h2>
                  <p className="text-sm text-coral-700/90">
                    Reconcile_Order_Totals found orders whose total differs from their parts minus the discount, or from the payment. Check them before closing the day.
                  </p>
                  <div className="mt-3 overflow-hidden rounded-xl border border-coral-100 bg-white">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-coral-50 text-left text-xs font-semibold uppercase tracking-wider text-coral-700">
                          <th className="px-3 py-2">Order</th>
                          <th className="px-3 py-2 text-right">Expected</th>
                          <th className="px-3 py-2 text-right">Order total</th>
                          <th className="px-3 py-2 text-right">Paid</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.mismatches.map((m) => (
                          <tr key={m.order_id} className="border-t border-coral-50">
                            <td className="px-3 py-2 font-semibold text-ink">#{m.order_id}</td>
                            <td className="px-3 py-2 text-right tabular">{money(m.expected_total)}</td>
                            <td className="px-3 py-2 text-right tabular">{money(m.order_total)}</td>
                            <td className="px-3 py-2 text-right tabular">{m.payment_amount === null ? 'No payment' : money(m.payment_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </motion.section>
          ) : (
            <section className="flex items-center gap-3 rounded-card border border-mint-200 bg-mint-50 px-5 py-4" role="status">
              <CheckCircle2 className="size-6 shrink-0 text-teal-600" aria-hidden />
              <div>
                <p className="font-semibold text-teal-700">All order totals match</p>
                <p className="text-sm text-teal-700/80">Every order equals its parts and delivery fees minus the discount, and matches its payment.</p>
              </div>
            </section>
          )}

          <section aria-labelledby="today">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="today" className="font-display text-xl font-semibold text-ink">
                Today on DeliGo
              </h2>
              <span className="text-xs text-stone-500">Platform_Health_Snapshot · refreshes every minute</span>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <KpiTile label="Active businesses" value={h?.active_businesses} icon={Store} loading={isPending} />
              <KpiTile label="Riders available" value={h?.available_riders} icon={Bike} tone="mint" loading={isPending} hint={h?.available_riders === 0 ? 'No rider can take orders' : undefined} />
              <KpiTile label="Orders today" value={h?.orders_today} icon={ShoppingBag} tone="powder" loading={isPending} />
              <KpiTile label="Avg delivery today" value={fmtMin(h?.avg_delivery_time_today)} icon={Clock} tone="sun" loading={isPending} hint={h && h.avg_delivery_time_today === null ? 'No delivery finished today' : undefined} />
              <KpiTile
                label="Low ratings today"
                value={h?.low_ratings_today}
                icon={Star}
                tone="coral"
                loading={isPending}
                hint={h ? (h.low_ratings_today > 0 ? 'Ratings of 1–2 stars' : 'No 1–2 star ratings') : undefined}
              />
            </div>
            {h && h.orders_today === 0 && (
              <p className="mt-3 text-sm text-stone-500">
                No orders were placed today yet. The sample orders are from September 2026 — open the insights below for that period.
              </p>
            )}
          </section>

          {data && data.pending_count > 0 && (
            <Link
              to="/admin/businesses"
              className="group flex items-center gap-4 rounded-card border border-amber-200 bg-warning-soft p-4 transition-shadow hover:shadow-card"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-white text-warning">
                <Hourglass className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-amber-900">
                  {data.pending_count} business{data.pending_count > 1 ? 'es are' : ' is'} waiting for approval
                </span>
                <span className="block text-sm text-amber-900/80">
                  {isSuper ? 'You can decide on all of them.' : `${data.pending_in_my_zone} in your zone.`}
                </span>
              </span>
              <ArrowRight className="size-5 text-warning transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          )}
        </>
      )}

      <section aria-labelledby="insights">
        <h2 id="insights" className="mb-3 flex items-center gap-2 font-display text-xl font-semibold text-ink">
          <BarChart3 className="size-5 text-brand-600" aria-hidden /> Zones &amp; insights
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {INSIGHTS.map((i) => (
            <Link key={i.to} to={i.to} className="group rounded-card border border-stone-200/80 bg-white p-4 shadow-card transition-shadow hover:shadow-lift">
              <i.icon className="size-5 text-brand-600" aria-hidden />
              <p className="mt-3 font-semibold text-ink">{i.title}</p>
              <p className="text-sm text-stone-500">{i.text}</p>
            </Link>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/admin/zones">
            <Badge tone="lavender">
              <MapPin className="size-3.5" aria-hidden /> Zones & delivery fees
            </Badge>
          </Link>
          <Link to="/admin/admins">
            <Badge tone="lavender">
              <Users className="size-3.5" aria-hidden /> {isSuper ? 'Manage admins' : 'Admin team'}
            </Badge>
          </Link>
        </div>
      </section>
    </div>
  );
}
