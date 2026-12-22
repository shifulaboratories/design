import { PagePeel } from "@/components/ui/page-peel";

const chapters = [
  { id: "coast", number: "01", title: "The coast road", text: "Four days, one bag and no plans after lunch.", turn: 0 },
  { id: "harbor", number: "02", title: "Harbor mornings", text: "Coffee at six with the boats coming in.", turn: -55 },
  { id: "hills", number: "03", title: "Up into the hills", text: "Stone villages, slow buses and long dinners.", turn: -110 },
];

/** Sun and hills in the theme's accent, turned around the colour wheel for each page. */
function Landscape({ turn }: { turn: number }) {
  const tone = (l: number, c = 1) => `oklch(from var(--accent) ${l} calc(c * ${c}) calc(h + ${turn}))`;
  return (
    <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 size-full">
      <rect width="600" height="420" style={{ fill: tone(0.92, 0.35) }} />
      <circle cx="430" cy="150" r="62" style={{ fill: tone(0.74, 0.9) }} />
      <path d="M0 250C120 190 210 230 320 205S520 150 600 190V420H0Z" style={{ fill: tone(0.66, 0.6) }} />
      <path d="M0 310C140 250 240 300 360 270S540 240 600 262V420H0Z" style={{ fill: tone(0.48, 0.6) }} />
      <path d="M0 372C160 320 300 372 420 338S560 330 600 338V420H0Z" style={{ fill: tone(0.3, 0.5) }} />
    </svg>
  );
}

export default function PagePeelDemo() {
  return (
    <div className="w-full max-w-2xl">
      <PagePeel
        label="Travel journal"
        className="h-[440px]"
        pages={chapters.map((c) => ({
          id: c.id,
          content: (
            <div className="relative size-full">
              <Landscape turn={c.turn} />
              <div className="absolute top-6 left-6 max-w-64 rounded-ui bg-background p-5 text-foreground shadow-ui sm:top-8 sm:left-8">
                <p className="text-sm text-muted">Chapter {c.number}</p>
                <h3 className="display mt-2 text-3xl">{c.title}</h3>
                <p className="mt-3 text-sm text-muted">{c.text}</p>
              </div>
            </div>
          ),
        }))}
      />
    </div>
  );
}
