// Presentation-layer artwork. The database has no image columns, so category and
// business visuals come from this map (emoji illustration + soft tint), keyed by the
// category / food category / business type names the database returns.
// Nothing here is stored as data or sent to the server.

export type Art = { emoji: string; tint: string; glow: string; photo: string };

// Stock photos (Unsplash License) in client/public/images, chosen by category.
// Illustrative only: they are not stored in the database and do not show the real product.
const PHOTO: Record<string, string> = {
  pizza: 'pizza',
  sushi: 'sushi',
  seafood: 'sushi',
  desserts: 'desserts',
  grill: 'grill',
  grills: 'grill',
  sandwiches: 'sandwiches',
  soups: 'soups',
  'main dishes': 'main-dishes',
  'fast food': 'main-dishes',
  painkillers: 'painkillers',
  vitamins: 'vitamins',
  hygiene: 'hygiene',
  pharmacy: 'pharmacy',
  retail: 'pharmacy',
  restaurant: 'restaurant',
};

const TINTS = [
  // lavender, mint, sky, lavender-deep, blush, warm cream (warm tones are the minority)
  { tint: 'from-[#EDE9FE] to-[#F8F6FF]', glow: 'bg-[#C4B5FD]' },
  { tint: 'from-[#D2F7EC] to-[#EFFCF8]', glow: 'bg-[#A6EED9]' },
  { tint: 'from-[#DCECFF] to-[#F2F8FF]', glow: 'bg-[#93C5FD]' },
  { tint: 'from-[#E4DEFD] to-[#F5F3FF]', glow: 'bg-[#A78BFA]' },
  { tint: 'from-[#FFE1E6] to-[#FFF3F5]', glow: 'bg-[#FF9FAE]' },
  { tint: 'from-[#FFF3D6] to-[#FFFAEE]', glow: 'bg-[#FFD166]' },
];

const EMOJI: Record<string, string> = {
  // product categories in the seed
  pizza: '🍕',
  sushi: '🍣',
  desserts: '🍰',
  grill: '🍖',
  grills: '🍖',
  'main dishes': '🍛',
  sandwiches: '🥪',
  soups: '🍜',
  painkillers: '💊',
  vitamins: '🍊',
  hygiene: '🧴',
  // food categories / cuisines
  'fast food': '🍛',
  seafood: '🍣',
  burgers: '🍔',
  bakery: '🥐',
  drinks: '🧃',
  coffee: '☕',
  salads: '🥗',
  pasta: '🍝',
  chicken: '🍗',
  breakfast: '🥞',
  // business types
  restaurant: '🍽️',
  pharmacy: '💊',
  retail: '💊',
};

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function artFor(...keys: (string | null | undefined)[]): Art {
  const name = keys.find((k) => k && EMOJI[k.toLowerCase()]) ?? keys.find(Boolean) ?? 'other';
  const emoji = EMOJI[name.toLowerCase()] ?? '🛍️';
  const t = TINTS[hash(name.toLowerCase()) % TINTS.length];
  const photoKey = keys.find((k) => k && PHOTO[k.toLowerCase()]);
  const photo = `/images/${photoKey ? PHOTO[photoKey.toLowerCase()] : 'restaurant'}.webp`;
  return { emoji, ...t, photo };
}
