// Dev-only character sheet: every Gogo mood (open /dev/mascot while running locally).
import { MASCOT_MOODS, Mascot } from '@/brand/Mascot';
import { Logo } from '@/brand/Logo';

const USE: Record<string, string> = {
  happy: 'Welcome, login',
  curious: 'Search, discovery',
  thinking: 'Loading',
  confident: 'Business / delivery done',
  celebrate: 'Order placed, registered',
  excited: 'Promotions, recommendations',
  surprised: 'Unexpected events',
  sad: 'Errors, unavailable',
  sleepy: 'Empty, inactive',
  package: 'Orders, deliveries',
  delivery: 'Active tracking',
  wink: 'Tips, thumbs up',
  cool: 'Top riders, achievements',
  working: 'Partner and admin tools',
  foodie: 'Food categories, favorites',
};

export default function MascotSheet() {
  return (
    <div className="min-h-dvh bg-paper p-8">
      <Logo />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {MASCOT_MOODS.map((m) => (
          <figure key={m} className="flex flex-col items-center rounded-card border border-stone-200 bg-white p-4">
            <Mascot pose={m} size={m === 'delivery' ? 170 : 128} interactive />
            <figcaption className="mt-2 text-center">
              <span className="block text-sm font-semibold text-ink">{m}</span>
              <span className="text-xs text-stone-500">{USE[m]}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
