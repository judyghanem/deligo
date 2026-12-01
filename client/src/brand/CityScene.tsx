// A restrained delivery scene: pastel buildings, mint trees, a coral pin and clouds.
// Purely decorative (aria-hidden) and light (plain SVG shapes).
export function CityScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 240" className={className} aria-hidden preserveAspectRatio="xMidYMax meet">
      {/* clouds */}
      <g fill="#fff" opacity="0.9">
        <ellipse cx="96" cy="44" rx="34" ry="12" />
        <ellipse cx="116" cy="36" rx="20" ry="12" />
        <ellipse cx="420" cy="70" rx="30" ry="10" />
        <ellipse cx="436" cy="63" rx="17" ry="10" />
      </g>
      {/* buildings */}
      <g>
        <rect x="18" y="104" width="54" height="120" rx="6" fill="#FFDCE3" />
        <rect x="64" y="74" width="62" height="150" rx="6" fill="#E4DEFD" />
        <rect x="118" y="124" width="40" height="100" rx="6" fill="#DCECFF" />
        <rect x="372" y="96" width="50" height="128" rx="6" fill="#E4DEFD" />
        <rect x="414" y="130" width="60" height="94" rx="6" fill="#DCECFF" />
        <rect x="466" y="112" width="40" height="112" rx="6" fill="#FFDCE3" />
      </g>
      <g fill="#fff" opacity="0.75">
        {[92, 110, 128, 146].map((y) => (
          <g key={y}>
            <rect x="76" y={y} width="10" height="8" rx="1.5" />
            <rect x="94" y={y} width="10" height="8" rx="1.5" />
            <rect x="112" y={y} width="8" height="8" rx="1.5" />
          </g>
        ))}
        {[112, 130, 148].map((y) => (
          <g key={y}>
            <rect x="382" y={y} width="10" height="8" rx="1.5" />
            <rect x="400" y={y} width="10" height="8" rx="1.5" />
          </g>
        ))}
      </g>
      {/* trees */}
      <g>
        <rect x="34" y="196" width="5" height="26" rx="2" fill="#5D8C7B" />
        <circle cx="36" cy="188" r="20" fill="#7ED8BE" />
        <circle cx="24" cy="198" r="14" fill="#5FCDAE" />
        <rect x="478" y="194" width="5" height="28" rx="2" fill="#5D8C7B" />
        <circle cx="480" cy="186" r="18" fill="#7ED8BE" />
        <circle cx="494" cy="196" r="12" fill="#5FCDAE" />
      </g>
      {/* pin */}
      <g transform="translate(176 92)">
        <path d="M0 -26c-11 0-19 8-19 18 0 14 19 30 19 30s19-16 19-30c0-10-8-18-19-18z" fill="#F2546B" />
        <circle cy="-8" r="6.5" fill="#fff" />
      </g>
      {/* road */}
      <path d="M0 226 Q260 206 520 226 V240 H0 Z" fill="#EEEAFE" />
      <path d="M70 230 H150 M200 226 H280 M330 228 H410" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
