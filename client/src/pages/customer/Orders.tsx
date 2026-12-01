import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Store } from 'lucide-react';
import { money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Skeleton } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useOrders } from '@/features/customer/api';
import { StatusBadge, dateTime } from '@/features/customer/ui';

const TABS = [
  { key: 'all', label: 'All', match: () => true },
  { key: 'active', label: 'On the way', match: (s: string) => s === 'Placed' || s === 'In Progress' },
  { key: 'done', label: 'Delivered', match: (s: string) => s === 'Delivered' },
  { key: 'cancelled', label: 'Cancelled', match: (s: string) => s === 'Cancelled' },
];

export default function OrdersPage() {
  const { data, isPending, isError, error, refetch } = useOrders();
  const [tab, setTab] = useState('all');
  const list = (data ?? []).filter((o) => TABS.find((t) => t.key === tab)!.match(o.status));

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">My orders</h1>
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
              tab === t.key ? 'bg-ink text-white' : 'border border-stone-200 bg-white text-ink-soft hover:border-brand-300',
            )}
          >
            {t.label}
            {data && <span className="ml-1.5 opacity-60">{data.filter((o) => t.match(o.status)).length}</span>}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {isError ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : isPending ? (
          Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28 rounded-card" />)
        ) : list.length === 0 ? (
          <EmptyState
            pose="sleepy"
            title={data!.length ? 'No orders here' : 'No orders yet'}
            message={data!.length ? 'Try another tab.' : 'Explore businesses to place your first order.'}
            action={
              !data!.length && (
                <Link to="/customer/explore" className="font-semibold text-brand-700 underline underline-offset-4">
                  Explore businesses
                </Link>
              )
            }
          />
        ) : (
          list.map((o, i) => (
            <motion.div key={o.order_id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Link
                to={`/customer/orders/${o.order_id}`}
                className="group flex items-center gap-4 rounded-card border border-stone-200/80 bg-white p-4 shadow-card transition-shadow hover:shadow-lift"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-bold text-ink">Order #{o.order_id}</span>
                    <StatusBadge status={o.status} />
                    <span className="text-xs text-stone-500">{dateTime(o.order_date)}</span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-sm font-semibold text-ink-soft">
                    <Store className="size-4 shrink-0 text-brand-600" aria-hidden /> {o.businesses.join(' + ')}
                  </p>
                  <p className="mt-0.5 truncate text-sm text-stone-500">{o.items.map((x) => `${x.quantity}× ${x.product_name}`).join(', ')}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-ink tabular">{money(o.total_amount)}</p>
                  <p className="text-xs text-stone-500">{o.payment_method}</p>
                  {o.refunded_amount > 0 && <p className="text-xs font-semibold text-teal-700">Refunded {money(o.refunded_amount)}</p>}
                </div>
                <ChevronRight className="size-5 text-stone-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden />
              </Link>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
