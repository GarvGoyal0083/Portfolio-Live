/**
 * Small neon illustrations, one per project, drawn with SVG (no image files).
 * Colours come from the theme (fill-accent, stroke-fg/30, ...), so they work in dark AND light mode.
 * Each scene has ONE small animation that only plays while you point at the card
 * (see .scene-anim in index.css).
 *
 * To add a scene for a new project: add a function below and register it in SCENES
 * using the project's `id` from data/projects.js.
 */

// Shared look for small text inside the scenes
const label = 'fill-fg font-display font-semibold';
const muted = 'fill-fg-muted font-display';

/* ---------- Jai Ambey Computer: online store + AI chat bubble ---------- */
function StoreScene() {
  const products = [
    { x: 24, price: '₹42,990' },
    { x: 104, price: '₹58,500' },
    { x: 184, price: '₹31,200' },
  ];
  return (
    <>
      {/* header: logo, search bar, cart with COD badge */}
      <rect x="16" y="14" width="288" height="22" className="fill-fg/5 stroke-fg/20" />
      <text x="26" y="29" fontSize="10" className={label}>JA</text>
      <rect x="52" y="19" width="150" height="12" rx="6" className="fill-bg stroke-fg/20" />
      <text x="62" y="28" fontSize="7" className={muted}>Search laptops, GPUs…</text>
      <path d="M266 21h4l3 9h12l2-7h-15" className="fill-none stroke-accent" strokeWidth="1.5" />
      <rect x="282" y="15" width="18" height="9" className="fill-accent" />
      <text x="291" y="22" fontSize="6" textAnchor="middle" className="fill-on-accent font-display font-bold">COD</text>

      {/* three product cards with a laptop drawing, price and Add button */}
      {products.map(({ x, price }) => (
        <g key={x}>
          <rect x={x} y="46" width="70" height="96" className="fill-fg/5 stroke-fg/20" />
          <rect x={x + 14} y="56" width="42" height="26" className="fill-none stroke-accent" strokeWidth="1.5" />
          <path d={`M${x + 8} 86h54l-5 4H${x + 13}z`} className="fill-accent/60" />
          <rect x={x + 8} y="98" width="44" height="4" className="fill-fg/20" />
          <text x={x + 8} y="116" fontSize="9" className={label}>{price}</text>
          <rect x={x + 8} y="124" width="54" height="12" className="fill-accent/15 stroke-accent/60" />
          <text x={x + 35} y="133" fontSize="7" textAnchor="middle" className="fill-accent font-display font-semibold">Add to cart</text>
        </g>
      ))}

      {/* AI chatbot bubble with "typing" dots */}
      <path d="M192 120h100v34h-82l-10 8v-8h-8z" className="fill-surface stroke-accent" strokeWidth="1.2" />
      <text x="202" y="134" fontSize="7.5" className={label}>Namaste! Laptop chahiye?</text>
      <g className="scene-anim scene-blink">
        <circle cx="206" cy="146" r="2" className="fill-accent" />
        <circle cx="214" cy="146" r="2" className="fill-accent/70" />
        <circle cx="222" cy="146" r="2" className="fill-accent/40" />
      </g>
      <circle cx="296" cy="162" r="10" className="fill-accent" />
      <text x="296" y="165" fontSize="8" textAnchor="middle" className="fill-on-accent font-display font-bold">AI</text>
    </>
  );
}

/* ---------- Hostel Canteen POS: bill + payment mode + udhaar ledger ---------- */
function CanteenScene() {
  const items = [
    ['Chai × 2', '₹20'],
    ['Maggi', '₹40'],
    ['Samosa × 3', '₹45'],
  ];
  return (
    <>
      {/* the bill */}
      <path d="M28 16h120v138l-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5z" className="fill-fg/5 stroke-fg/25" />
      <text x="40" y="34" fontSize="9" className={label}>HOSTEL CANTEEN</text>
      <line x1="40" y1="42" x2="136" y2="42" className="stroke-fg/20" strokeDasharray="3 3" />
      {items.map(([name, price], i) => (
        <g key={name}>
          <text x="40" y={60 + i * 16} fontSize="8.5" className="fill-fg-soft font-sans">{name}</text>
          <text x="136" y={60 + i * 16} fontSize="8.5" textAnchor="end" className={label}>{price}</text>
        </g>
      ))}
      <line x1="40" y1="104" x2="136" y2="104" className="stroke-fg/20" strokeDasharray="3 3" />
      <text x="40" y="122" fontSize="10" className={label}>Total</text>
      <text x="136" y="122" fontSize="12" textAnchor="end" className="scene-anim scene-blink fill-accent font-display font-bold">₹105</text>

      {/* payment mode toggle: UPI selected */}
      <text x="172" y="30" fontSize="8" className={muted}>Paid by</text>
      <rect x="172" y="38" width="56" height="20" className="fill-accent" />
      <text x="200" y="52" fontSize="9" textAnchor="middle" className="fill-on-accent font-display font-bold">UPI</text>
      <rect x="234" y="38" width="56" height="20" className="fill-none stroke-fg/30" />
      <text x="262" y="52" fontSize="9" textAnchor="middle" className={muted}>Cash</text>

      {/* udhaar (credit) ledger */}
      <text x="172" y="84" fontSize="8" className={muted}>Udhaar</text>
      {[
        ['Room 204', '₹120', 0.75],
        ['Room 117', '₹60', 0.4],
        ['Room 309', '₹35', 0.22],
      ].map(([room, amount, w], i) => (
        <g key={room}>
          <text x="172" y={102 + i * 18} fontSize="8" className="fill-fg-soft font-sans">{room}</text>
          <rect x="214" y={95 + i * 18} width={60 * w} height="7" className="fill-accent/60" />
          <text x="290" y={102 + i * 18} fontSize="8" textAnchor="end" className={label}>{amount}</text>
        </g>
      ))}
    </>
  );
}

/* ---------- Hostel Escape: top-down hostel map, warden's vision cone, path to the exit ---------- */
function EscapeScene() {
  return (
    <>
      {/* rooms above and below the corridor */}
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={20 + i * 52} y="18" width="46" height="44" className="fill-fg/5 stroke-fg/25" />
          <rect x={20 + i * 52} y="118" width="46" height="44" className="fill-fg/5 stroke-fg/25" />
          <text x={43 + i * 52} y="44" fontSize="8" textAnchor="middle" className={muted}>{101 + i}</text>
          <text x={43 + i * 52} y="144" fontSize="8" textAnchor="middle" className={muted}>{201 + i}</text>
        </g>
      ))}
      {/* corridor walls */}
      <line x1="20" y1="66" x2="280" y2="66" className="stroke-fg/30" />
      <line x1="20" y1="114" x2="280" y2="114" className="stroke-fg/30" />

      {/* exit door */}
      <rect x="284" y="72" width="20" height="36" className="fill-accent/15 stroke-accent" strokeWidth="1.5" />
      <text x="294" y="122" fontSize="7" textAnchor="middle" className="fill-accent font-display font-bold">EXIT</text>

      {/* the warden and the vision cone, which sweeps on hover */}
      <g transform="translate(196 90)">
        <g className="scene-anim scene-sweep">
          <path d="M0 0L-76 -26A80 80 0 0 1 -76 26Z" className="fill-fg/20 stroke-fg/50" />
        </g>
        <circle r="6" className="fill-fg" />
        <text y="-12" fontSize="7" textAnchor="middle" className={label}>Warden</text>
      </g>

      {/* the player sneaking along the wall, with the planned route */}
      <path d="M40 74 C 90 74, 120 108, 170 108 S 250 74, 282 90" className="fill-none stroke-accent" strokeWidth="1.5" strokeDasharray="4 4" />
      <circle cx="40" cy="74" r="5" className="fill-accent" />
      <circle cx="40" cy="74" r="9" className="fill-none stroke-accent/40" />
    </>
  );
}

/* ---------- Open-world city game: neon minimap with a mission route ---------- */
function CityScene() {
  // city blocks on a grid, leaving gaps for roads
  const blocks = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 7; c++) {
      if ((r === 1 && c === 3) || (r === 2 && c === 5)) continue; // a park and a plaza
      blocks.push([18 + c * 42, 14 + r * 40]);
    }
  }
  return (
    <>
      {blocks.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="32" height="30" className="fill-fg/5 stroke-fg/15" />
      ))}
      {/* park */}
      <rect x="144" y="54" width="32" height="30" className="fill-accent/10" />

      {/* mission route (dashes march along it on hover) */}
      <path
        d="M40 168 V 128 H 136 V 88 H 222 V 48 H 266"
        className="scene-anim scene-march fill-none stroke-accent"
        strokeWidth="2.5"
        strokeDasharray="6 5"
      />
      {/* car marker (arrow) at the start */}
      <path d="M40 160l-6 10h12z" className="fill-fg" />
      {/* mission waypoint */}
      <g transform="translate(272 48)">
        <rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" className="fill-accent" />
        <circle r="13" className="fill-none stroke-accent/50" />
      </g>

      {/* minimap frame + compass */}
      <circle cx="292" cy="160" r="12" className="fill-bg stroke-fg/40" />
      <text x="292" y="164" fontSize="9" textAnchor="middle" className={label}>N</text>
    </>
  );
}

/* ---------- Shadow_Gaming: video player + channel ---------- */
function ChannelScene() {
  return (
    <>
      {/* main video */}
      <rect x="16" y="14" width="196" height="112" className="fill-fg/5 stroke-fg/25" />
      <text x="114" y="54" fontSize="16" textAnchor="middle" className="fill-fg font-display font-bold" letterSpacing="1">
        SHADOW
      </text>
      <text x="114" y="72" fontSize="10" textAnchor="middle" className="fill-accent font-display font-bold" letterSpacing="3">
        GAMING
      </text>
      {/* play button */}
      <path d="M104 84v22l18-11z" className="fill-accent" />
      {/* progress bar fills on hover */}
      <rect x="24" y="114" width="180" height="3" className="fill-fg/15" />
      <rect x="24" y="114" width="180" height="3" className="scene-anim scene-progress fill-accent" />

      {/* channel row */}
      <circle cx="30" cy="148" r="12" className="fill-accent/20 stroke-accent" />
      <text x="30" y="152" fontSize="9" textAnchor="middle" className="fill-accent font-display font-bold">S</text>
      <text x="50" y="146" fontSize="9" className={label}>@shadow_gaming08</text>
      <text x="50" y="158" fontSize="7.5" className={muted}>Gaming channel</text>
      <rect x="150" y="138" width="62" height="18" className="fill-fg" />
      <text x="181" y="150" fontSize="8" textAnchor="middle" className="fill-bg font-display font-bold">Subscribe</text>

      {/* up-next thumbnails */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="224" y={14 + i * 38} width="80" height="32" className="fill-fg/5 stroke-fg/20" />
          <path d={`M258 ${24 + i * 38}v12l10-6z`} className="fill-accent/70" />
        </g>
      ))}
    </>
  );
}

const SCENES = {
  'ambey-pc': StoreScene,
  'hostel-canteen': CanteenScene,
  'hostel-escape': EscapeScene,
  'open-world': CityScene,
  'shadow-gaming': ChannelScene,
};

/** Returns true if a drawn scene exists for this project id. */
export const hasScene = (id) => id in SCENES;

export default function ProjectScene({ id, title }) {
  const Scene = SCENES[id];
  if (!Scene) return null;
  return (
    <svg
      viewBox="0 0 320 180"
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Illustration of ${title}`}
    >
      <Scene />
    </svg>
  );
}
