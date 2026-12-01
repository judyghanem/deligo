import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { BusinessCardSkeleton, CategoryTile } from '@/components/market/Market';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';
import { useExplore } from '@/features/customer/api';
import { BusinessGrid } from './Home';

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const [text, setText] = useState(q);
  const categories = useQuery({
    queryKey: ['public', 'categories'],
    queryFn: () => api.get<{ categories: { category: string; business_count: number }[] }>('/public/showcase'),
    staleTime: 5 * 60_000,
  });
  const res = useExplore(q, category);

  // Debounced search: update the URL (and the query) 300 ms after typing stops.
  useEffect(() => {
    const t = setTimeout(() => {
      if (text.trim() === q) return;
      const next = new URLSearchParams();
      if (text.trim()) next.set('q', text.trim());
      setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(t);
  }, [text, q, setParams]);

  const pick = (c: string) => {
    setText('');
    setParams(c === category ? {} : { category: c });
  };

  const heading = q ? `Results for “${q}”` : category ? category : `Businesses in ${res.data?.zone ?? 'your zone'}`;

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">Explore</h1>
      <p className="mt-1 text-ink-soft">Search by name in your zone, or browse by what you need.</p>

      <div className="mt-5 flex items-center gap-2 rounded-[0.9rem] border border-stone-200 bg-white p-1.5 pl-4 shadow-card focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-100">
        <Search className="size-5 text-stone-400" aria-hidden />
        <label htmlFor="explore-search" className="sr-only">
          Search businesses
        </label>
        <input
          id="explore-search"
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search businesses by name…"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-[0.95rem] placeholder:text-stone-400 focus:outline-none"
        />
        {res.isFetching && <Loader2 className="size-4 animate-spin text-brand-500" aria-label="Searching" />}
        {text && (
          <button onClick={() => setText('')} className="grid size-9 place-items-center rounded-lg text-stone-400 hover:bg-stone-100" aria-label="Clear search">
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="-mx-4 mt-5 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0 lg:grid-cols-10 [&::-webkit-scrollbar]:hidden">
        {(categories.data?.categories ?? []).map((c) => (
          <CategoryTile key={c.category} name={c.category} active={c.category === category} onClick={() => pick(c.category)} />
        ))}
      </div>

      <div className="mt-8 flex items-end justify-between">
        <h2 className="font-display text-xl font-bold text-ink">{heading}</h2>
        {res.data && <span className="text-sm text-stone-500">{res.data.businesses.length} found</span>}
      </div>
      {category && (
        <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-500">
          <MapPin className="size-4 text-coral-500" aria-hidden /> Businesses in your zone come first; others are sorted by their zone’s delivery speed.
        </p>
      )}

      <div className="mt-4">
        {res.isError ? (
          <ErrorState error={res.error} onRetry={() => res.refetch()} />
        ) : res.isPending ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <BusinessCardSkeleton key={i} />)}</div>
        ) : !res.data.hasAddress ? (
          <EmptyState pose="curious" title="Add an address first" message="Your active address decides which businesses deliver to you." action={<Button onClick={() => navigate('/customer/profile')}>Add address</Button>} />
        ) : res.data.businesses.length === 0 ? (
          <EmptyState
            pose="curious"
            title="Nothing found"
            message={q ? `No business in your zone matches “${q}”. Try another name or browse a category.` : 'No businesses here yet.'}
          />
        ) : (
          <BusinessGrid list={res.data.businesses} />
        )}
      </div>
    </div>
  );
}
