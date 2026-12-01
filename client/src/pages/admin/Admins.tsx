// Admins (3.2.d): the team from h_AdminList. Super Admin: Create_Admin (role + zone
// picker) and Assign_Admin_Zone (move a Zone Admin). Zone Admins see the team only.
import { useState } from 'react';
import { ArrowRightLeft, ShieldCheck, UserPlus } from 'lucide-react';
import type { AdminListRow } from '@deligo/shared';
import { ADMIN_ROLES, adminAssignZoneSchema, adminCreateSchema } from '@deligo/shared';
import { api } from '@/lib/api';
import { useZodForm } from '@/lib/useZodForm';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Alert, Badge } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useAdminAction, useAdmins, useIsSuper, useZones } from '@/features/admin/api';
import { DataTable, PageHeader, TableSkeleton } from '@/features/admin/ui';

export default function AdminsPage() {
  const { isSuper, profile } = useIsSuper();
  const admins = useAdmins();
  const [creating, setCreating] = useState(false);
  const [moving, setMoving] = useState<AdminListRow | null>(null);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Accounts & governance"
        title={isSuper ? 'Admins' : 'Admin team'}
        subtitle={isSuper ? 'Create admins and decide which zone each Zone Admin manages.' : 'Who manages which zone. Only a Super Admin can add or move admins.'}
        actions={
          isSuper && (
            <Button icon={<UserPlus className="size-4" />} onClick={() => setCreating(true)}>
              New admin
            </Button>
          )
        }
      />
      {admins.isError ? (
        <ErrorState error={admins.error} onRetry={() => admins.refetch()} />
      ) : admins.isPending ? (
        <TableSkeleton />
      ) : admins.data.length === 0 ? (
        <EmptyState title="No admins" />
      ) : (
        <DataTable
          caption="Admins"
          rows={admins.data}
          rowKey={(a) => a.admin_id}
          columns={[
            {
              key: 'name',
              header: 'Admin',
              primary: true,
              cell: (a) => (
                <span>
                  {a.admin_name} {a.admin_id === profile?.admin_id && <Badge tone="brand">You</Badge>}
                  <span className="block text-xs font-normal text-stone-500">@{a.username}</span>
                </span>
              ),
            },
            {
              key: 'role',
              header: 'Role',
              cell: (a) => (
                <Badge tone={a.role === 'Super Admin' ? 'lavender' : 'mint'}>
                  <ShieldCheck className="size-3.5" aria-hidden /> {a.role}
                </Badge>
              ),
            },
            { key: 'zone', header: 'Zone', cell: (a) => a.zone_name ?? 'All zones' },
          ]}
          actions={
            isSuper
              ? (a) =>
                  a.role === 'Zone Admin' ? (
                    <Button size="sm" variant="outline" icon={<ArrowRightLeft className="size-4" />} onClick={() => setMoving(a)}>
                      Move zone
                    </Button>
                  ) : null
              : undefined
          }
        />
      )}
      {creating && <CreateAdmin onClose={() => setCreating(false)} />}
      {moving && <MoveAdmin admin={moving} onClose={() => setMoving(null)} />}
    </div>
  );
}

function useZoneOptions() {
  const zones = useZones();
  return (zones.data ?? []).map((z) => ({ value: z.zone_id, label: z.zone_name }));
}

function CreateAdmin({ onClose }: { onClose: () => void }) {
  const zoneOptions = useZoneOptions();
  const form = useZodForm(adminCreateSchema, {
    first_name: '',
    middle_name: '',
    last_name: '',
    username: '',
    password: '',
    email: '',
    phone: '',
    dob: '',
    role: 'Zone Admin',
    zone_id: '',
  });
  const act = useAdminAction((v: unknown) => api.post('/admin/admins', v), { onSuccess: onClose });
  const isZone = form.values.role === 'Zone Admin';
  const submit = () => {
    const v = form.validate();
    if (v) act.mutate(v, { onError: form.applyServerErrors });
  };
  return (
    <Modal
      open
      onClose={onClose}
      locked={act.isPending}
      size="lg"
      title="New admin"
      description="They sign in on the admin login page with this username and password."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={act.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={act.isPending} icon={<UserPlus className="size-4" />}>
            Create admin
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Role"
          placeholder="Choose a role"
          options={ADMIN_ROLES.map((r) => ({ value: r, label: r }))}
          {...form.bind('role')}
          onChange={(e) => {
            form.set('role', e.target.value);
            if (e.target.value !== 'Zone Admin') form.set('zone_id', '');
          }}
        />
        {isZone ? (
          <Select label="Zone" placeholder="Choose a zone" options={zoneOptions} {...form.bind('zone_id')} />
        ) : (
          <Alert tone="info" title="All zones" className="self-end">
            A Super Admin is not tied to a zone.
          </Alert>
        )}
        <Input label="First name" {...form.bind('first_name')} />
        <Input label="Last name" {...form.bind('last_name')} />
        <Input label="Middle name" optional {...form.bind('middle_name')} />
        <Input label="Date of birth" optional type="date" {...form.bind('dob')} />
        <Input label="Username" autoComplete="off" {...form.bind('username')} />
        <Input label="Password" type="password" autoComplete="new-password" hint="6 to 30 characters." {...form.bind('password')} />
        <Input label="Email" type="email" {...form.bind('email')} />
        <Input label="Phone" inputMode="numeric" placeholder="01012345678" maxLength={11} {...form.bind('phone')} />
      </div>
    </Modal>
  );
}

function MoveAdmin({ admin, onClose }: { admin: AdminListRow; onClose: () => void }) {
  const zoneOptions = useZoneOptions().filter((z) => z.label !== admin.zone_name);
  const form = useZodForm(adminAssignZoneSchema, { zone_id: '' });
  const act = useAdminAction((v: unknown) => api.post(`/admin/admins/${admin.admin_id}/zone`, v), { onSuccess: onClose });
  const submit = () => {
    const v = form.validate();
    if (v) act.mutate(v, { onError: form.applyServerErrors });
  };
  return (
    <Modal
      open
      onClose={onClose}
      locked={act.isPending}
      size="sm"
      title={`Move ${admin.admin_name}`}
      description={`Now managing ${admin.zone_name ?? 'no zone'}. From the move on, they can only approve, suspend and blacklist in the new zone.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={act.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={act.isPending}>
            Move admin
          </Button>
        </>
      }
    >
      <Select label="New zone" placeholder="Choose a zone" options={zoneOptions} {...form.bind('zone_id')} />
    </Modal>
  );
}
