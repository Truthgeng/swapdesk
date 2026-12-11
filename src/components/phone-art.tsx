import { getPhone } from "@/lib/phones";

// Draws the back of a phone in its colour, with a camera block that matches the
// model, so stock looks right without the vendor uploading photos.

const COLOURS: [RegExp, string][] = [
  [/desert/i, "#c9a98a"],
  [/natural/i, "#bdb6aa"],
  [/(black|midnight|phantom|basaltic|graphite|space)/i, "#2a2d33"],
  [/(sierra|pacific|blue)/i, "#9db8d3"],
  [/purple|lavender|violet/i, "#6d5a7c"],
  [/(gr[ae]y|titanium|silver)/i, "#9a9a98"],
  [/(white|starlight|cream)/i, "#ece8df"],
  [/red/i, "#b3242c"],
  [/(green|alpine|mint)/i, "#5f7a61"],
  [/pink|rose/i, "#e8c5c8"],
  [/gold|yellow/i, "#e3d0a8"],
  [/orange/i, "#e07a3a"],
];

export function colourHex(name: string): string {
  for (const [re, hex] of COLOURS) if (re.test(name)) return hex;
  return "#c9c6bd";
}

function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 120;
}

function Lens({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#1b1d21" />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="#0c0d10" stroke="#3a3f47" strokeWidth={r * 0.12} />
      <circle cx={cx - r * 0.22} cy={cy - r * 0.22} r={r * 0.16} fill="#5b6a85" opacity="0.8" />
    </g>
  );
}

export function PhoneArt({
  modelId,
  colour,
  className = "",
  title,
  decorative = false,
}: {
  modelId: string;
  colour: string;
  className?: string;
  title?: string;
  decorative?: boolean;
}) {
  const m = getPhone(modelId);
  const fill = colourHex(colour);
  const dark = isDark(fill);
  const edge = dark ? "#4a4f57" : "rgba(0,0,0,0.18)";
  const lenses = m?.lenses ?? 1;
  const brand = m?.brand ?? "Apple";
  const foldable = /fold|flip/i.test(m?.name ?? "");

  let camera: React.ReactNode;
  if (brand === "Apple") {
    const pro = lenses >= 3;
    const box = pro ? 46 : 40;
    const r = pro ? 9.5 : 10;
    camera = (
      <g>
        <rect x={14} y={14} width={box} height={box} rx={12} fill={dark ? "#3b4048" : "rgba(255,255,255,0.35)"} stroke={edge} />
        {pro ? (
          <>
            <Lens cx={27} cy={27} r={r} />
            <Lens cx={27} cy={47} r={r} />
            <Lens cx={46} cy={37} r={r} />
          </>
        ) : lenses === 2 ? (
          <>
            <Lens cx={26} cy={26} r={r} />
            <Lens cx={42} cy={42} r={r} />
          </>
        ) : (
          <Lens cx={30} cy={30} r={r + 2} />
        )}
      </g>
    );
  } else if (brand === "Samsung" && !foldable) {
    camera = (
      <g>
        {Array.from({ length: Math.min(lenses, 4) }, (_, i) => (
          <Lens key={i} cx={26} cy={26 + i * 20} r={8.5} />
        ))}
      </g>
    );
  } else if (brand === "Google") {
    camera = (
      <g>
        <rect x={0} y={30} width={110} height={28} fill="#1d1f23" />
        <Lens cx={30} cy={44} r={8} />
        <Lens cx={52} cy={44} r={8} />
        {lenses >= 3 && <Lens cx={76} cy={44} r={9} />}
      </g>
    );
  } else {
    // Tecno, Infinix, Xiaomi, foldables: a round or rounded-square island
    const n = Math.min(lenses, 3);
    camera = (
      <g>
        <rect x={12} y={12} width={52} height={n > 1 ? 52 : 34} rx={brand === "Tecno" ? 26 : 14} fill={dark ? "#33373e" : "rgba(0,0,0,0.12)"} stroke={edge} />
        {n === 1 && <Lens cx={38} cy={29} r={10} />}
        {n === 2 && (
          <>
            <Lens cx={30} cy={30} r={9.5} />
            <Lens cx={46} cy={46} r={7} />
          </>
        )}
        {n === 3 && (
          <>
            <Lens cx={38} cy={27} r={10} />
            <Lens cx={27} cy={48} r={7.5} />
            <Lens cx={49} cy={48} r={7.5} />
          </>
        )}
      </g>
    );
  }

  return (
    <svg viewBox="0 0 110 220" className={className} {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": title ?? `${m?.name ?? "Phone"} in ${colour}` })}>
      <defs>
        <linearGradient id={`g-${modelId}-${fill.slice(1)}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.1 : 0.35} />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={0.12} />
        </linearGradient>
        <clipPath id={`c-${modelId}`}>
          <rect x="2" y="2" width="106" height="216" rx="18" />
        </clipPath>
      </defs>
      <rect x="2" y="2" width="106" height="216" rx="18" fill={fill} stroke={edge} strokeWidth="1.5" />
      <g clipPath={`url(#c-${modelId})`}>{camera}</g>
      {foldable && <line x1="4" x2="106" y1="110" y2="110" stroke={edge} strokeWidth="1.5" />}
      <rect x="2" y="2" width="106" height="216" rx="18" fill={`url(#g-${modelId}-${fill.slice(1)})`} />
    </svg>
  );
}
