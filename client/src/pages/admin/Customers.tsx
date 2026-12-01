// Customers (3.2.e, 3.2.f): list (h_CustomerList), issue a voucher (Issue_Voucher) to a
// customer picked by name, active vouchers (ActiveVouchers), blacklist with a reason
// (Blacklist_Customer) and lift a blacklist I set (Lift_Customer_Blacklist).
import { useMemo, useState } from 'react';
import { Gift, Search, ShieldOff, UserX } from 'lucide-react';
import type { AdminCustomerRow } from '@deligo/shared';
import { adminBlacklistSchema, adminVoucherSchema } from '@deligo/shared';
import { api, money } from '@/lib/api';
import { useZodForm } from '@/lib/useZodForm';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Alert, Badge, Card } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { today, useAdminAction, useCustomers, useIsSuper, useVouchers } from '@/features/admin/api';
import { DataTable, PageHeader, Reason, StatusBadge, TableSkeleton, Tabs, TextArea, fmtDate } from '@/features/admin/ui';

type Tab = 'customers' | 'vouchers';

export default function CustomersPage() {
  const [tab, setTab] = useState<Tab>('customers');
  const [search, setSearch] = useState('');
  const [voucherFor, setVoucherFor] = useState<AdminCustomerRow | 'pick' | null>(null);
  const [blacklist, setBlacklist] = useState<AdminCustomerRow | null>(null);
  const [lift, setLift] = useState<AdminCustomerRow | null>(null);
  const { isSuper, profile } = useIsSuper();
  const customers = useCustomers();
  const vouchers = useVouchers();

  const liftAction = useAdminAction((id: number) => api.post(`/admin/customers/${id}/lift`), { onSuccess: () => setLift(null) });

  const list = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (customers.data ?? []).filter((c) => !s || `${c.customer_name} ${c.username} ${c.email}`.toLowerCase().includes(s));
  }, [customers.data, search]);

  const actions = (c: AdminCustomerRow) => {
    const blacklisted = c.account_status === 'Blacklisted';
    return (
      <>
        {!blacklisted && (
          <Button size="sm" variant="soft" icon={<Gift className="size-4" />} onClick={() => setVoucherFor(c)}>
            Voucher
          </Button>
        )}
        {!blacklisted &&
          (c.can_manage ? (
            <Button size="sm" variant="outline" icon={<UserX className="size-4" />} onClick={() => setBlacklist(c)}>
              Blacklist
            </Button>
          ) : (
            <Reason>No address in your zone</Reason>
          ))}
        {blacklisted &&
          (c.blacklisted_by_me ? (
            <Button size="sm" variant="outline" icon={<ShieldOff className="size-4" />} onClick={() => setLift(c)}>
              Lift blacklist
            </Button>
          ) : (
            <Reason>Set by {c.blacklisted_by} — only they can lift it</Reason>
          ))}
      </>
    );
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Accounts & governance"
        title="Customers"
        subtitle={isSuper ? 'Reward customers with vouchers and block accounts that abuse the platform.' : `You can blacklist customers with an address in ${profile?.zone_name ?? 'your zone'}.`}
        actions={
          <Button icon={<Gift className="size-4" />} onClick={() => setVoucherFor('pick')}>
            Issue voucher
          </Button>
        }
      />
      <Tabs
        label="Customer lists"
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'customers', label: 'Customers', count: customers.data?.length },
          { key: 'vouchers', label: 'Active vouchers', count: vouchers.data?.length },
        ]}
      />

      {tab === 'customers' ? (
        <>
          <Input label="Search customers" placeholder="Name, username or email" icon={<Search />} value={search} onChange={(e) => setSearch(e.target.value)} className="mb-4 sm:max-w-sm" />
          {customers.isError ? (
            <ErrorState error={customers.error} onRetry={() => customers.refetch()} />
          ) : customers.isPending ? (
            <TableSkeleton />
          ) : list.length === 0 ? (
            <EmptyState pose="search" title={customers.data.length ? 'No customer matches' : 'No customers yet'} message={customers.data.length ? 'Try another name.' : undefined} />
          ) : (
            <DataTable
              caption="Customers"
              rows={list}
              rowKey={(c) => c.customer_id}
              columns={[
                {
                  key: 'name',
                  header: 'Customer',
                  primary: true,
                  cell: (c) => (
                    <span>
                      {c.customer_name}
                      <span className="block text-xs font-normal text-stone-500">@{c.username}</span>
                    </span>
                  ),
                },
                { key: 'email', header: 'Email', cell: (c) => c.email },
                { key: 'zone', header: 'Active zone', cell: (c) => c.active_zone ?? 'No address' },
                {
                  key: 'status',
                  header: 'Status',
                  cell: (c) => (
                    <span className="flex flex-col items-start gap-1">
                      <StatusBadge status={c.account_status} />
                      {c.blacklist_reason && <span className="text-xs text-stone-500">“{c.blacklist_reason}”</span>}
                    </span>
                  ),
                },
              ]}
              actions={actions}
            />
          )}
        </>
      ) : vouchers.isError ? (
        <ErrorState error={vouchers.error} onRetry={() => vouchers.refetch()} />
      ) : vouchers.isPending ? (
        <TableSkeleton />
      ) : vouchers.data.length === 0 ? (
        <EmptyState title="No active vouchers" message="Unused vouchers that have not expired appear here." action={<Button onClick={() => setVoucherFor('pick')}>Issue a voucher</Button>} />
      ) : (
        <DataTable
          caption="Active vouchers"
          rows={vouchers.data}
          rowKey={(v) => v.voucher_id}
          columns={[
            { key: 'code', header: 'Promo code', primary: true, cell: (v) => <span className="font-mono tracking-wide">{v.promo_code}</span> },
            { key: 'customer', header: 'Customer', cell: (v) => v.customer_name },
            { key: 'value', header: 'Value', align: 'right', cell: (v) => (v.is_percentage ? `${v.amount}% off` : `${money(v.amount)} off`) },
            { key: 'expiry', header: 'Expires', align: 'right', cell: (v) => fmtDate(v.expiry_date) },
          ]}
        />
      )}

      {voucherFor && <VoucherDialog customers={customers.data ?? []} preset={voucherFor === 'pick' ? null : voucherFor} onClose={() => setVoucherFor(null)} />}
      {blacklist && <BlacklistDialog c={blacklist} onClose={() => setBlacklist(null)} />}
      <ConfirmDialog
        open={!!lift}
        onCancel={() => setLift(null)}
        onConfirm={() => lift && liftAction.mutate(lift.customer_id)}
        loading={liftAction.isPending}
        destructive={false}
        title={`Lift the blacklist on ${lift?.customer_name ?? ''}?`}
        consequence="Their account becomes Active again and they can shop and check out. Refunds and removed vouchers from the blacklist are not reversed."
        confirmLabel="Lift blacklist"
        cancelLabel="Cancel"
      />
    </div>
  );
}

function VoucherDialog({ customers, preset, onClose }: { customers: AdminCustomerRow[]; preset: AdminCustomerRow | null; onClose: () => void }) {
  const form = useZodForm(adminVoucherSchema, {
    customer_id: preset ? String(preset.customer_id) : '',
    promo_code: '',
    is_percentage: false,
    amount: '',
    expiry_date: '',
  });
  const issue = useAdminAction((v: unknown) => api.post('/admin/vouchers', v), { onSuccess: onClose });
  const eligible = customers.filter((c) => c.account_status !== 'Blacklisted');
  const pct = form.values.is_percentage;
  const submit = () => {
    const v = form.validate();
    if (v) issue.mutate(v, { onError: form.applyServerErrors });
  };
  return (
    <Modal
      open
      onClose={onClose}
      locked={issue.isPending}
      title="Issue a voucher"
      description="The customer sees it at checkout until it is used or expires."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={issue.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={issue.isPending} icon={<Gift className="size-4" />}>
            Issue voucher
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          className="sm:col-span-2"
          label="Customer"
          placeholder="Choose a customer"
          options={eligible.map((c) => ({ value: c.customer_id, label: `${c.customer_name} (@${c.username})` }))}
          hint="Blacklisted customers cannot receive vouchers."
          {...form.bind('customer_id')}
        />
        <Input label="Promo code" placeholder="e.g. WELCOME20" maxLength={30} className="sm:col-span-2" {...form.bind('promo_code')} hint="Letters and numbers, no spaces. Must be unique." />
        <fieldset className="sm:col-span-2">
          <legend className="text-[0.82rem] font-semibold text-ink">Discount type</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {[
              { v: false, label: 'Fixed amount (EGP)' },
              { v: true, label: 'Percentage (%)' },
            ].map((o) => (
              <button
                key={String(o.v)}
                type="button"
                aria-pressed={pct === o.v}
                onClick={() => form.set('is_percentage', o.v)}
                className={`rounded-field border px-3 py-2.5 text-sm font-semibold transition-colors ${pct === o.v ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-stone-200 bg-white text-ink-soft hover:border-brand-300'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>
        <Input label={pct ? 'Percentage off' : 'Amount off (EGP)'} type="number" inputMode="decimal" min={pct ? 1 : 0.01} max={pct ? 100 : undefined} step="0.01" {...form.bind('amount')} />
        <Input label="Expires on" type="date" min={today()} {...form.bind('expiry_date')} />
      </div>
    </Modal>
  );
}

function BlacklistDialog({ c, onClose }: { c: AdminCustomerRow; onClose: () => void }) {
  const form = useZodForm(adminBlacklistSchema, { reason: '' });
  const [step, setStep] = useState<'reason' | 'confirm'>('reason');
  const act = useAdminAction((v: { reason: string }) => api.post(`/admin/customers/${c.customer_id}/blacklist`, v), { onSuccess: onClose });
  const next = () => {
    if (form.validate()) setStep('confirm');
  };
  const confirm = () => {
    const v = form.validate();
    if (v) act.mutate(v as { reason: string }, { onError: (e) => (form.applyServerErrors(e), setStep('reason')) });
  };
  return (
    <Modal
      open
      onClose={onClose}
      locked={act.isPending}
      size="sm"
      title={step === 'reason' ? `Blacklist ${c.customer_name}?` : 'Are you sure?'}
      description={
        <span className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">@{c.username}</Badge> {c.active_zone}
        </span>
      }
      footer={
        step === 'reason' ? (
          <>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="danger" onClick={next}>
              Continue
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={() => setStep('reason')} disabled={act.isPending}>
              Back
            </Button>
            <Button variant="danger" onClick={confirm} loading={act.isPending}>
              Yes, blacklist
            </Button>
          </>
        )
      }
    >
      {step === 'reason' ? (
        <TextArea label="Reason" placeholder="e.g. Repeated payment disputes" maxLength={255} {...form.bind('reason')} />
      ) : (
        <Card className="space-y-3 p-4 shadow-none">
          <Alert tone="danger" title="This happens right away">
            {c.customer_name} can no longer shop. Orders not picked up yet are cancelled and paid amounts go back to their wallet, and their unused vouchers are deleted. Only you can lift this blacklist later.
          </Alert>
          <p className="text-sm text-ink-soft">
            Reason: <span className="font-semibold text-ink">“{form.values.reason.trim()}”</span>
          </p>
        </Card>
      )}
    </Modal>
  );
}
