import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, MapPin, Pencil, Plus, Ticket, Trash2, Wallet } from 'lucide-react';
import { addressSchema, cardSchema, type Address, type Zone } from '@deligo/shared';
import { api, money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useZodForm } from '@/lib/useZodForm';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Surface';
import { ErrorState } from '@/components/ui/States';
import { useAddresses, useCards, useCustomerAction, useProfile, useVouchers } from '@/features/customer/api';

export default function ProfilePage() {
  const profile = useProfile();
  const addresses = useAddresses();
  const cards = useCards();
  const vouchers = useVouchers();
  const [addrModal, setAddrModal] = useState<{ mode: 'add' } | { mode: 'edit'; a: Address } | null>(null);
  const [toDelete, setToDelete] = useState<Address | null>(null);
  const [cardModal, setCardModal] = useState(false);

  const activate = useCustomerAction((v: { id: number }) => api.post(`/customer/addresses/${v.id}/activate`));
  const del = useCustomerAction((v: { id: number }) => api.del(`/customer/addresses/${v.id}`), { onSuccess: () => setToDelete(null) });

  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;
  const p = profile.data;

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">Profile</h1>

      {/* Account */}
      <section className="mt-5 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="flex items-center gap-4 rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
          <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 font-display text-xl font-bold text-white">
            {p?.customer_name.split(' ').map((x) => x[0]).join('') ?? '…'}
          </span>
          <div>
            {p ? <p className="font-display text-xl font-bold text-ink">{p.customer_name}</p> : <Skeleton className="h-6 w-40" />}
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
              <MapPin className="size-4 fill-coral-400 text-white" aria-hidden /> {p?.active_address ? `${p.active_address} · ${p.active_zone}` : 'No active address'}
            </p>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-panel bg-gradient-to-br from-navy via-brand-800 to-brand-600 p-5 text-white shadow-card">
          <div className="absolute -right-6 -top-10 size-40 rounded-full bg-mint-400/25 blur-2xl" aria-hidden />
          <p className="flex items-center gap-2 text-sm font-semibold text-white/70">
            <Wallet className="size-4" /> Wallet balance
          </p>
          <p className="mt-1 font-display text-3xl font-bold tabular">{money(p?.wallet_balance)}</p>
          <p className="mt-1 text-xs text-white/60">Refunds from cancelled card or wallet orders land here.</p>
        </div>
      </section>

      {/* Addresses */}
      <Block
        title="Addresses"
        icon={<MapPin className="size-5 text-coral-500" />}
        action={
          <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setAddrModal({ mode: 'add' })}>
            Add address
          </Button>
        }
      >
        {addresses.isPending ? (
          <Skeleton className="h-20" />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {addresses.data?.map((a) => (
              <div
                key={a.address_id}
                className={cn('flex items-start gap-3 rounded-xl border p-4', a.is_active ? 'border-brand-300 bg-brand-50/60 ring-1 ring-brand-100' : 'border-stone-200 bg-white')}
              >
                <MapPin className={cn('mt-0.5 size-5 shrink-0', a.is_active ? 'fill-brand-500 text-white' : 'fill-stone-300 text-white')} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{a.description}</p>
                  <p className="text-xs text-stone-500">{a.zone_name}</p>
                  {a.is_active ? (
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-700">
                      <CheckCircle2 className="size-3.5" /> Active address
                    </span>
                  ) : (
                    <button onClick={() => activate.mutate({ id: a.address_id })} className="mt-2 text-xs font-bold text-brand-700 hover:underline">
                      Deliver here
                    </button>
                  )}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setAddrModal({ mode: 'edit', a })} className="grid size-8 place-items-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-ink" aria-label={`Edit ${a.description}`}>
                    <Pencil className="size-4" />
                  </button>
                  <button onClick={() => setToDelete(a)} className="grid size-8 place-items-center rounded-lg text-stone-400 hover:bg-coral-50 hover:text-coral-600" aria-label={`Delete ${a.description}`}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Block>

      {/* Cards */}
      <Block
        title="Saved cards"
        icon={<CreditCard className="size-5 text-brand-600" />}
        action={
          <Button size="sm" variant="outline" icon={<Plus className="size-4" />} onClick={() => setCardModal(true)}>
            Add card
          </Button>
        }
      >
        {cards.isPending ? (
          <Skeleton className="h-32" />
        ) : cards.data?.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.data.map((c) => (
              <div
                key={c.card_id}
                className={cn('relative aspect-[1.7] overflow-hidden rounded-2xl p-4 text-white shadow-card', c.is_expired ? 'bg-gradient-to-br from-stone-500 to-stone-700' : 'bg-gradient-to-br from-navy via-brand-800 to-brand-600')}
              >
                <div className="absolute -right-8 -top-8 size-32 rounded-full bg-white/10" aria-hidden />
                <div className="absolute -bottom-10 right-10 size-28 rounded-full bg-mint-400/20" aria-hidden />
                <p className="relative text-xs font-bold uppercase tracking-widest text-white/60">DeliGo card</p>
                <p className="relative mt-6 font-display text-xl font-bold tracking-[0.2em] tabular">•••• •••• •••• {c.last_four_digits}</p>
                <div className="relative mt-3 flex justify-between text-xs">
                  <span className="truncate pr-2 font-semibold">{c.card_holder_name}</span>
                  <span className={cn('font-semibold', c.is_expired && 'rounded bg-coral-500 px-1.5')}>{c.is_expired ? 'Expired' : c.expiration_date.slice(0, 7)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone-500">No saved cards yet.</p>
        )}
        <p className="mt-2 text-xs text-stone-500">For your security only the last 4 digits are ever shown.</p>
      </Block>

      {/* Vouchers */}
      <Block title="My vouchers" icon={<Ticket className="size-5 text-teal-600" />}>
        {vouchers.data?.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {vouchers.data.map((v) => (
              <div key={v.voucher_id} className="flex overflow-hidden rounded-xl border border-mint-200 bg-white">
                <div className="grid w-24 place-items-center bg-gradient-to-br from-mint-400 to-teal-600 px-2 text-center font-display text-lg font-bold text-white">
                  {v.is_percentage ? `${v.amount}%` : money(v.amount)}
                </div>
                <div className="border-l-2 border-dashed border-mint-200 p-3">
                  <p className="font-bold tracking-wide text-ink">{v.promo_code}</p>
                  <p className="text-xs text-stone-500">Valid until {v.expiry_date}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone-500">No vouchers right now. Admins sometimes send them as a treat.</p>
        )}
      </Block>

      {addrModal && <AddressModal state={addrModal} onClose={() => setAddrModal(null)} />}
      <CardModal open={cardModal} onClose={() => setCardModal(false)} />
      <ConfirmDialog
        open={!!toDelete}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && del.mutate({ id: toDelete.address_id })}
        loading={del.isPending}
        title="Delete this address?"
        consequence={
          <>
            <b className="text-ink">{toDelete?.description}</b> will be removed permanently. Addresses that already have carts or orders cannot be deleted.
          </>
        }
        confirmLabel="Delete address"
      />
    </div>
  );
}

function Block({ title, icon, action, children }: { title: string; icon: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-6 rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          {icon}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function useZones() {
  return useQuery({ queryKey: ['zones'], queryFn: () => api.get<Zone[]>('/lookup/zones'), staleTime: 5 * 60_000 });
}

function AddressModal({ state, onClose }: { state: { mode: 'add' } | { mode: 'edit'; a: Address }; onClose: () => void }) {
  const editing = state.mode === 'edit' ? state.a : null;
  const zones = useZones();
  const form = useZodForm(addressSchema, { description: editing?.description ?? '', zone_id: editing ? String(editing.zone_id) : '' });
  const save = useCustomerAction(
    (v: { description: string; zone_id: number }) => (editing ? api.put(`/customer/addresses/${editing.address_id}`, v) : api.post('/customer/addresses', v)),
    { onSuccess: onClose },
  );
  return (
    <Modal open onClose={onClose} title={editing ? 'Edit address' : 'Add address'} description={editing ? undefined : 'A new address becomes your active address.'}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const d = form.validate();
          if (d) save.mutate(d as { description: string; zone_id: number });
        }}
        noValidate
      >
        <Input label="Address" requiredMark placeholder="Street, building, apartment" maxLength={150} {...form.bind('description')} />
        <Select label="Zone" requiredMark options={(zones.data ?? []).map((z) => ({ value: z.zone_id, label: `${z.zone_name} · ${money(z.delivery_fee)} delivery` }))} {...form.bind('zone_id')} />
        <Button type="submit" full loading={save.isPending}>
          {editing ? 'Save changes' : 'Add address'}
        </Button>
      </form>
    </Modal>
  );
}

function CardModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const form = useZodForm(cardSchema, { card_no: '', card_holder_name: '', expiry: '' });
  const save = useCustomerAction((v: unknown) => api.post('/customer/cards', v), {
    onSuccess: () => {
      form.setValues({ card_no: '', card_holder_name: '', expiry: '' });
      onClose();
    },
  });
  const digits = String(form.values.card_no).replace(/\D/g, '').slice(0, 16);
  return (
    <Modal open={open} onClose={onClose} title="Add a card" description="Only the last 4 digits will ever be shown again.">
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const d = form.validate();
          if (d) save.mutate(d);
        }}
      >
        <Input
          label="Card number"
          requiredMark
          icon={<CreditCard />}
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="1234 5678 9012 3456"
          {...form.bind('card_no')}
          value={digits.replace(/(\d{4})(?=\d)/g, '$1 ')}
          onChange={(e) => form.set('card_no', e.target.value.replace(/\D/g, '').slice(0, 16))}
        />
        <Input label="Name on card" requiredMark autoComplete="cc-name" {...form.bind('card_holder_name')} />
        <Input label="Expiry month" requiredMark type="month" autoComplete="cc-exp" {...form.bind('expiry')} />
        <Button type="submit" full loading={save.isPending}>
          Save card
        </Button>
      </form>
    </Modal>
  );
}
