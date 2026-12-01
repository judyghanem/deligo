// Businesses (3.2.b, 3.2.c): pending approvals, all profiles by status/type, suspended.
// Approve/Reject/Suspend: Approve_Business, Reject_Business, Suspend_Business.
// Reinstate (Super Admin only): Reinstate_Business. Zone rights come from
// h_AdminCanManageBusiness; buttons for other zones are disabled with the reason,
// and the API refuses them anyway (-3).
import { useState } from 'react';
import { Ban, Check, RotateCcw, X } from 'lucide-react';
import type { AdminBusinessRow } from '@deligo/shared';
import { adminSuspendSchema, BUSINESS_STATUSES, BUSINESS_TYPES } from '@deligo/shared';
import { api } from '@/lib/api';
import { useZodForm } from '@/lib/useZodForm';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Alert, Badge } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useAdminAction, useBusinesses, useIsSuper, usePending, useSuspended } from '@/features/admin/api';
import { DataTable, PageHeader, Reason, StatusBadge, TableSkeleton, Tabs, TextArea, type Column } from '@/features/admin/ui';

type Tab = 'pending' | 'all' | 'suspended';
type Dialog = { kind: 'reject' | 'suspend' | 'reinstate'; b: AdminBusinessRow } | null;

const columns = (showStatus: boolean, showReason: boolean): Column<AdminBusinessRow>[] => [
  { key: 'name', header: 'Business', primary: true, cell: (b) => b.business_name },
  { key: 'type', header: 'Type', cell: (b) => b.business_type ?? '—' },
  { key: 'zone', header: 'Zone', cell: (b) => b.zone_name },
  { key: 'partner', header: 'Partner', cell: (b) => b.partner_name },
  ...(showStatus ? [{ key: 'status', header: 'Status', cell: (b: AdminBusinessRow) => <StatusBadge status={b.status} /> }] : []),
  ...(showReason
    ? [{ key: 'reason', header: 'Suspension reason', cell: (b: AdminBusinessRow) => b.suspension_reason ?? '—' }]
    : []),
];

export default function BusinessesPage() {
  const [tab, setTab] = useState<Tab>('pending');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const { isSuper, profile } = useIsSuper();

  const pending = usePending();
  const suspended = useSuspended();
  const all = useBusinesses(status, type);
  const q = tab === 'pending' ? pending : tab === 'suspended' ? suspended : all;

  const close = () => setDialog(null);
  const approve = useAdminAction((id: number) => api.post(`/admin/businesses/${id}/approve`));
  const reject = useAdminAction((id: number) => api.post(`/admin/businesses/${id}/reject`), { onSuccess: close });
  const reinstate = useAdminAction((id: number) => api.post(`/admin/businesses/${id}/reinstate`), { onSuccess: close });

  const outside = (b: AdminBusinessRow) => !b.can_manage && <Reason>Only the {b.zone_name} admin or a Super Admin can act</Reason>;

  const actions = (b: AdminBusinessRow) => {
    if (b.status === 'Pending')
      return (
        <>
          {outside(b)}
          <Button size="sm" variant="soft" icon={<Check className="size-4" />} disabled={!b.can_manage} loading={approve.isPending && approve.variables === b.business_id} onClick={() => approve.mutate(b.business_id)}>
            Approve
          </Button>
          <Button size="sm" variant="outline" icon={<X className="size-4" />} disabled={!b.can_manage} onClick={() => setDialog({ kind: 'reject', b })}>
            Reject
          </Button>
        </>
      );
    if (b.status === 'Active')
      return (
        <>
          {outside(b)}
          <Button size="sm" variant="outline" icon={<Ban className="size-4" />} disabled={!b.can_manage} onClick={() => setDialog({ kind: 'suspend', b })}>
            Suspend
          </Button>
        </>
      );
    if (b.status === 'Suspended' && isSuper)
      return (
        <Button size="sm" variant="soft" icon={<RotateCcw className="size-4" />} onClick={() => setDialog({ kind: 'reinstate', b })}>
          Reinstate
        </Button>
      );
    if (b.status === 'Suspended') return <Reason>A Super Admin can reinstate</Reason>;
    return null;
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Accounts & governance"
        title="Businesses"
        subtitle={isSuper ? 'Approve new businesses, suspend ones that break the rules and reinstate them.' : `You manage businesses in ${profile?.zone_name ?? 'your zone'}. Other zones are view-only.`}
      />
      <Tabs
        label="Business lists"
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'pending', label: 'Pending', count: pending.data?.length },
          { key: 'all', label: 'All businesses' },
          { key: 'suspended', label: 'Suspended', count: suspended.data?.length },
        ]}
      />

      {tab === 'all' && (
        <div className="mb-4 grid gap-3 sm:max-w-lg sm:grid-cols-2">
          <Select label="Status" placeholder="All statuses" value={status} onChange={(e) => setStatus(e.target.value)} options={BUSINESS_STATUSES.map((s) => ({ value: s, label: s }))} />
          <Select label="Type" placeholder="All types" value={type} onChange={(e) => setType(e.target.value)} options={BUSINESS_TYPES.map((s) => ({ value: s, label: s }))} />
        </div>
      )}

      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.isPending ? (
        <TableSkeleton />
      ) : q.data.length === 0 ? (
        <EmptyState
          pose={tab === 'pending' ? 'success' : 'empty'}
          title={tab === 'pending' ? 'No business is waiting' : tab === 'suspended' ? 'No suspended business' : 'No business matches'}
          message={tab === 'pending' ? 'New registrations will appear here for approval.' : tab === 'all' ? 'Try another status or type.' : undefined}
        />
      ) : (
        <div className={all.isFetching && tab === 'all' ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <DataTable caption="Businesses" rows={q.data} rowKey={(b) => b.business_id} columns={columns(tab === 'all', tab !== 'pending')} actions={actions} />
        </div>
      )}

      <ConfirmDialog
        open={dialog?.kind === 'reject'}
        onCancel={close}
        onConfirm={() => dialog && reject.mutate(dialog.b.business_id)}
        loading={reject.isPending}
        title={`Reject ${dialog?.b.business_name ?? ''}?`}
        consequence="The business will be marked Rejected and will not appear to customers. The partner can register a new business afterwards."
        confirmLabel="Reject business"
      />
      <ConfirmDialog
        open={dialog?.kind === 'reinstate'}
        onCancel={close}
        onConfirm={() => dialog && reinstate.mutate(dialog.b.business_id)}
        loading={reinstate.isPending}
        destructive={false}
        title={`Reinstate ${dialog?.b.business_name ?? ''}?`}
        consequence="The business becomes Active again and the suspension reason is cleared. Its products stay switched off until the partner turns them back on."
        confirmLabel="Reinstate"
        cancelLabel="Cancel"
      />
      {dialog?.kind === 'suspend' && <SuspendDialog b={dialog.b} onClose={close} />}
    </div>
  );
}

function SuspendDialog({ b, onClose }: { b: AdminBusinessRow; onClose: () => void }) {
  const form = useZodForm(adminSuspendSchema, { reason: '' });
  const suspend = useAdminAction((v: { reason: string }) => api.post(`/admin/businesses/${b.business_id}/suspend`, v), { onSuccess: onClose });
  const submit = () => {
    const v = form.validate();
    if (v) suspend.mutate(v as { reason: string }, { onError: form.applyServerErrors });
  };
  return (
    <Modal
      open
      onClose={onClose}
      locked={suspend.isPending}
      title={`Suspend ${b.business_name}?`}
      description={
        <span className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{b.zone_name}</Badge> {b.business_type}
        </span>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={suspend.isPending}>
            Keep it active
          </Button>
          <Button variant="danger" onClick={submit} loading={suspend.isPending}>
            Suspend business
          </Button>
        </>
      }
    >
      <Alert tone="warning" title="What happens">
        All its products are switched off, every order part that is not picked up yet is cancelled, and customers who paid by card or wallet get that part refunded to their wallet. Only a Super Admin can reinstate it.
      </Alert>
      <TextArea className="mt-4" label="Reason (the partner will see it)" placeholder="e.g. Hygiene inspection failed" maxLength={255} {...form.bind('reason')} />
    </Modal>
  );
}
