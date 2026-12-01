// Gogo - DeliGo's brand character.
// A cream kitten courier with a recognisable silhouette: cat ears poking out of a
// violet helmet with a teal racing stripe, dark goggles, violet suit and teal scarf.
// One character, one set of proportions; only expression, arms and props change.
//
// Motion policy (premium, not cartoon): no idle bouncing. Open-eyed moods blink
// every few seconds; a mood plays its reaction ONCE when it appears (wave, hop,
// sparkle); delivering/thinking have a small loop because they mean "in progress".
// All motion is disabled for prefers-reduced-motion.
import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type MascotMood =
  | 'happy'
  | 'curious'
  | 'thinking'
  | 'confident'
  | 'celebrate'
  | 'sleepy'
  | 'sad'
  | 'surprised'
  | 'delivery'
  | 'package'
  | 'excited';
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
  'curious',
  'thinking',
  'confident',
  'celebrate',
  'excited',
  'surprised',
  'sad',
  'sleepy',
  'package',
  'delivery',
];

const C = {
  ink: '#1E1838',
  fur: '#FFFAF3',
  furShade: '#EADCCF',
  earInner: '#FFC4D2',
  helmetLight: '#A78BFA',
  helmet: '#7C3AED',
  helmetDark: '#5B21B6',
  stripe: '#2DD4BF',
  frame: '#2A2350',
  lensTop: '#9AAEFF',
  lensDeep: '#3E2F8F',
  suitTop: '#8B5CF6',
  suitBottom: '#6D28D9',
  scarf: '#14B8A6',
  scarfDark: '#0F766E',
  badge: '#FF7A8E',
  blush: '#FF9FB0',
  nose: '#F2738A',
  mouth: '#5A1F33',
  tongue: '#FF8299',
  tear: '#8CCBFF',
  star: '#FFC23D',
  starEdge: '#F59E0B',
  parcel: '#FFFDF8',
  parcelEdge: '#E4DCF8',
  scooterTop: '#C4B5FD',
  scooterBottom: '#7C3AED',
  seat: '#2A2350',
  tire: '#26213F',
  hub: '#DAD4F2',
  light: '#FFE08A',
};

type Props = {
  pose?: MascotPose;
  size?: number;
  className?: string;
  title?: string;
  /** Only the helmeted head (logo / avatar). */
  head?: boolean;
  /** Subtle lift on hover (for hero / promo illustrations). */
  interactive?: boolean;
};

const SHOULDER_L = 'M76 142';
const SHOULDER_R = 'M124 142';
const ARMS: Record<MascotMood, [string, string]> = {
  happy: [`${SHOULDER_L} Q66 154 64 166`, 'M124 140 Q142 130 150 112'],
  curious: [`${SHOULDER_L} Q66 154 64 166`, `${SHOULDER_R} Q136 134 131 121`],
  thinking: [`${SHOULDER_L} Q76 158 92 160`, `${SHOULDER_R} Q127 129 113 125`],
  confident: [`${SHOULDER_L} Q60 150 70 162`, `${SHOULDER_R} Q142 140 146 124`],
  celebrate: ['M76 140 Q60 128 54 110', 'M124 140 Q140 128 146 110'],
  excited: ['M76 140 Q60 128 54 110', 'M124 140 Q140 128 146 110'],
  surprised: ['M76 140 Q60 130 60 114', 'M124 140 Q140 130 140 114'],
  sad: [`${SHOULDER_L} Q70 156 70 168`, `${SHOULDER_R} Q130 156 130 168`],
  sleepy: [`${SHOULDER_L} Q72 150 80 153`, `${SHOULDER_R} Q128 150 120 153`],
  package: [`${SHOULDER_L} Q72 156 84 162`, `${SHOULDER_R} Q128 156 116 162`],
  delivery: [`${SHOULDER_L} Q66 154 64 166`, `${SHOULDER_R} Q134 154 136 166`],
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
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 -10 Q1.6 -1.6 10 0 Q1.6 1.6 0 10 Q-1.6 1.6 -10 0 Q-1.6 -1.6 0 -10 Z"
      fill={fill}
    />
  );
}

function Parcel({ x, y, w, h, ids }: { x: number; y: number; w: number; h: number; ids: Ids }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="5" fill={`url(#${ids.parcel})`} stroke={C.parcelEdge} strokeWidth="1.5" />
      <rect x={x} y={y} width={w} height={h * 0.24} rx="5" fill={C.helmet} />
      <rect x={x + w / 2 - 4} y={y} width="8" height={h} fill={C.stripe} opacity="0.9" />
      <text
        x={x + w / 2}
        y={y + h * 0.72}
        textAnchor="middle"
        fontFamily="'Bricolage Grotesque', ui-sans-serif, sans-serif"
        fontWeight="700"
        fontSize={h * 0.3}
        fill={C.helmetDark}
        stroke={C.parcel}
        strokeWidth="3"
        paintOrder="stroke"
      >
        DeliGo
      </text>
    </g>
  );
}

type Ids = Record<'fur' | 'helmet' | 'suit' | 'lens' | 'scooter' | 'parcel', string>;

function Character({ mood, ids, reduce }: { mood: MascotMood; ids: Ids; reduce: boolean }) {
  const [armL, armR] = ARMS[mood];
  const headTilt = mood === 'curious' ? 7 : mood === 'sad' ? -5 : mood === 'thinking' ? -4 : 0;
  const earTilt = mood === 'sad' || mood === 'sleepy' ? -16 : mood === 'surprised' || mood === 'excited' ? 6 : 0;
  const openEyes = !['celebrate', 'sleepy', 'excited'].includes(mood);
  const look = mood === 'curious' ? [3, -1] : mood === 'thinking' ? [-3, -3] : [0, 0];

  const eye = (cx: number) => (
    <g>
      <ellipse cx={cx + look[0]} cy={102 + look[1]} rx={mood === 'surprised' ? 10.5 : 9.5} ry={mood === 'surprised' ? 12 : 11} fill={C.ink} />
      <circle cx={cx + 3.6 + look[0]} cy={97.5 + look[1]} r={mood === 'sad' ? 4.2 : 3.6} fill="#fff" />
      <circle cx={cx - 3.4 + look[0]} cy={106 + look[1]} r="1.7" fill="#fff" />
    </g>
  );

  const eyes = (() => {
    if (mood === 'celebrate')
      return (
        <g stroke={C.ink} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M68 104 Q78 92 88 104" />
          <path d="M112 104 Q122 92 132 104" />
        </g>
      );
    if (mood === 'sleepy')
      return (
        <g stroke={C.ink} strokeWidth="4.5" strokeLinecap="round" fill="none">
          <path d="M68 102 Q78 110 88 102" />
          <path d="M112 102 Q122 110 132 102" />
        </g>
      );
    if (mood === 'excited')
      return (
        <g>
          <Star x={78} y={102} r={12} />
          <Star x={122} y={102} r={12} />
        </g>
      );
    if (mood === 'confident')
      return (
        <g>
          {eye(78)}
          <path d="M112 104 Q122 94 132 104" stroke={C.ink} strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      );
    return (
      <g>
        {eye(78)}
        {eye(122)}
      </g>
    );
  })();

  const brows: Partial<Record<MascotMood, string[]>> = {
    thinking: ['M69 87 Q77 82 86 85', 'M114 86 L130 86'],
    sad: ['M70 88 L86 83', 'M114 83 L130 88'],
    confident: ['M69 87 Q77 82 86 85'],
    surprised: ['M69 86 Q77 79 86 85', 'M114 85 Q123 79 131 86'],
    curious: ['M114 86 Q123 80 131 84'],
  };

  const mouth = (() => {
    switch (mood) {
      case 'happy':
      case 'celebrate':
      case 'excited':
      case 'delivery':
      case 'package':
        return (
          <g>
            <path d="M90 116 Q100 131 110 116 Z" fill={C.mouth} />
            <path d="M94.5 124 Q100 129.5 105.5 124 Q100 120.5 94.5 124 Z" fill={C.tongue} />
          </g>
        );
      case 'confident':
        return <path d="M91 118 Q102 125 111 114" stroke={C.mouth} strokeWidth="3.2" fill="none" strokeLinecap="round" />;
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
  const playOnce = !reduce;

  const arm = (d: string, key: string) => {
    const [x, y] = endOf(d);
    return (
      <g key={key}>
        <path d={d} stroke={`url(#${ids.suit})`} strokeWidth="13" strokeLinecap="round" fill="none" />
        <circle cx={x} cy={y} r="7.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
      </g>
    );
  };

  return (
    <g>
      {/* tail */}
      <path d="M126 174 Q164 178 161 146 Q160 136 151 139" stroke={C.fur} strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M126 174 Q164 178 161 146" stroke={C.furShade} strokeWidth="1.5" fill="none" opacity="0.7" />

      {/* body */}
      <rect x="70" y="132" width="60" height="50" rx="24" fill={`url(#${ids.suit})`} />
      <ellipse cx="100" cy="165" rx="15" ry="11" fill={C.fur} />
      <circle cx="116" cy="150" r="5" fill={C.badge} />
      <text x="116" y="152.6" textAnchor="middle" fontSize="7" fontWeight="800" fill="#fff" fontFamily="'Bricolage Grotesque', sans-serif">
        G
      </text>
      {/* scarf */}
      <path d="M72 134 Q100 147 128 134 L128 141 Q100 154 72 141 Z" fill={C.scarf} />
      <path d="M84 142 L79 157 L91 150 Z" fill={C.scarfDark} />
      {/* feet */}
      <ellipse cx="86" cy="184" rx="11" ry="7" fill={C.fur} stroke={C.furShade} strokeWidth="2" />
      <ellipse cx="114" cy="184" rx="11" ry="7" fill={C.fur} stroke={C.furShade} strokeWidth="2" />

      {/* arms */}
      {arm(armL, 'l')}
      {mood === 'happy' && playOnce ? (
        <motion.g
          key="r"
          style={{ originX: '124px', originY: '140px' }}
          initial={{ rotate: 0 }}
          animate={{ rotate: [0, 16, -4, 16, 0] }}
          transition={{ duration: 1.4, delay: 0.3 }}
        >
          {arm(armR, 'r-inner')}
        </motion.g>
      ) : (
        arm(armR, 'r')
      )}
      {mood === 'confident' && <ellipse cx="146" cy="115" rx="3.6" ry="6.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />}

      {/* head */}
      <g transform={`rotate(${headTilt} 100 132)`}>
        {/* ears poke out of the helmet */}
        <g transform={`rotate(${-earTilt} 70 60)`}>
          <path d="M52 70 L56 24 L86 46 Z" fill={C.furShade} stroke={C.furShade} strokeWidth="11" strokeLinejoin="round" />
          <path d="M52 70 L56 24 L86 46 Z" fill={C.fur} stroke={C.fur} strokeWidth="8" strokeLinejoin="round" />
          <path d="M60 58 L61 36 L76 48 Z" fill={C.earInner} stroke={C.earInner} strokeWidth="3" strokeLinejoin="round" />
        </g>
        <g transform={`rotate(${earTilt} 130 60)`}>
          <path d="M148 70 L144 24 L114 46 Z" fill={C.furShade} stroke={C.furShade} strokeWidth="11" strokeLinejoin="round" />
          <path d="M148 70 L144 24 L114 46 Z" fill={C.fur} stroke={C.fur} strokeWidth="8" strokeLinejoin="round" />
          <path d="M140 58 L139 36 L124 48 Z" fill={C.earInner} stroke={C.earInner} strokeWidth="3" strokeLinejoin="round" />
        </g>

        <ellipse cx="100" cy="96" rx="58" ry="49" fill={`url(#${ids.fur})`} stroke={C.furShade} strokeWidth="1.5" />

        {/* helmet */}
        <path d="M50 88 C50 52 72 36 100 36 C128 36 150 52 150 88 Q100 72 50 88 Z" fill={`url(#${ids.helmet})`} />
        <path d="M100 38 L100 78" stroke={C.stripe} strokeWidth="7" strokeLinecap="round" />
        <path d="M50 88 Q100 72 150 88" stroke={C.helmetDark} strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M65 57 Q76 45 92 42" stroke="#fff" strokeOpacity="0.35" strokeWidth="4.5" fill="none" strokeLinecap="round" />

        {/* goggles */}
        <path d="M50 65 Q100 51 150 65" stroke={C.frame} strokeWidth="5" fill="none" />
        {[82, 118].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="59" r="13" fill={`url(#${ids.lens})`} stroke={C.frame} strokeWidth="4.5" />
            <ellipse cx={cx - 4.5} cy="54.5" rx="4" ry="2.6" fill="#fff" opacity="0.8" transform={`rotate(-30 ${cx - 4.5} 54.5)`} />
          </g>
        ))}

        {/* face */}
        <ellipse cx="62" cy="116" rx="10" ry="6.5" fill={C.blush} opacity="0.5" />
        <ellipse cx="138" cy="116" rx="10" ry="6.5" fill={C.blush} opacity="0.5" />
        {blink ? (
          <motion.g
            animate={{ scaleY: [1, 1, 0.1, 1] }}
            transition={{ duration: 5, times: [0, 0.93, 0.96, 1], repeat: Infinity, ease: 'easeInOut' }}
          >
            {eyes}
          </motion.g>
        ) : (
          eyes
        )}
        {brows[mood]?.map((d) => (
          <path key={d} d={d} stroke={C.ink} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85" />
        ))}
        <path d="M96 109 Q100 106 104 109 Q100 113 96 109 Z" fill={C.nose} />
        {mouth}
        {mood === 'sad' && <path d="M131 111 q4 7 0 10 q-4 -3 0 -10 Z" fill={C.tear} />}
      </g>
    </g>
  );
}

export function Mascot({ pose = 'happy', size = 160, className, title, head, interactive }: Props) {
  const mood: MascotMood = (ALIAS as Record<string, MascotMood>)[pose] ?? (pose as MascotMood);
  const reduce = !!useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const ids: Ids = {
    fur: `fur${uid}`,
    helmet: `hel${uid}`,
    suit: `suit${uid}`,
    lens: `lens${uid}`,
    scooter: `sc${uid}`,
    parcel: `pc${uid}`,
  };
  const riding = mood === 'delivery';

  const defs = (
    <defs>
      <radialGradient id={ids.fur} cx="42%" cy="40%" r="70%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="72%" stopColor={C.fur} />
        <stop offset="100%" stopColor={C.furShade} />
      </radialGradient>
      <linearGradient id={ids.helmet} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={C.helmetLight} />
        <stop offset="100%" stopColor={C.helmet} />
      </linearGradient>
      <linearGradient id={ids.suit} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={C.suitTop} />
        <stop offset="100%" stopColor={C.suitBottom} />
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
      <svg viewBox="36 14 128 132" width={size} height={size} className={className} role="img" aria-label={title ?? 'DeliGo'}>
        {defs}
        <Character mood="happy" ids={ids} reduce />
      </svg>
    );
  }

  // One-time reaction when the mood appears; loops only for "in progress" moods.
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
      aria-label={title ?? `Gogo, the DeliGo mascot (${mood})`}
      {...enter}
      whileHover={interactive && !reduce ? { y: -4, rotate: -2 } : undefined}
    >
      {defs}
      <ellipse cx={riding ? 132 : 100} cy="194" rx={riding ? 92 : 46} ry="4.5" fill="rgb(76 29 149 / 0.1)" />

      {riding ? (
        <g>
          <g stroke={C.helmetLight} strokeWidth="4.5" strokeLinecap="round" opacity="0.8">
            <path d="M6 122h24M0 140h22" />
          </g>
          <path d="M10 158h16" stroke={C.stripe} strokeWidth="4.5" strokeLinecap="round" opacity="0.8" />
          {/* rear parcel */}
          <g transform="rotate(-6 198 112)">
            <Parcel x={164} y={82} w={68} h={60} ids={ids} />
          </g>
          {/* rider */}
          <g transform="translate(49 -6) scale(0.86)">
            <Character mood="delivery" ids={ids} reduce={reduce} />
          </g>
          {/* scooter */}
          <path d="M70 126 L48 74" stroke={C.scooterBottom} strokeWidth="10" strokeLinecap="round" />
          <path d="M34 72 L62 66" stroke={C.tire} strokeWidth="7" strokeLinecap="round" />
          <path d="M108 116 Q82 96 58 72" stroke={`url(#${ids.suit})`} strokeWidth="9" strokeLinecap="round" fill="none" />
          <circle cx="57" cy="71" r="6" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
          <path
            d="M44 152 Q44 124 70 122 L118 122 Q128 144 150 144 L210 144 Q220 144 220 154 Q220 172 200 172 L66 172 Q44 172 44 152 Z"
            fill={`url(#${ids.scooter})`}
          />
          <path d="M118 140 Q150 134 186 140" stroke={C.seat} strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M70 132 Q104 132 118 150" stroke="#fff" strokeOpacity="0.4" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="46" cy="98" r="7" fill={C.light} stroke={C.scooterBottom} strokeWidth="3" />
          {[70, 194].map((cx) => (
            <motion.g
              key={cx}
              style={{ originX: `${cx}px`, originY: '176px' }}
              animate={reduce ? undefined : { rotate: 360 }}
              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
            >
              <circle cx={cx} cy="176" r="18" fill={C.tire} />
              <circle cx={cx} cy="176" r="8" fill={C.hub} />
              <path d={`M${cx - 12} 176h24M${cx} 164v24`} stroke={C.hub} strokeWidth="2" opacity="0.55" />
            </motion.g>
          ))}
        </g>
      ) : (
        <>
          {mood === 'sleepy' && <Parcel x={56} y={150} w={88} h={44} ids={ids} />}
          <Character mood={mood} ids={ids} reduce={reduce} />
          {mood === 'sleepy' && (
            <>
              <Parcel x={56} y={150} w={88} h={44} ids={ids} />
              <motion.g
                fill={C.helmetLight}
                fontFamily="'Bricolage Grotesque', sans-serif"
                fontWeight="700"
                animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <text x="150" y="44" fontSize="18">z</text>
                <text x="164" y="28" fontSize="24">Z</text>
              </motion.g>
            </>
          )}
          {mood === 'package' && (
            <>
              <Parcel x={68} y={144} w={64} h={44} ids={ids} />
              <circle cx="72" cy="160" r="7.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
              <circle cx="128" cy="160" r="7.5" fill={C.fur} stroke={C.furShade} strokeWidth="1.5" />
            </>
          )}
          {mood === 'thinking' && (
            <g fill={C.helmetLight}>
              {[
                [150, 42, 3],
                [161, 29, 4.5],
                [176, 15, 6],
              ].map(([x, y, r], i) => (
                <motion.circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={r}
                  animate={reduce ? undefined : { opacity: [0.25, 1, 0.25] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </g>
          )}
          {mood === 'surprised' && (
            <g stroke={C.badge} strokeWidth="3.5" strokeLinecap="round">
              <path d="M30 56 L40 64M24 76 L37 78M166 56 L156 64M172 76 L159 78" />
            </g>
          )}
          {(mood === 'celebrate' || mood === 'excited' || mood === 'confident') && (
            <motion.g
              initial={reduce ? false : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.15 }}
              style={{ originX: '100px', originY: '100px' }}
            >
              {mood === 'confident' ? (
                <Sparkle x={162} y={104} s={0.8} />
              ) : (
                <>
                  <Sparkle x={28} y={58} />
                  <Sparkle x={172} y={50} s={1.1} fill={C.stripe} />
                  <Sparkle x={40} y={140} s={0.7} fill={C.badge} />
                  <Sparkle x={166} y={142} s={0.8} />
                  <rect x="22" y="100" width="6" height="6" rx="1.5" fill={C.helmetLight} transform="rotate(20 25 103)" />
                  <rect x="170" y="94" width="6" height="6" rx="1.5" fill={C.badge} transform="rotate(-15 173 97)" />
                </>
              )}
            </motion.g>
          )}
        </>
      )}
    </motion.svg>
  );
}
