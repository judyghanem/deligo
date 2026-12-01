// Rider home (3.4 e, f): profile, online switch and "what do I do next?".
import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Bike, MapPin, RotateCw } from 'lucide-react';
import { Alert, Badge, Card, Skeleton } from '@/components/ui/Surface';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';
import { useDashboard } from '@/features/rider/api';
import { AvailabilitySwitch, DeliveryCard, ReactionOverlay, type Reaction } from '@/features/rider/ui';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function HomeSkeleton() {
  return (
    <div className="space-y-4" aria-busy>
      <Skeleton className="h-16 w-64" />
      <Skeleton className="h-24 rounded-panel" />
      <Skeleton className="h-80 rounded-card" />
    </div>
  );
}

export default function RiderHomePage() {
  const { data, isPending, isError, error, refetch, isFetching } = useDashboard();
  const [reaction, setReaction] = useState<Reaction | null>(null);

  useEffect(() => {
    if (!reaction) return;
    const t = setTimeout(() => setReaction(null), 1700);
    return () => clearTimeout(t);
  }, [reaction]);

  if (isPending) return <HomeSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;

  const { profile, deliveries } = data;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <p className="text-sm font-semibold text-stone-500">{greeting()},</p>
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-ink">{profile.rider_name}</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge tone="brand">
            <MapPin className="size-3.5" aria-hidden /> {profile.zone_name}
          </Badge>
          <Badge tone="mint">
            <Bike className="size-3.5" aria-hidden /> {profile.vehicle_type} · {profile.plate_no}
          </Badge>
        </div>
      </header>

      <AvailabilitySwitch profile={profile} />

      <section aria-labelledby="next-title" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="next-title" className="font-display text-xl font-bold text-ink">
            My active deliveries {deliveries.length > 0 && <span className="text-stone-400">({deliveries.length})</span>}
          </h2>
          <Button variant="ghost" size="sm" icon={<RotateCw className="size-4" />} loading={isFetching} onClick={() => refetch()}>
            Refresh
          </Button>
        </div>

        {!profile.is_available && deliveries.length > 0 && (
          <Alert tone="warning" title="You're offline, but you still have deliveries">
            Finish the {deliveries.length === 1 ? 'delivery' : `${deliveries.length} deliveries`} below. No new ones will be assigned to you.
          </Alert>
        )}

        {deliveries.length === 0 ? (
          <Card>
            <EmptyState
              pose="sleepy"
              title="No deliveries right now"
              message={
                profile.is_available
                  ? `Stay online. New deliveries in ${profile.zone_name} will appear here.`
                  : 'Go online to start receiving deliveries.'
              }
            />
          </Card>
        ) : (
          <AnimatePresence initial={false}>
            {deliveries.map((d, i) => (
              <DeliveryCard key={d.delivery_id} d={d} index={i} onDone={setReaction} />
            ))}
          </AnimatePresence>
        )}
      </section>

      <ReactionOverlay reaction={reaction} onClose={() => setReaction(null)} />
    </div>
  );
}
