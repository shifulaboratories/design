"use client";
/**
 * AnimatedBeams: light travels along curved lines from the tools on one side, through your product
 * in the middle, and out to the tools on the other side.
 *
 * Use when: a page needs to show what a product connects and which way the data moves.
 *
 * Usage:
 * ```tsx
 * <AnimatedBeams
 *   sources={[{ name: "Forms", icon: <FileText /> }, { name: "Email", icon: <Mail /> }]}
 *   hub={{ name: "Atlas", icon: <Sparkles /> }}
 *   targets={[{ name: "CRM", icon: <Users /> }, { name: "Billing", icon: <CreditCard /> }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useInView } from "@/lib/motion";
import { PauseButton } from "@/lib/backdrop";

export type BeamNode = {
  name: string;
  /** An icon or small logo, about 20px. */
  icon: React.ReactNode;
};

export type AnimatedBeamsProps = {
  /** Tools that send, on the left. One to five works well. */
  sources: BeamNode[];
  /** Your product, in the middle. */
  hub: BeamNode;
  /** Tools that receive, on the right. */
  targets: BeamNode[];
  /** Seconds between one tool's pulses. Tools take turns, so some light is always moving. */
  duration?: number;
  /** Show a pause button in the bottom corner. Turn it off only if the page has its own. */
  pauseButton?: boolean;
  className?: string;
};

/** The comet is three strokes that share a head: a long faint tail, a shorter one and a bright tip. */
const COMET = [
  { length: 0.42, opacity: 0.22, width: 3 },
  { length: 0.24, opacity: 0.45, width: 2.5 },
  { length: 0.09, opacity: 1, width: 2.5 },
];

const css = `
@keyframes sd-beam{0%{stroke-dashoffset:var(--beam-from)}62%,100%{stroke-dashoffset:var(--beam-to)}}
@keyframes sd-beam-hub{0%,100%{transform:none}30%{transform:translateY(-3px) scale(1.05)}70%{transform:none}}
@keyframes sd-beam-ring{0%{transform:scale(1);opacity:0}12%{opacity:.5}90%,100%{transform:scale(1.7);opacity:0}}
.sd-beam{animation:sd-beam var(--beam-time) linear infinite both}
.sd-beam-hub{animation:sd-beam-hub var(--beam-beat) ease-in-out var(--beam-arrive) infinite}
.sd-beam-ring{animation:sd-beam-ring var(--beam-beat) ease-out var(--beam-arrive) infinite both}
[data-beams=off] :is(.sd-beam,.sd-beam-hub,.sd-beam-ring){animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.sd-beam-hub,.sd-beam-ring{animation:none}.sd-beam-ring{opacity:0}.sd-beam{animation:none;stroke-dasharray:none;stroke-width:1.5}.sd-beam:not(:last-child){display:none}}
`;

/** When the head of the light reaches the end of its line, as a share of the cycle: 62% of it covers 1.42 lengths. */
const ARRIVE = 0.62 / 1.42;

const spread = (i: number, n: number) => (n === 1 ? 0.5 : 0.12 + (0.76 * i) / (n - 1));

function Tile({ node, hub }: { node: BeamNode; hub?: boolean }) {
  return (
    <>
      <span
        className={cn(
          "relative grid place-items-center border [&_svg]:size-[45%]",
          hub
            ? "sd-beam-hub size-16 rounded-[calc(var(--radius)*1.2)] border-transparent bg-primary text-primary-foreground shadow-[0_5px_0_-1px_color-mix(in_oklab,var(--primary),var(--background)_35%),0_18px_30px_-8px_color-mix(in_oklab,var(--accent)_45%,transparent)] @md:size-20"
            : "size-11 rounded-ui border-border bg-background bg-linear-to-b from-surface to-surface text-foreground shadow-[0_3px_0_-1px_var(--border),0_10px_18px_-8px_rgb(0_0_0/0.25)] @md:size-12",
        )}
      >
        {node.icon}
      </span>
      <span className={cn("rounded-pill bg-background px-1.5 text-xs whitespace-nowrap", hub ? "font-semibold text-foreground" : "text-muted")}>{node.name}</span>
    </>
  );
}

export function AnimatedBeams({ sources, hub, targets, duration = 4.8, pauseButton = true, className }: AnimatedBeamsProps) {
  const root = React.useRef<HTMLElement>(null);
  const [size, setSize] = React.useState({ width: 640, height: 360 });
  const [paused, setPaused] = React.useState(false);
  const visible = useInView(root);

  React.useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { width: w, height: h } = size;
  const edge = 0.1;
  const beams = [
    ...sources.map((node, i) => ({ node, x: edge, y: spread(i, sources.length), out: false, wait: (i / sources.length) * duration })),
    ...targets.map((node, i) => ({ node, x: 1 - edge, y: spread(i, targets.length), out: true, wait: ARRIVE * duration + (i / targets.length) * duration })),
  ];
  const list = (nodes: BeamNode[]) => nodes.map((n) => n.name).join(", ");

  return (
    <figure
      ref={root}
      data-beams={visible && !paused ? "on" : "off"}
      aria-label={`${hub.name} takes data from ${list(sources)} and sends it to ${list(targets)}`}
      className={cn("@container relative isolate h-[360px] w-full", className)}
      style={{ "--beam-time": `${duration}s`, "--beam-beat": `${duration / Math.max(1, sources.length)}s`, "--beam-arrive": `${duration * ARRIVE}s` } as React.CSSProperties}
    >
      <style href="sd-animated-beams" precedence="default">
        {css}
      </style>
      <svg aria-hidden viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 -z-10 size-full text-accent" fill="none">
        {beams.map(({ node, x, y, out, wait }) => {
          const [ax, ay, bx, by] = out ? [w / 2, h / 2, x * w, y * h] : [x * w, y * h, w / 2, h / 2];
          const mid = (ax + bx) / 2;
          const d = `M${ax} ${ay}C${mid} ${ay} ${mid} ${by} ${bx} ${by}`;
          return (
            <g key={`${out}-${node.name}`}>
              <path d={d} stroke="var(--border)" strokeWidth={1.5} />
              {COMET.map((part) => (
                <path
                  key={part.length}
                  d={d}
                  pathLength={1}
                  className="sd-beam"
                  stroke="currentColor"
                  strokeWidth={part.width}
                  strokeOpacity={part.opacity}
                  strokeDasharray={`${part.length} 3`}
                  style={
                    {
                      "--beam-from": part.length,
                      "--beam-to": part.length - 1.42,
                      animationDelay: `${wait}s`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </g>
          );
        })}
      </svg>
      {beams.map(({ node, x, y, out }) => (
        <div
          key={`${out}-${node.name}`}
          className="absolute flex -translate-x-1/2 -translate-y-[22px] flex-col items-center gap-1.5 @md:-translate-y-6"
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
        >
          <Tile node={node} />
        </div>
      ))}
      <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-8 flex-col items-center gap-3 @md:-translate-y-10">
        <span aria-hidden className="sd-beam-ring absolute top-0 left-1/2 -ml-8 size-16 rounded-[calc(var(--radius)*1.2)] border-2 border-accent @md:-ml-10 @md:size-20" />
        <Tile node={hub} hub />
      </div>
      {pauseButton && <PauseButton paused={paused} onToggle={() => setPaused((p) => !p)} className="absolute bottom-0 left-1/2 -translate-x-1/2" />}
    </figure>
  );
}
