import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { BusinessCardSkeleton } from '@/components/market/Market';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useFavorites } from '@/features/customer/api';
import { ProductCard, ProductCardSkeleton } from '@/features/customer/ui';
import { BusinessGrid } from './Home';

export default function FavoritesPage() {
  const { data, isPending, isError, error, refetch } = useFavorites();
  const [tab, setTab] = useState<'businesses' | 'products'>('businesses');
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">Favorites</h1>
      <div className="mt-5 inline-flex rounded-xl bg-stone-100 p-1">
        {(['businesses', 'products'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn('rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition-colors', tab === t ? 'bg-white text-ink shadow-soft' : 'text-stone-500 hover:text-ink')}
          >
            {t} {data && <span className="opacity-60">{data[t].length}</span>}
          </button>
        ))}
      </div>
      <div className="mt-5">
        {isPending ? (
          tab === 'businesses' ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <BusinessCardSkeleton key={i} />)}</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>
          )
        ) : tab === 'businesses' ? (
          data.businesses.length ? (
            <BusinessGrid list={data.businesses} />
          ) : (
            <Empty what="businesses" />
          )
        ) : data.products.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.products.map((p) => (
              <ProductCard key={p.product_id} p={p} showBusiness />
            ))}
          </div>
        ) : (
          <Empty what="products" />
        )}
      </div>
    </div>
  );
}

function Empty({ what }: { what: string }) {
  return (
    <EmptyState
      pose="curious"
      title={`No favorite ${what} yet`}
      message="Tap the heart on anything you love and it will be saved here."
      action={
        <Link to="/customer/explore" className="font-semibold text-brand-700 underline underline-offset-4">
          Explore businesses
        </Link>
      }
    />
  );
}
