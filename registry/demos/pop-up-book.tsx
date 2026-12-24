import { PopUpBook } from "@/components/ui/pop-up-book";
import type { PopUpLayer } from "@/components/ui/pop-up-book";
import type { ReactNode } from "react";

/** Cut paper: shapes with the white edge that scissors leave. */
const cut = (width: number, height: number, children: ReactNode) => (
  <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" stroke="#fffdf6" strokeWidth="2.5" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

const sea: PopUpLayer[] = [
  { at: 0.02, ratio: 0.42, width: 0.84, art: cut(400, 168, <><circle cx="292" cy="78" r="58" fill="#ffcf5a" /><path d="M20 168V96q14-32 44-22 14-34 50-18 34-8 38 26 30-2 30 30v56z" fill="#fff" stroke="#d6e8ee" /></>) },
  { at: 0.3, ratio: 0.36, width: 0.92, art: cut(400, 144, <><path d="M70 144V88q0-54 74-54 62 0 86 44 12 22 34 20-22-12-16-38 16 0 26 16 12-14 28-10-2 34-26 46-10 24-34 32z" fill="#3e6fa8" /><path d="M70 144v-34q40 26 108 14 20-4 40 20z" fill="#d9ecf5" stroke="none" /><circle cx="104" cy="88" r="5" fill="#15304e" stroke="none" /><path d="M136 32q-4-20-22-22m22 22q4-20 22-22" fill="none" stroke="#7cc3dd" strokeWidth="6" strokeLinecap="round" /></>) },
  { at: 0.52, ratio: 0.2, width: 0.98, art: cut(400, 80, <path d="M2 80V40q24-26 50 0 25-26 50 0 25-26 50 0 25-26 50 0 25-26 50 0 25-26 50 0 25-26 50 0 24-26 46 0v40z" fill="#4aa8c9" />) },
  { at: 0.7, ratio: 1, width: 0.3, x: 0.62, art: cut(130, 130, <><path d="M62 92V12" stroke="#7a4b2a" strokeWidth="5" /><path d="M68 12q44 30 42 68H68z" fill="#fff7e6" stroke="#e2d6bd" /><path d="M56 26q-30 24-34 54h34z" fill="#ff6b3d" /><path d="M8 88h112q-8 32-28 42H34Q14 118 8 88z" fill="#b5482f" /></>) },
  { at: 0.92, ratio: 0.16, width: 1, art: cut(400, 64, <path d="M2 64V30q30-30 62 0 31-30 62 0 31-30 62 0 31-30 62 0 31-30 62 0 31-30 62 0 14-12 24-8v42z" fill="#2c86ad" />) },
];

const pine = (x: number, y: number, s: number, fill: string) => (
  <path key={`${x}`} transform={`translate(${x} ${y}) scale(${s})`} d="M-5 0v-14h-27l18-24h-11l16-24h-9L0-92l18 30H9l16 24H14l18 24H5V0z" fill={fill} />
);
const forest: PopUpLayer[] = [
  { at: 0.02, ratio: 0.5, width: 0.94, art: cut(400, 200, <><path d="M4 200 104 52l54 74 66-110 172 184z" fill="#7f8fb5" /><path d="m104 52-34 50 18-6 14 14 16-14 18 8zM224 16l-36 60 22-8 16 16 18-18 26 10z" fill="#fff" stroke="none" /></>) },
  { at: 0.26, ratio: 0.36, width: 0.98, art: cut(400, 144, <><path d="M2 144v-34q90-36 200-16 110-26 196 10v40z" fill="#5f9a5b" />{pine(48, 116, 1.05, "#3d7a4c")}{pine(116, 104, 0.8, "#4a8a55")}{pine(322, 108, 1.1, "#3d7a4c")}{pine(372, 114, 0.8, "#4a8a55")}</>) },
  { at: 0.52, ratio: 0.72, width: 0.4, x: 0.56, art: cut(180, 130, <><path d="M10 130 90 14l80 116z" fill="#ff8a3d" /><path d="M90 14 62 130h56z" fill="#ffd9a0" stroke="none" /><path d="M90 44 72 130h36z" fill="#5a3420" stroke="none" /><path d="m90 14-10-12m10 12 10-12" stroke="#7a4b2a" strokeWidth="4" /></>) },
  { at: 0.68, ratio: 1.1, width: 0.2, x: 0.27, art: cut(100, 110, <><path d="M26 110V62L14 22l24 16h16l24-16-10 42q22 14 24 46z" fill="#d9622b" /><path d="M46 78 34 50h28z" fill="#fff" stroke="none" /><circle cx="38" cy="50" r="3.4" fill="#3a1d10" stroke="none" /><circle cx="56" cy="50" r="3.4" fill="#3a1d10" stroke="none" /></>) },
  { at: 0.94, ratio: 0.26, width: 1, art: cut(400, 104, <><path d="M2 104V74q60-20 130-6 110 18 266-10v46z" fill="#3f7d45" />{pine(28, 84, 0.82, "#2c6440")}{pine(366, 78, 0.8, "#2c6440")}<path d="M296 76v-16q-20 0-20-12t24-12 24 12-20 12v16z" fill="#e5484d" /></>) },
];

const windows = (x: number, y: number, columns: number, rows: number) =>
  Array.from({ length: columns * rows }, (_, i) => <rect key={i} x={x + (i % columns) * 17} y={y + Math.floor(i / columns) * 24} width="9" height="13" rx="1.5" fill="#ffe08a" stroke="none" />);
const town: PopUpLayer[] = [
  { at: 0.02, ratio: 0.48, width: 0.96, art: cut(400, 192, <><path d="M6 192v-92h42V66h44v44h36V40l24-24 24 24v60h46V70h50v40h38V48h46v52h38v92z" fill="#8a7bb0" /><circle cx="338" cy="22" r="17" fill="#fff3c9" /></>) },
  { at: 0.28, ratio: 0.42, width: 0.92, art: cut(400, 168, <><path d="M12 168V74l36-32 36 32v94z" fill="#e8745a" /><path d="M84 168V54h66v114z" fill="#f4b04f" /><path d="M244 168V40l34-30 34 30v128z" fill="#5fa39a" /><path d="M312 168V70h72v98z" fill="#d95d78" />{windows(30, 84, 3, 3)}{windows(96, 70, 3, 3)}{windows(262, 58, 2, 4)}{windows(324, 86, 3, 3)}</>) },
  { at: 0.55, ratio: 0.72, width: 0.44, x: 0.5, art: cut(200, 144, <><path d="M22 144V52h156v92z" fill="#fff4de" stroke="#e5d6b8" /><path d="M10 54 26 20h148l16 34z" fill="#ff6b3d" /><path d="M46 20 38 54h24l4-34zM88 20l-2 34h26l-2-34zM132 20l4 34h26l-10-34z" fill="#fff4de" stroke="none" /><rect x="36" y="70" width="70" height="44" rx="4" fill="#7fc4d1" /><path d="M122 144V74h38v70z" fill="#3f6f66" /><circle cx="80" cy="93" r="6" fill="none" stroke="#fff" strokeWidth="4" /><rect x="56" y="82" width="24" height="22" rx="6" fill="#fff" stroke="none" /></>) },
  { at: 0.92, ratio: 0.24, width: 0.98, art: cut(400, 96, <><path d="M2 96V84h396v12z" fill="#c98b4e" /><path d="M62 86V40" stroke="#5a4636" strokeWidth="5" /><circle cx="62" cy="30" r="13" fill="#ffe08a" /><path d="M338 86V40" stroke="#5a4636" strokeWidth="5" /><circle cx="338" cy="30" r="13" fill="#ffe08a" /><path d="M92 86q-2-28 20-28t20 28zM270 86q-2-28 20-28t20 28z" fill="#4f9159" /></>) },
];

export default function PopUpBookDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.62"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent motion-reduce:h-auto"
    >
      <PopUpBook
        cover={
          <span className="grid gap-3">
            <span className="display text-xl leading-none text-balance @3xl:text-3xl">The Long Way Round</span>
            <span className="text-xs opacity-90">A story in three stops</span>
          </span>
        }
        intro={{ title: "Once upon a Tuesday", text: "Two friends sold their flat and bought a very small boat. Scroll to turn the page." }}
        spreads={[
          { title: "They got a bit lost", text: "A whale pointed out the way. It was very decent about it.", page: "#a9dbe8", layers: sea },
          { title: "Then ran out of sea", text: "So they walked, and slept under trees older than the map.", page: "#cfe0a8", layers: forest },
          { title: "And found a town", text: "They opened a café there. You should come by, it is open until ten.", page: "#f2cf9b", layers: town },
        ]}
      />
    </div>
  );
}
