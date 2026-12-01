// GoGo - DeliGo's brand character (matches the official character sheet).
// A cream kitten courier: purple hood with round ear muffs and cat ears poking out,
// silver-lavender goggles with deep purple lenses, purple zip hoodie with "DeliGo",
// dark shorts, a DeliGo delivery bag and a striped purple tail.
// One character, one set of proportions; only expression, arms and props change.
//
// Motion policy: no idle bouncing. Open-eyed moods blink every few seconds; a mood
// plays its reaction ONCE when it appears; delivering/thinking loop a little because
// they mean "in progress". All motion stops for prefers-reduced-motion.
import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type MascotMood =
  | 'happy'
  | 'wink'
  | 'curious'
  | 'thinking'
  | 'confident'
  | 'cool'
  | 'celebrate'
  | 'sleepy'
  | 'sad'
  | 'surprised'
  | 'delivery'
  | 'package'
  | 'excited'
  | 'working'
  | 'foodie';
type LegacyPose = 'welcome' | 'loading' | 'empty' | 'success' | 'search' | 'error' | 'sleep';
export type MascotPose = MascotMood | LegacyPose;

const ALIAS: Record<LegacyPose, MascotMood> = {
  welcome: 'happy',
  loading: 'thinking',
  empty: 'sleepy',
  success: 'celebrate',
  search: 'curious',
  error: 'sad',
  sleep: 'sleepy',
};
export const MASCOT_MOODS: MascotMood[] = [
  'happy',
  'wink',
  'excited',
  'surprised',
  'thinking',
  'cool',
  'sad',
  'sleepy',
  'confident',
  'curious',
  'celebrate',
  'package',
  'working',
  'foodie',
  'delivery',
];

const C = {
  ink: '#2A1A4A',
  iris: '#4C1D95',
  fur: '#FFF8F1',
  furShade: '#EBDCCD',
  earInner: '#FFBFCF',
  hoodLight: '#9F7AEA',
  hood: '#7C3AED',
  hoodDark: '#5B21B6',
  hoodDeep: '#4C1D95',
  muff: '#6D28D9',
  frame: '#E4DEFD',
  frameEdge: '#6D28D9',
  lensTop: '#7C6CF0',
  lensDeep: '#231A5C',
  shorts: '#2A2350',
  zip: '#C4B5FD',
  whisker: '#CBB9A6',
  blush: '#FFA7B6',
  nose: '#F2738A',
  mouth: '#5A1F33',
  tongue: '#FF8299',
  tear: '#8CCBFF',
  star: '#FFC23D',
  starEdge: '#F59E0B',
  coral: '#FB7185',
  mint: '#2DD4BF',
  parcel: '#FFFDF8',
  parcelEdge: '#E4DCF8',
  scooterTop: '#DDD6FE',
  scooterBottom: '#8B5CF6',
  seat: '#2A2350',
  tire: '#26213F',
  hub: '#DAD4F2',
  light: '#FFE08A',
};

type Ids = Record<'fur' | 'hood' | 'suit' | 'lens' | 'scooter' | 'parcel', string>;

type Props = {
  pose?: MascotPose;
  size?: number;
  className?: string;
  title?: string;
  /** Only the hooded head (logo / avatar). */
  head?: boolean;
  /** Subtle lift on hover (for hero / promo illustrations). */
  interactive?: boolean;
};

const L = 'M76 142';
const R = 'M124 142';
const ARMS: Record<MascotMood, [string, string]> = {
  happy: [`${L} Q66 154 64 166`, 'M124 140 Q142 130 150 112'],
  wink: [`${L} Q62 152 68 164`, `${R} Q142 140 146 124`],
  curious: [`${L} Q66 154 64 166`, `${R} Q136 134 131 121`],
  thinking: [`${L} Q76 158 92 160`, `${R} Q127 129 113 127`],
  confident: [`${L} Q62 152 68 164`, `${R} Q142 140 146 124`],
  cool: [`${L} Q66 154 64 166`, `${R} Q136 154 136 166`],
  celebrate: ['M76 140 Q60 128 54 110', 'M124 140 Q140 128 146 110'],
  excited: ['M76 140 Q60 128 54 110', 'M124 140 Q140 128 146 110'],
  surprised: ['M76 140 Q60 130 60 114', 'M124 140 Q140 130 140 114'],
  sad: [`${L} Q70 156 70 168`, `${R} Q130 156 130 168`],
  sleepy: [`${L} Q72 150 80 153`, `${R} Q128 150 120 153`],
  package: [`${L} Q72 156 84 162`, `${R} Q128 156 116 162`],
  working: [`${L} Q72 156 84 160`, `${R} Q128 156 116 160`],
  foodie: [`${L} Q72 156 84 162`, `${R} Q128 156 116 162`],
  delivery: [`${L} Q66 154 64 166`, `${R} Q134 154 136 166`],
};

function endOf(d: string) {
  const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return [n[n.length - 2], n[n.length - 1]] as const;
}

function Star({ x, y, r, fill = C.star, edge = C.starEdge }: { x: number; y: number; r: number; fill?: string; edge?: string }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return <polygon points={pts} fill={fill} stroke={edge} strokeWidth="1.2" strokeLinejoin="round" />;
}

function Sparkle({ x, y, s = 1, fill = C.star }: { x: number; y: number; s?: number; fill?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10 Z" fill={fill} />;
}

function Parcel({ x, y, w, h, ids }: { x: number; y: number; w: number; h: number; ids: Ids }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="5" fill={`url(#${ids.parcel})`} stroke={C.parcelEdge} strokeWidth="1.5" />
      <rect x={x} y={y} width={w} height={h * 0.24} rx="5" fill={C.hood} />
      <text
        x={x + w / 2}
        y={y + h * 0.72}
        textAnchor="middle"
        fontFamily="'Bricolage Grotesque', ui-sans-serif, sans-serif"
        fontWeight="800"
        fontSize={h * 0.3}
        fill={C.hoodDark}
      >
        DeliGo
      </text>
    </g>
  );
}

function Character({ mood, ids, reduce }: { mood: MascotMood; ids: Ids; reduce: boolean }) {
  const [armL, armR] = ARMS[mood];
  const headTilt = mood === 'curious' ? 7 : mood === 'sad' ? -5 : mood === 'thinking' ? -4 : 0;
  const earTilt = mood === 'sad' || mood === 'sleepy' ? -14 : mood === 'surprised' || mood === 'excited' ? 6 : 0;
  const openEyes = !['happy', 'celebrate', 'sleepy', 'excited', 'cool'].includes(mood);
  const look = mood === 'curious' ? [3, -1] : mood === 'thinking' ? [-3, -3] : mood === 'working' || mood === 'foodie' ? [0, 2] : [0, 0];

  const eye = (cx: number) => (
    <g>
      <ellipse cx={cx + look[0]} cy={102 + look[1]} rx={mood === 'surprised' ? 11 : 10} ry={mood === 'surprised' ? 12.5 : 11.5} fill={C.ink} />
      <ellipse cx={cx + look[0]} cy={105 + look[1]} rx="6.5" ry="6.5" fill={C.iris} opacity="0.9" />
      <circle cx={cx + 3.8 + look[0]} cy={97 + look[1]} r={mood === 'sad' ? 4.4 : 3.8} fill="#fff" />
      <circle cx={cx - 3.4 + look[0]} cy={106.5 + look[1]} r="1.8" fill="#fff" />
    </g>
  );
  const arc = (cx: number, up = true) => (
    <path d={up ? `M${cx - 10} 104 Q${cx} 92 ${cx + 10} 104` : `M${cx - 10} 102 Q${cx} 110 ${cx + 10} 102`} stroke={C.ink} strokeWidth="4.8" strokeLinecap="round" fill="none" />
  );

  const eyes = (() => {
    switch (mood) {
      case 'happy':
      case 'celebrate':
        return (
          <g>
            {arc(78)}
            {arc(122)}
          </g>
        );
      case 'sleepy':
        return (
          <g>
            {arc(78, false)}
            {arc(122, false)}
          </g>
        );
      case 'excited':
        return (
          <g>
            <Star x={78} y={102} r={12.5} />
            <Star x={122} y={102} r={12.5} />
          </g>
        );
      case 'wink':
      case 'confident':
        return (
          <g>
            {eye(78)}
            {arc(122)}
          </g>
        );
      case 'cool':
        return (
          <g>
            <path d="M62 96 Q78 92 92 96 Q92 110 78 111 Q64 110 62 96 Z" fill={C.ink} />
            <path d="M108 96 Q122 92 138 96 Q136 110 122 111 Q108 110 108 96 Z" fill={C.ink} />
            <path d="M92 97 Q100 94 108 97" stroke={C.ink} strokeWidth="3" fill="none" />
            <path d="M68 99 L76 99" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M114 99 L122 99" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      default:
        return (
          <g>
            {eye(78)}
            {eye(122)}
          </g>
        );
    }
  })();

  const brows: Partial<Record<MascotMood, string[]>> = {
    thinking: ['M69 86 Q77 81 86 84', 'M114 85 L130 85'],
    sad: ['M70 87 L86 82', 'M114 82 L130 87'],
    surprised: ['M69 85 Q77 78 86 84', 'M114 84 Q123 78 131 85'],
    curious: ['M114 85 Q123 79 131 83'],
  };

  const mouth = (() => {
    switch (mood) {
      case 'happy':
      case 'wink':
      case 'confident':
      case 'celebrate':
      case 'excited':
      case 'delivery':
      case 'package':
      case 'foodie':
        return (
          <g>
            <path d="M90 116 Q100 131 110 116 Z" fill={C.mouth} />
            <path d="M94.5 124 Q100 129.5 105.5 124 Q100 120.5 94.5 124 Z" fill={C.tongue} />
          </g>
        );
      case 'cool':
        return <path d="M91 119 Q102 125 111 116" stroke={C.mouth} strokeWidth="3.2" fill="none" strokeLinecap="round" />;
      case 'curious':
        return <ellipse cx="101" cy="120" rx="3.6" ry="4.2" fill={C.mouth} />;
      case 'thinking':
        return <path d="M95 120 Q101 118 107 121" stroke={C.mouth} strokeWidth="3" fill="none" strokeLinecap="round" />;
      case 'sad':
        return <path d="M92 123 Q100 116 108 123" stroke={C.mouth} strokeWidth="3.2" fill="none" strokeLinecap="round" />;
      case 'surprised':
        return <ellipse cx="100" cy="122" rx="5.5" ry="7" fill={C.mouth} />;
      default:
        return <path d="M91 116 Q95.5 122 100 116 Q104.5 122 109 116" stroke={C.mouth} strokeWidth="3" fill="none" strokeLinecap="round" />;
    }
  })();

  const blink = openEyes && mood !== 'surprised' && !reduce;
  const arm = (d: string, key: string) => {
    const [x, y] = endOf(d);
    return (
      <g key={key}>
        <path d={d} stroke={`url(#${ids.suit})`} strokeWidth="13" strokeLinecap="round" fill="none" />
        <circle cx={x} cy={y} r="7.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
      </g>
    );
  };
  const thumbUp = mood === 'wink' || mood === 'confident';

  return (
    <g>
      {/* striped tail */}
      <path d="M126 172 Q166 178 162 146 Q161 134 150 137" stroke={C.fur} strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M126 172 Q166 178 162 146 Q161 134 150 137" stroke={C.hood} strokeWidth="10" strokeLinecap="round" fill="none" strokeDasharray="7 8" strokeDashoffset="3" />

      {/* delivery bag on the back */}
      <rect x="54" y="128" width="30" height="42" rx="7" fill={C.hoodDark} />
      <rect x="54" y="128" width="30" height="10" rx="5" fill={C.hoodLight} />

      {/* hoodie */}
      <rect x="70" y="132" width="60" height="44" rx="20" fill={`url(#${ids.suit})`} />
      <text x="100" y="150" textAnchor="middle" fontFamily="'Bricolage Grotesque', ui-sans-serif, sans-serif" fontWeight="800" fontSize="9" fill="#fff">
        DeliGo
      </text>
      <path d="M100 154 L100 172" stroke={C.zip} strokeWidth="2" strokeLinecap="round" />
      <rect x="74" y="168" width="52" height="13" rx="5" fill={C.shorts} />
      {/* feet */}
      <ellipse cx="87" cy="186" rx="10.5" ry="6.5" fill={C.fur} stroke={C.furShade} strokeWidth="2" />
      <ellipse cx="113" cy="186" rx="10.5" ry="6.5" fill={C.fur} stroke={C.furShade} strokeWidth="2" />

      {/* arms */}
      {arm(armL, 'l')}
      {mood === 'happy' && !reduce ? (
        <motion.g style={{ originX: '124px', originY: '140px' }} initial={{ rotate: 0 }} animate={{ rotate: [0, 16, -4, 16, 0] }} transition={{ duration: 1.4, delay: 0.3 }}>
          {arm(armR, 'r-inner')}
        </motion.g>
      ) : (
        arm(armR, 'r')
      )}
      {thumbUp && <ellipse cx="146" cy="115" rx="3.8" ry="6.8" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />}

      {/* head */}
      <g transform={`rotate(${headTilt} 100 132)`}>
        {/* hood with round ear muffs */}
        <ellipse cx="100" cy="94" rx="63" ry="56" fill={`url(#${ids.hood})`} />
        {[40, 160].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="106" r="15" fill={C.muff} />
            <circle cx={cx} cy="106" r="9" fill={C.hoodLight} opacity="0.8" />
          </g>
        ))}
        {/* cat ears poking through the hood */}
        <g transform={`rotate(${-earTilt} 68 52)`}>
          <path d="M54 58 L58 24 L84 42 Z" fill={C.fur} stroke={C.fur} strokeWidth="8" strokeLinejoin="round" />
          <path d="M61 50 L62 33 L76 43 Z" fill={C.earInner} stroke={C.earInner} strokeWidth="3" strokeLinejoin="round" />
        </g>
        <g transform={`rotate(${earTilt} 132 52)`}>
          <path d="M146 58 L142 24 L116 42 Z" fill={C.fur} stroke={C.fur} strokeWidth="8" strokeLinejoin="round" />
          <path d="M139 50 L138 33 L124 43 Z" fill={C.earInner} stroke={C.earInner} strokeWidth="3" strokeLinejoin="round" />
        </g>
        <path d="M58 60 Q74 40 100 38" stroke="#fff" strokeOpacity="0.28" strokeWidth="5" fill="none" strokeLinecap="round" />

        {/* face framed by the hood */}
        <ellipse cx="100" cy="106" rx="52" ry="42" fill={C.hoodDeep} opacity="0.35" />
        <ellipse cx="100" cy="106" rx="49.5" ry="39.5" fill={`url(#${ids.fur})`} />

        {/* goggles on the hood */}
        <path d="M44 64 Q100 46 156 64" stroke={C.hoodDeep} strokeWidth="6" fill="none" />
        <rect x="95" y="52" width="10" height="6" rx="3" fill={C.frameEdge} />
        {[80, 120].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="57" r="16.5" fill={C.frameEdge} />
            <circle cx={cx} cy="57" r="14" fill={`url(#${ids.lens})`} stroke={C.frame} strokeWidth="4.5" />
            <ellipse cx={cx - 4.5} cy="52" rx="4.2" ry="2.6" fill="#fff" opacity="0.85" transform={`rotate(-30 ${cx - 4.5} 52)`} />
          </g>
        ))}

        {/* face */}
        <ellipse cx="64" cy="117" rx="9.5" ry="6" fill={C.blush} opacity="0.55" />
        <ellipse cx="136" cy="117" rx="9.5" ry="6" fill={C.blush} opacity="0.55" />
        <g stroke={C.whisker} strokeWidth="1.6" strokeLinecap="round">
          <path d="M56 112 L44 109M56 117 L43 118" />
          <path d="M144 112 L156 109M144 117 L157 118" />
        </g>
        {blink ? (
          <motion.g animate={{ scaleY: [1, 1, 0.1, 1] }} transition={{ duration: 5, times: [0, 0.93, 0.96, 1], repeat: Infinity, ease: 'easeInOut' }}>
            {eyes}
          </motion.g>
        ) : (
          eyes
        )}
        {brows[mood]?.map((d) => (
          <path key={d} d={d} stroke={C.ink} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85" />
        ))}
        <path d="M96 111 Q100 108 104 111 Q100 115 96 111 Z" fill={C.nose} />
        <g transform="translate(0 2)">{mouth}</g>
        {mood === 'sad' && (
          <>
            <path d="M131 112 q4 7 0 10 q-4 -3 0 -10 Z" fill={C.tear} />
            <path d="M70 112 q4 7 0 10 q-4 -3 0 -10 Z" fill={C.tear} />
          </>
        )}
      </g>
    </g>
  );
}

export function Mascot({ pose = 'happy', size = 160, className, title, head, interactive }: Props) {
  const mood: MascotMood = (ALIAS as Record<string, MascotMood>)[pose] ?? (pose as MascotMood);
  const reduce = !!useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const ids: Ids = { fur: `fur${uid}`, hood: `hood${uid}`, suit: `suit${uid}`, lens: `lens${uid}`, scooter: `sc${uid}`, parcel: `pc${uid}` };
  const riding = mood === 'delivery';

  const defs = (
    <defs>
      <radialGradient id={ids.fur} cx="45%" cy="42%" r="70%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="72%" stopColor={C.fur} />
        <stop offset="100%" stopColor={C.furShade} />
      </radialGradient>
      <radialGradient id={ids.hood} cx="40%" cy="28%" r="80%">
        <stop offset="0%" stopColor={C.hoodLight} />
        <stop offset="60%" stopColor={C.hood} />
        <stop offset="100%" stopColor={C.hoodDark} />
      </radialGradient>
      <linearGradient id={ids.suit} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#6D28D9" />
      </linearGradient>
      <radialGradient id={ids.lens} cx="35%" cy="30%" r="80%">
        <stop offset="0%" stopColor={C.lensTop} />
        <stop offset="100%" stopColor={C.lensDeep} />
      </radialGradient>
      <linearGradient id={ids.scooter} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={C.scooterTop} />
        <stop offset="100%" stopColor={C.scooterBottom} />
      </linearGradient>
      <linearGradient id={ids.parcel} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#F3EEFF" />
      </linearGradient>
    </defs>
  );

  if (head) {
    return (
      <svg viewBox="34 16 132 132" width={size} height={size} className={className} role="img" aria-label={title ?? 'DeliGo'}>
        {defs}
        <Character mood="happy" ids={ids} reduce />
      </svg>
    );
  }

  const enter = reduce
    ? undefined
    : mood === 'celebrate' || mood === 'excited'
      ? { animate: { y: [0, -12, 0, -6, 0] }, transition: { duration: 0.9, ease: 'easeOut' as const } }
      : mood === 'surprised'
        ? { animate: { scale: [0.94, 1.04, 1] }, transition: { duration: 0.45 } }
        : riding
          ? { animate: { y: [0, -2, 0] }, transition: { duration: 0.6, repeat: Infinity, ease: 'easeInOut' as const } }
          : undefined;

  const vb = riding ? '0 0 240 200' : '0 0 200 200';
  const w = riding ? 240 : 200;

  return (
    <motion.svg
      viewBox={vb}
      width={size}
      height={(size * 200) / w}
      className={className}
      role="img"
      aria-label={title ?? `GoGo, the DeliGo mascot (${mood})`}
      {...enter}
      whileHover={interactive && !reduce ? { y: -4, rotate: -2 } : undefined}
    >
      {defs}
      <ellipse cx={riding ? 132 : 100} cy="194" rx={riding ? 92 : 46} ry="4.5" fill="rgb(76 29 149 / 0.12)" />

      {riding ? (
        <g>
          <g stroke={C.hoodLight} strokeWidth="4.5" strokeLinecap="round" opacity="0.85">
            <path d="M6 122h24M0 140h22" />
          </g>
          <path d="M10 158h16" stroke={C.mint} strokeWidth="4.5" strokeLinecap="round" opacity="0.8" />
          <g transform="rotate(-6 198 112)">
            <Parcel x={164} y={82} w={68} h={60} ids={ids} />
          </g>
          <g transform="translate(49 -6) scale(0.86)">
            <Character mood="delivery" ids={ids} reduce={reduce} />
          </g>
          <path d="M70 126 L48 74" stroke={C.scooterBottom} strokeWidth="10" strokeLinecap="round" />
          <path d="M34 72 L62 66" stroke={C.tire} strokeWidth="7" strokeLinecap="round" />
          <path d="M108 116 Q82 96 58 72" stroke={`url(#${ids.suit})`} strokeWidth="9" strokeLinecap="round" fill="none" />
          <circle cx="57" cy="71" r="6" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
          <path
            d="M44 152 Q44 124 70 122 L118 122 Q128 144 150 144 L210 144 Q220 144 220 154 Q220 172 200 172 L66 172 Q44 172 44 152 Z"
            fill={`url(#${ids.scooter})`}
          />
          <path d="M118 140 Q150 134 186 140" stroke={C.seat} strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M70 132 Q104 132 118 150" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="46" cy="98" r="7" fill={C.light} stroke={C.scooterBottom} strokeWidth="3" />
          {[70, 194].map((cx) => (
            <motion.g key={cx} style={{ originX: `${cx}px`, originY: '176px' }} animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}>
              <circle cx={cx} cy="176" r="18" fill={C.tire} />
              <circle cx={cx} cy="176" r="8" fill={C.hub} />
              <path d={`M${cx - 12} 176h24M${cx} 164v24`} stroke={C.hub} strokeWidth="2" opacity="0.55" />
            </motion.g>
          ))}
        </g>
      ) : (
        <>
          <Character mood={mood} ids={ids} reduce={reduce} />

          {mood === 'sleepy' && (
            <motion.g fill={C.hoodLight} fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }} transition={{ duration: 3, repeat: Infinity }}>
              <text x="152" y="44" fontSize="18">z</text>
              <text x="166" y="28" fontSize="24">Z</text>
            </motion.g>
          )}
          {mood === 'package' && (
            <>
              <Parcel x={68} y={144} w={64} h={44} ids={ids} />
              <circle cx="72" cy="160" r="7.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
              <circle cx="128" cy="160" r="7.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
            </>
          )}
          {mood === 'working' && (
            <g>
              <path d="M66 152 L134 152 L140 174 L60 174 Z" fill={C.scooterTop} />
              <rect x="70" y="134" width="60" height="22" rx="3" transform="skewX(-6)" fill={C.hoodLight} />
              <circle cx="100" cy="164" r="4" fill={C.hood} />
              <circle cx="94" cy="159" r="1.6" fill={C.hood} />
              <circle cx="100" cy="157" r="1.6" fill={C.hood} />
              <circle cx="106" cy="159" r="1.6" fill={C.hood} />
              <circle cx="80" cy="160" r="7" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
              <circle cx="120" cy="160" r="7" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
            </g>
          )}
          {mood === 'foodie' && (
            <g>
              <path d="M66 156 Q100 196 134 156 Z" fill="#7A4A2A" />
              <ellipse cx="100" cy="156" rx="34" ry="7" fill="#F4B740" />
              <path d="M84 154 q4 -8 8 0 q4 -8 8 0 q4 -8 8 0" stroke="#E89B1A" strokeWidth="3" fill="none" />
              <path d="M150 150 L120 112" stroke="#C08A4A" strokeWidth="3" strokeLinecap="round" />
              <path d="M156 64 C150 54 138 58 142 68 C144 74 156 80 156 80 C156 80 168 74 170 68 C174 58 162 54 156 64 Z" fill={C.coral} />
              <circle cx="72" cy="160" r="7.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
              <circle cx="128" cy="160" r="7.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
            </g>
          )}
          {mood === 'curious' && (
            <g>
              <path d="M152 142 L162 132" stroke={C.hoodDeep} strokeWidth="6" strokeLinecap="round" />
              <circle cx="170" cy="122" r="14" fill="#E9F7FF" fillOpacity="0.75" stroke={C.hoodDeep} strokeWidth="5" />
            </g>
          )}
          {mood === 'thinking' && (
            <g>
              <text x="152" y="50" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize="30" fill={C.hood}>
                ?
              </text>
              {[
                [146, 62, 2.5],
                [154, 56, 3.5],
              ].map(([x, y, r], i) => (
                <motion.circle key={i} cx={x} cy={y} r={r} fill={C.hoodLight} animate={reduce ? undefined : { opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
              ))}
            </g>
          )}
          {mood === 'sad' && (
            <g>
              <circle cx="168" cy="44" r="12" fill={C.coral} />
              <path d="M168 37 L168 46" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="168" cy="51" r="1.9" fill="#fff" />
            </g>
          )}
          {(mood === 'surprised' || mood === 'excited') && (
            <g stroke={mood === 'excited' ? C.coral : C.hood} strokeWidth="3.5" strokeLinecap="round">
              <path d="M30 56 L40 64M24 76 L37 78M166 56 L156 64M172 76 L159 78" />
            </g>
          )}
          {(mood === 'celebrate' || mood === 'excited' || mood === 'confident' || mood === 'wink' || mood === 'cool' || mood === 'happy') && (
            <motion.g initial={reduce ? false : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, delay: 0.15 }} style={{ originX: '100px', originY: '100px' }}>
              {mood === 'celebrate' || mood === 'excited' ? (
                <>
                  <Sparkle x={28} y={58} />
                  <Sparkle x={172} y={50} s={1.1} fill={C.mint} />
                  <Sparkle x={40} y={140} s={0.7} fill={C.coral} />
                  <Sparkle x={166} y={142} s={0.8} />
                  <rect x="22" y="100" width="6" height="6" rx="1.5" fill={C.hoodLight} transform="rotate(20 25 103)" />
                  <rect x="170" y="94" width="6" height="6" rx="1.5" fill={C.coral} transform="rotate(-15 173 97)" />
                </>
              ) : (
                <>
                  <path d="M158 30 L164 22M164 40 L174 36M152 24 L152 14" stroke={C.star} strokeWidth="3.5" strokeLinecap="round" />
                  {mood !== 'happy' && <Sparkle x={34} y={88} s={0.7} />}
                </>
              )}
            </motion.g>
          )}
        </>
      )}
    </motion.svg>
  );
}
