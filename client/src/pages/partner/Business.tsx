import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Globe, MapPin, Phone, Pill, Store, Timer, UtensilsCrossed } from 'lucide-react';
import { BUSINESS_TYPES, registerBusinessSchema, updateBusinessSchema, type MyBusiness, type Zone } from '@deligo/shared';
import { api, ApiError, money } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useZodForm } from '@/lib/useZodForm';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Alert, Skeleton } from '@/components/ui/Surface';
import { ErrorState } from '@/components/ui/States';
import { useMyBusiness, usePartnerAction } from '@/features/partner/api';
import { BusinessStatus, PageTitle, STATUS_UI } from '@/features/partner/ui';

export default function PartnerBusinessPage() {
  const { data: b, isPending, isError, error, refetch } = useMyBusiness();
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (isPending) return <Skeleton className="h-96 rounded-panel" />;
  return (
    <div>
      <PageTitle title="My business" sub={b ? 'Where your business stands, and the details customers see.' : 'Tell us about your business.'} />
      {b && <StatusCard b={b} />}
      {!b || b.status === 'Rejected' ? <RegisterForm previous={b} /> : <Details b={b} />}
    </div>
  );
}

function StatusCard({ b }: { b: MyBusiness }) {
  const s = STATUS_UI[b.status];
  return (
    <section className={cn('mb-6 flex items-start gap-4 rounded-panel border p-5', s.cls.replace('ring-', 'border-'))}>
      <s.icon className="mt-0.5 size-6 shrink-0" aria-hidden />
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-display text-lg font-bold">{b.business_name}</p>
          <BusinessStatus status={b.status} />
        </div>
        <p className="mt-1 text-sm">{s.text}</p>
        {b.status === 'Suspended' && b.suspension_reason && <p className="mt-1 text-sm font-bold">Reason: {b.suspension_reason}</p>}
        {b.status === 'Rejected' && <p className="mt-1 text-sm font-semibold">Fix the details below and submit again; it goes back to Pending.</p>}
      </div>
    </section>
  );
}

function useZones() {
  return useQuery({ queryKey: ['zones'], queryFn: () => api.get<Zone[]>('/lookup/zones'), staleTime: 5 * 60_000 });
}

function RegisterForm({ previous }: { previous: MyBusiness | null | undefined }) {
  const zones = useZones();
  const form = useZodForm(registerBusinessSchema, {
    name: previous?.business_name ?? '',
    description: previous?.description ?? '',
    link_website: previous?.link_website ?? '',
    zone_id: previous ? String(previous.zone_id) : '',
    opening_hour: previous?.opening_hour ?? '09:00',
    closing_hour: previous?.closing_hour ?? '23:00',
    expected_delivery_time: previous ? String(previous.expected_delivery_time) : '30',
    phone: previous?.phones[0] ?? '',
    business_type: previous?.business_type ?? 'Restaurant',
    cuisine_type: previous?.cuisine_type ?? '',
    food_category: previous?.food_category ?? '',
    pharmacy_type: previous?.pharmacy_type ?? '',
  });
  const [failure, setFailure] = useState<ApiError | null>(null);
  const save = usePartnerAction((v: unknown) => api.post('/partner/business', v), { quietError: true });
  const type = form.values.business_type as (typeof BUSINESS_TYPES)[number];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFailure(null);
    const d = form.validate();
    if (d)
      save.mutate(d, {
        onError: (err) => {
          form.applyServerErrors(err);
          setFailure(err instanceof ApiError ? err : null);
        },
      });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-panel border border-stone-200/80 bg-white p-5 shadow-card sm:p-7">
      {failure && !failure.failure.fields && (
        <Alert tone="danger" title={failure.failure.title} fix={failure.failure.fix}>
          {failure.failure.message}
        </Alert>
      )}
      <div>
        <p className="mb-2 text-[0.82rem] font-semibold text-ink">
          Business type<span className="ml-0.5 text-coral-500">*</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          {BUSINESS_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => form.set('business_type', t)}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors',
                type === t ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-stone-200 hover:border-brand-300',
              )}
            >
              <span className={cn('grid size-10 place-items-center rounded-lg', type === t ? 'bg-brand-600 text-white' : 'bg-stone-100 text-ink-soft')}>
                {t === 'Restaurant' ? <UtensilsCrossed className="size-5" /> : <Pill className="size-5" />}
              </span>
              <span className="font-bold text-ink">{t}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Business name" requiredMark icon={<Store />} {...form.bind('name')} />
        <Select
          label="Zone"
          requiredMark
          icon={<MapPin />}
          options={(zones.data ?? []).map((z) => ({ value: z.zone_id, label: `${z.zone_name} · ${money(z.delivery_fee)} delivery` }))}
          {...form.bind('zone_id')}
        />
      </div>
      <Input label="Description" optional maxLength={255} {...form.bind('description')} />
      {type === 'Restaurant' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Cuisine" requiredMark placeholder="Egyptian, Italian…" {...form.bind('cuisine_type')} />
          <Input label="Food category" requiredMark placeholder="Pizza, Grills, Desserts…" {...form.bind('food_category')} />
        </div>
      ) : (
        <Input label="Pharmacy type" requiredMark placeholder="Retail, 24-hour…" {...form.bind('pharmacy_type')} />
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Opens at" requiredMark type="time" {...form.bind('opening_hour')} />
        <Input label="Closes at" requiredMark type="time" {...form.bind('closing_hour')} hint="Same time = open 24 hours" />
        <Input label="Delivery time (min)" requiredMark type="number" min={1} icon={<Timer />} {...form.bind('expected_delivery_time')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Phone" optional icon={<Phone />} inputMode="numeric" maxLength={11} placeholder="02200000000" {...form.bind('phone')} hint="11 digits" />
        <Input label="Website" optional icon={<Globe />} placeholder="www.example.com" {...form.bind('link_website')} />
      </div>
      <Button type="submit" size="lg" full loading={save.isPending}>
        {previous ? 'Submit again for review' : 'Submit for review'}
      </Button>
    </form>
  );
}

function Details({ b }: { b: MyBusiness }) {
  const form = useZodForm(updateBusinessSchema, { opening_hour: b.opening_hour ?? '', closing_hour: b.closing_hour ?? '', link_website: b.link_website ?? '', phone: '' });
  const save = usePartnerAction((v: unknown) => api.patch('/partner/business', v), { onSuccess: () => form.set('phone', '') });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const d = form.validate();
    if (d) save.mutate(d, { onError: (err) => form.applyServerErrors(err) });
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <section className="rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
        <h2 className="font-display text-lg font-bold text-ink">Details</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <Row k="Type" v={`${b.business_type}${b.cuisine_type ? ` · ${b.cuisine_type}` : ''}${b.food_category ? ` · ${b.food_category}` : ''}${b.pharmacy_type ? ` · ${b.pharmacy_type}` : ''}`} />
          <Row k="Zone" v={b.zone_name} />
          <Row k="Hours" v={b.opening_hour === b.closing_hour ? 'Open 24 hours' : `${b.opening_hour} – ${b.closing_hour}`} />
          <Row k="Delivery time" v={`${b.expected_delivery_time} min`} />
          <Row k="Website" v={b.link_website ?? '—'} />
          <Row k="Description" v={b.description ?? '—'} />
          <div>
            <dt className="text-stone-500">Phones</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {b.phones.length ? (
                b.phones.map((p) => (
                  <span key={p} className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 font-semibold text-ink-soft tabular">
                    <Phone className="size-3.5" /> {p}
                  </span>
                ))
              ) : (
                <span className="text-stone-400">No phone yet</span>
              )}
            </dd>
          </div>
        </dl>
      </section>
      <form onSubmit={submit} noValidate className="space-y-4 rounded-panel border border-stone-200/80 bg-white p-5 shadow-card">
        <h2 className="font-display text-lg font-bold text-ink">Update hours, website or add a phone</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Opens at" type="time" {...form.bind('opening_hour')} />
          <Input label="Closes at" type="time" {...form.bind('closing_hour')} hint="Same time = open 24 hours" />
        </div>
        <Input label="Website" icon={<Globe />} placeholder="www.example.com" {...form.bind('link_website')} />
        <Input label="Add a phone number" optional icon={<Phone />} inputMode="numeric" maxLength={11} placeholder="01012345678" {...form.bind('phone')} />
        {form.errors._ && <p className="text-sm font-medium text-danger">{form.errors._}</p>}
        <Button type="submit" full loading={save.isPending}>
          Save changes
        </Button>
      </form>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
      <dt className="text-stone-500">{k}</dt>
      <dd className="text-right font-semibold text-ink">{v}</dd>
    </div>
  );
}
