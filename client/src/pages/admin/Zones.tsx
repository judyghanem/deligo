// Zones (3.3.b): h_ZoneList with delivery fees and active businesses (BusinessesPerZone).
// Super Admin: Create_Zone and Update_Zone_Fee. Zone Admins see the list read-only.
import { useState } from 'react';
import { MapPin, Pencil, Plus, Store } from 'lucide-react';
import type { AdminZoneRow } from '@deligo/shared';
import { adminZoneFeeSchema, adminZoneSchema } from '@deligo/shared';
import { api, money } from '@/lib/api';
import { useZodForm } from '@/lib/useZodForm';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Badge, Card, Skeleton } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useAdminAction, useIsSuper, useZones } from '@/features/admin/api';
import { PageHeader } from '@/features/admin/ui';

export default function ZonesPage() {
  const { isSuper, profile } = useIsSuper();
  const zones = useZones();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminZoneRow | null>(null);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Zones & insights"
        title="Zones"
        subtitle={isSuper ? 'Delivery areas and the fee each order part pays. A fee change applies to new orders only.' : 'Delivery areas and their fees. Only a Super Admin can change them.'}
        actions={
          isSuper && (
            <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
              New zone
            </Button>
          )
        }
      />
      {zones.isError ? (
        <ErrorState error={zones.error} onRetry={() => zones.refetch()} />
      ) : zones.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-card" />
          ))}
        </div>
      ) : zones.data.length === 0 ? (
        <EmptyState title="No zones yet" message={isSuper ? 'Create the first delivery zone.' : undefined} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {zones.data.map((z) => {
            const mine = profile?.zone_id === z.zone_id;
            return (
              <li key={z.zone_id}>
                <Card className={cn('flex h-full flex-col p-5', mine && 'ring-2 ring-brand-300')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
                        <MapPin className="size-4.5" aria-hidden />
                      </span>
                      <h2 className="font-display text-lg font-semibold text-ink">{z.zone_name}</h2>
                    </div>
                    {mine && <Badge tone="brand">Your zone</Badge>}
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs font-semibold text-stone-500">Delivery fee</dt>
                      <dd className="font-display text-xl font-bold text-ink">{money(z.delivery_fee)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-stone-500">Active businesses</dt>
                      <dd className="flex items-center gap-1.5 font-display text-xl font-bold text-ink">
                        <Store className="size-4 text-teal-600" aria-hidden />
                        {z.business_count}
                      </dd>
                    </div>
                  </dl>
                  {z.business_count === 0 && <p className="mt-2 text-xs font-medium text-coral-700">No active business here yet.</p>}
                  {isSuper && (
                    <div className="mt-auto pt-4">
                      <Button size="sm" variant="outline" icon={<Pencil className="size-3.5" />} onClick={() => setEditing(z)}>
                        Change fee
                      </Button>
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      {creating && <CreateZone onClose={() => setCreating(false)} />}
      {editing && <EditFee zone={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CreateZone({ onClose }: { onClose: () => void }) {
  const form = useZodForm(adminZoneSchema, { zone_name: '', delivery_fee: '' });
  const act = useAdminAction((v: unknown) => api.post('/admin/zones', v), { onSuccess: onClose });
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
      title="New zone"
      description="Customers, riders and businesses can choose it right away."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={act.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={act.isPending}>
            Create zone
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <Input label="Zone name" placeholder="e.g. Dokki" maxLength={50} {...form.bind('zone_name')} />
        <Input label="Delivery fee (EGP)" type="number" inputMode="decimal" min={0} step="0.01" {...form.bind('delivery_fee')} />
      </div>
    </Modal>
  );
}

function EditFee({ zone, onClose }: { zone: AdminZoneRow; onClose: () => void }) {
  const form = useZodForm(adminZoneFeeSchema, { delivery_fee: String(zone.delivery_fee) });
  const act = useAdminAction((v: unknown) => api.patch(`/admin/zones/${zone.zone_id}`, v), { onSuccess: onClose });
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
      title={`Delivery fee for ${zone.zone_name}`}
      description={`Currently ${money(zone.delivery_fee)}. Orders already placed keep the fee they were charged.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={act.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={act.isPending}>
            Save fee
          </Button>
        </>
      }
    >
      <Input label="New fee (EGP)" type="number" inputMode="decimal" min={0} step="0.01" {...form.bind('delivery_fee')} />
    </Modal>
  );
}
