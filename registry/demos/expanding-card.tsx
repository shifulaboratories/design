import { ExpandingCard } from "@/components/ui/expanding-card";

const projects = [
  { title: "Harbor House", subtitle: "Residential, 2026", turn: 0, text: "A narrow lot between two warehouses, opened up with a three-storey light well. Every room faces the water." },
  { title: "Mill Library", subtitle: "Public, 2025", turn: -55, text: "A grain mill turned reading room. The old hoist shaft is now the staircase, lit from above." },
  { title: "Fern Pavilion", subtitle: "Landscape, 2025", turn: -110, text: "A timber canopy for the botanic garden, built in nine days from parts cut off site." },
];

/** A building at dusk in the theme's accent, turned around the colour wheel for each project. */
function Facade({ turn }: { turn: number }) {
  const tone = (l: number, c = 1) => `oklch(from var(--accent) ${l} calc(c * ${c}) calc(h + ${turn}))`;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="size-full">
      <rect width="400" height="300" style={{ fill: tone(0.86, 0.5) }} />
      <circle cx="318" cy="70" r="30" style={{ fill: tone(0.96, 0.4) }} />
      <path d="M0 300V190L90 150V300Z" style={{ fill: tone(0.7, 0.6) }} />
      <path d="M110 300V96L210 56V300Z" style={{ fill: tone(0.5, 0.8) }} />
      <path d="M210 300V56L300 110V300Z" style={{ fill: tone(0.34, 0.6) }} />
      <path d="M300 300V170L400 200V300Z" style={{ fill: tone(0.62, 0.6) }} />
      {[0, 1, 2, 3].map((row) => (
        <g key={row} style={{ fill: tone(0.93, 0.6) }}>
          <path d={`M128 ${132 + row * 42}L156 ${122 + row * 42}V${144 + row * 42}L128 ${154 + row * 42}Z`} />
          <path d={`M168 ${118 + row * 42}L196 ${108 + row * 42}V${130 + row * 42}L168 ${140 + row * 42}Z`} />
        </g>
      ))}
    </svg>
  );
}

export default function ExpandingCardDemo() {
  return (
    <div className="relative grid min-h-[520px] w-full max-w-4xl content-center gap-5 overflow-hidden rounded-ui border border-border bg-background p-5 grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]">
      {projects.map((p) => (
        <ExpandingCard key={p.title} contained title={p.title} subtitle={p.subtitle} media={<Facade turn={p.turn} />}>
          <p className="max-w-xl text-base leading-relaxed text-muted">{p.text}</p>
        </ExpandingCard>
      ))}
    </div>
  );
}
