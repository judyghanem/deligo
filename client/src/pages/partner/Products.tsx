import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Pencil, Plus, Search, Tag } from 'lucide-react';
import { productSchema, type MyProduct } from '@deligo/shared';
import { artFor } from '@/brand/art';
import { api, money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useZodForm } from '@/lib/useZodForm';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useMyBusiness, useMyProducts, usePartnerAction } from '@/features/partner/api';
import { PageTitle } from '@/features/partner/ui';
import { Price } from '@/features/customer/ui';

type Filter = 'all' | 'available' | 'hidden' | 'discounted';

export default function PartnerProductsPage() {
  const biz = useMyBusiness();
  const { data, isPending, isError, error, refetch } = useMyProducts();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<MyProduct | 'new' | null>(null);
  const [discounting, setDiscounting] = useState<MyProduct | null>(null);

  const list = useMemo(
    () =>
      (data ?? []).filter(
        (p) =>
          (filter === 'all' ||
            (filter === 'available' && p.is_available) ||
            (filter === 'hidden' && !p.is_available) ||
            (filter === 'discounted' && p.discount_amount > 0)) &&
          (!q || `${p.product_name} ${p.category}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [data, filter, q],
  );

  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (biz.isError) return <ErrorState error={biz.error} onRetry={() => biz.refetch()} />;
  if (biz.data === null)
    return (
      <EmptyState
        pose="curious"
        title="Register your business first"
        message="You can add products once your business is registered."
        action={
          <Link to="/partner/business">
            <Button>Register business</Button>
          </Link>
        }
      />
    );
  const suspended = biz.data?.status === 'Suspended';

  return (
    <div>
      <PageTitle
        title="Products"
        sub="Add and edit products, hide what is out of stock, and run discounts."
        action={
          <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')} disabled={suspended}>
            Add product
          </Button>
        }
      />
      {suspended && (
        <p className="mb-4 rounded-xl border border-coral-100 bg-coral-50 p-3 text-sm font-semibold text-coral-700">
          Your business is suspended, so products cannot be added, edited or reactivated.
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex h-10 min-w-56 flex-1 items-center gap-2 rounded-[0.7rem] border border-stone-200 bg-white px-3 focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-100 sm:max-w-xs">
          <Search className="size-4 text-stone-400" aria-hidden />
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <input id="product-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none" />
        </div>
        {(['all', 'available', 'hidden', 'discounted'] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize transition-colors',
              filter === f ? 'bg-ink text-white' : 'border border-stone-200 bg-white text-ink-soft hover:border-brand-300',
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-36" />)}</div>
      ) : !list.length ? (
        <EmptyState pose="sleepy" title={data?.length ? 'No products match' : 'No products yet'} message={data?.length ? 'Try another filter.' : 'Add your first product so customers can order it.'} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <ProductTile key={p.product_id} p={p} suspended={suspended} onEdit={() => setEditing(p)} onDiscount={() => setDiscounting(p)} />
          ))}
        </div>
      )}

      {editing && <ProductModal product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {discounting && <DiscountModal product={discounting} onClose={() => setDiscounting(null)} />}
    </div>
  );
}

function ProductTile({ p, suspended, onEdit, onDiscount }: { p: MyProduct; suspended: boolean; onEdit: () => void; onDiscount: () => void }) {
  const art = artFor(p.category);
  const toggle = usePartnerAction((v: { is_available: boolean }) => api.patch(`/partner/products/${p.product_id}/status`, v));
  return (
    <motion.article layout className={cn('flex flex-col rounded-card border bg-white p-4 shadow-card transition-opacity', p.is_available ? 'border-stone-200/80' : 'border-dashed border-stone-300 opacity-75')}>
      <div className="flex items-start gap-3">
        <span className={cn('grid size-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-3xl', art.tint)} aria-hidden>
          {art.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-ink">{p.product_name}</p>
          <p className="text-xs font-semibold text-brand-700">{p.category}</p>
          <Price final={p.final_price} original={p.price} className="mt-1" />
        </div>
        <Switch
          checked={p.is_available}
          disabled={toggle.isPending || (suspended && !p.is_available)}
          onChange={(v) => toggle.mutate({ is_available: v })}
          label={`${p.product_name} available`}
        />
      </div>
      {p.description && <p className="mt-3 line-clamp-2 text-sm text-stone-500">{p.description}</p>}
      <div className="mt-auto flex gap-2 pt-4">
        <Button size="sm" variant="outline" icon={<Pencil className="size-3.5" />} onClick={onEdit} disabled={suspended}>
          Edit
        </Button>
        <Button size="sm" variant="soft" icon={<Tag className="size-3.5" />} onClick={onDiscount}>
          {p.discount_amount > 0 ? `Discount ${money(p.discount_amount)}` : 'Set discount'}
        </Button>
      </div>
    </motion.article>
  );
}

function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-teal-600' : 'bg-stone-300')}
    >
      <motion.span layout className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow', checked ? 'right-0.5' : 'left-0.5')} />
    </button>
  );
}

function ProductModal({ product, onClose }: { product: MyProduct | null; onClose: () => void }) {
  const form = useZodForm(productSchema, {
    name: product?.product_name ?? '',
    description: product?.description ?? '',
    category: product?.category ?? '',
    price: product ? String(product.price) : '',
    is_available: product ? product.is_available : true,
  });
  const save = usePartnerAction((v: unknown) => (product ? api.put(`/partner/products/${product.product_id}`, v) : api.post('/partner/products', v)), { onSuccess: onClose });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const d = form.validate();
    if (d) save.mutate(d, { onError: (err) => form.applyServerErrors(err) });
  };
  return (
    <Modal open onClose={onClose} title={product ? `Edit ${product.product_name}` : 'Add a product'}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input label="Name" requiredMark maxLength={100} {...form.bind('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Category" requiredMark maxLength={50} placeholder="Pizza, Desserts, Vitamins…" {...form.bind('category')} />
          <Input label="Price (EGP)" requiredMark type="number" min={0.01} step="0.01" {...form.bind('price')} />
        </div>
        <Input label="Description" optional maxLength={255} {...form.bind('description')} />
        <label className="flex items-center gap-3 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            checked={!!form.values.is_available}
            onChange={(e) => form.set('is_available', e.target.checked)}
            className="size-4 rounded accent-brand-600"
          />
          Available to customers
        </label>
        {product && product.discount_amount > 0 && <p className="text-xs text-stone-500">This product has a {money(product.discount_amount)} discount; the price must stay at least twice that.</p>}
        <Button type="submit" full loading={save.isPending}>
          {product ? 'Save product' : 'Add product'}
        </Button>
      </form>
    </Modal>
  );
}

function DiscountModal({ product: p, onClose }: { product: MyProduct; onClose: () => void }) {
  const [amount, setAmount] = useState(String(p.discount_amount || ''));
  const [err, setErr] = useState<string | null>(null);
  const save = usePartnerAction((v: { discount_amount: number }) => api.patch(`/partner/products/${p.product_id}/discount`, v), { onSuccess: onClose, quietError: true });
  const n = Number(amount || 0);
  const submit = (value: number) => {
    setErr(null);
    if (!Number.isFinite(value) || value < 0) return setErr('Enter a discount of 0 or more.');
    save.mutate(
      { discount_amount: value },
      {
        onError: (e) => {
          const f = (e as { failure?: { message: string; fix?: string } }).failure;
          setErr(f ? [f.message, f.fix].filter(Boolean).join(' ') : 'Could not save. Please try again.');
        },
      },
    );
  };
  return (
    <Modal open onClose={onClose} title={`Discount for ${p.product_name}`} description={`Regular price ${money(p.price)}. Discounts can be up to 50% of the price.`} size="sm">
      <Input label="Discount amount (EGP)" type="number" min={0} step="0.5" value={amount} onChange={(e) => setAmount(e.target.value)} error={err ?? undefined} autoFocus />
      <div className="mt-4 rounded-xl bg-brand-50 p-3 text-sm">
        <span className="text-ink-soft">Customers will pay </span>
        <Price final={Math.max(0, p.price - (Number.isFinite(n) ? n : 0))} original={p.price} />
      </div>
      <div className="mt-5 flex gap-2">
        {p.discount_amount > 0 && (
          <Button variant="outline" onClick={() => submit(0)} loading={save.isPending}>
            Remove
          </Button>
        )}
        <Button full onClick={() => submit(n)} loading={save.isPending}>
          Save discount
        </Button>
      </div>
    </Modal>
  );
}
