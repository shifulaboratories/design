"use client";

/**
 * The home page's pinned story. One blob of liquid metal turns into the Shifu mark, a keyboard, a card, a
 * chart and then a whole website, which changes themes as more metal washes over it. Every shape sets as the
 * real component, so each one can be used before it melts again. Without motion they follow each other as
 * plain sections.
 */
import * as React from "react";
import dynamic from "next/dynamic";
import { HolographicCard } from "@/components/ui/holographic-card";
import { Keyboard3d } from "@/components/ui/keyboard-3d";
import { clamp, lerp, useReducedMotion, useScrollProgress } from "@/lib/motion";
import type { SceneFrame } from "@/lib/scene";
import { getTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { DemoSite } from "./demo-site";
import { keyboardView, spotIn } from "./keyboard-case";
import { AWAY, Liquid, type Bars } from "./liquid";
import { at, during, part } from "./timeline";

const BarChart3d = dynamic(() => import("@/components/ui/bar-chart-3d").then((m) => m.BarChart3d));

const columns = ["Q1", "Q2", "Q3", "Q4"];
const rows = [
  { label: "2026", values: [180, 260, 310, 400] },
  { label: "2025", values: [120, 210, 190, 290] },
  { label: "2024", values: [70, 90, 150, 170] },
];
const bars: Bars = { columns: columns.length, shares: rows.map((r) => r.values.map((v) => v / 400)) };

type Shape = "keyboard" | "card" | "chart";
/** When each real component is standing: from when the metal starts to pull back, to when it has crept over it again. */
const stands: Record<Shape, readonly [from: number, to: number]> = {
  keyboard: [lerp(at.land[0], at.land[1], 0.8), lerp(at.card[0], at.card[1], 0.2)],
  card: [lerp(at.card[0], at.card[1], 0.82), lerp(at.chart[0], at.chart[1], 0.2)],
  chart: [lerp(at.chart[0], at.chart[1], 0.82), lerp(at.flood[0], at.flood[1], 0.2)],
};
const SITE = lerp(at.flood[0], at.flood[1], 0.8);
const within = (story: number, [a, b]: readonly [number, number], early = 0) => story >= a - early && story < b;

export type Panel = { title: string; text: string; link: React.ReactNode };
export type Look = { theme: string; title: string; text: string; image: string; action: React.ReactNode };

/** On a phone the words, the thing and its link are stacked. On a wide screen the thing gets the right side, like the mark. */
const layout =
  "mx-auto grid h-full w-full max-w-7xl gap-x-10 gap-y-[2.5svh] px-5 pt-[calc(3.5rem+4svh)] pb-[3svh] [grid-template:'words'_auto_'thing'_minmax(0,1fr)_'link'_auto/minmax(0,1fr)] landscape:pt-14 landscape:pb-0 landscape:[grid-template:'words_thing'_minmax(0,1.1fr)_'link_thing'_minmax(0,1fr)/minmax(0,5fr)_minmax(0,7fr)] motion-reduce:h-auto motion-reduce:py-16";
const words = "flex flex-col items-center gap-3 text-center [grid-area:words] landscape:items-start landscape:self-end landscape:text-left";
const heading = "display text-[clamp(2.5rem,min(6vw,12svh),5.5rem)]! text-balance";

function Panel({ title, text, link, from, to, live, typed, onFocus, children }: Panel & { from: number; to: number; live: boolean; /** The component writes the words itself. */ typed?: boolean; onFocus: () => void; children: React.ReactNode }) {
  const opacity = `calc(${during(from - 0.45, from - 0.15)} * (1 - ${during(to, to + 0.25)}))`;
  const transform = `translateY(calc((1 - ${during(from - 0.45, from - 0.1)}) * 4svh - ${during(to, to + 0.3)} * 4svh))`;
  return (
    <div onFocus={onFocus} className={cn("absolute inset-0 motion-reduce:pointer-events-auto motion-reduce:relative", !live && "pointer-events-none")}>
      <div className={layout}>
        <div style={{ opacity, transform }} className={cn(words, "motion-reduce:transform-none! motion-reduce:opacity-100!", typed && "invisible")}>
          {typed ? <p className={heading}>{title}</p> : <h2 className={heading}>{title}</h2>}
          <p className="max-w-lg text-pretty text-muted">{text}</p>
        </div>
        {children}
        <div style={{ opacity }} className="z-10 text-center [grid-area:link] motion-reduce:opacity-100! landscape:-ml-4 landscape:text-left">
          {link}
        </div>
      </div>
    </div>
  );
}

export function Shapeshifter({ title, description, children, keyboard, card, chart, looks }: { title: string; description: string; children: React.ReactNode; keyboard: Panel; card: Panel; chart: Panel; looks: Look[] }) {
  const root = React.useRef<HTMLDivElement>(null);
  const pin = React.useRef<HTMLDivElement>(null);
  const story = React.useRef(0);
  const logoSpot = React.useRef<HTMLDivElement>(null);
  const keyboardSpot = React.useRef<HTMLDivElement>(null);
  const cardSpot = React.useRef<HTMLDivElement>(null);
  const chartSpot = React.useRef<HTMLElement>(null);
  const site = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  /** What is on the page, as one string, so scrolling only re-renders when it changes. */
  const [now, setNow] = React.useState("mark");
  const has = (name: string) => reduced || now.split(" ").includes(name);

  const goTo = useScrollProgress(
    root,
    (p) => {
      const s = (story.current = p * at.end);
      root.current?.style.setProperty("--p", p.toFixed(5));
      // The middle of each wave, where one theme ends and the next begins.
      at.waves.forEach((wave, i) => {
        const t = part(s, wave);
        root.current?.style.setProperty(`--wave-${i + 1}`, clamp(lerp(-0.5, 1.5, t * t * (3 - 2 * t))).toFixed(4));
      });
      setNow(
        [
          s < 0.4 && "mark",
          ...(Object.keys(stands) as Shape[]).flatMap((k) => [within(s, stands[k]) && k, within(s, stands[k], 1.6) && `near-${k}`]),
          s > at.chart[0] && "near-site",
          s >= SITE && "site",
          `look-${at.waves.filter((wave) => part(s, wave) > 0.5).length}`,
        ].filter(Boolean).join(" "),
      );
    },
    "contain",
    { speed: 14, rest: 0 },
  );
  const rest = (shape: Shape) => () => !within(story.current, stands[shape]) && goTo((stands[shape][0] + 0.45) / at.end);

  // The keyboard's canvas covers the screen, so its glow isn't cut off. The empty box says where it goes.
  const keyboardCamera = React.useCallback(
    (f: SceneFrame, yaw: number, pitch: number) => (reduced || !pin.current ? null : keyboardView(f, spotIn(pin.current, keyboardSpot.current), yaw, pitch).matrix),
    [reduced],
  );
  const findChart = React.useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const look = () => (chartSpot.current = el.querySelector<HTMLElement>("[data-spot]")?.closest<HTMLElement>("[role=group]") ?? el);
    look();
    const seen = new MutationObserver(look);
    seen.observe(el, { childList: true, subtree: true });
    return () => seen.disconnect();
  }, []);

  /** Shown or not, and kept off the screen while it isn't needed, so its scene stops drawing. */
  const stand = (shape: Shape) => ({
    "data-away": has(`near-${shape}`) ? undefined : "",
    style: { opacity: has(shape) ? 1 : 0, transform: has(`near-${shape}`) ? undefined : `translateY(-${AWAY}px)` },
  });

  return (
    // Runs up behind the site header, so the first screen is all scene.
    <div ref={root} style={{ "--p": 0, "--tall": at.end + 1 } as React.CSSProperties} className="-mt-14 h-[calc(var(--tall)*100svh)] motion-reduce:h-auto">
      <div ref={pin} className="sticky top-0 h-svh min-h-[34rem] overflow-clip motion-reduce:static motion-reduce:h-auto">
        <div className="absolute inset-0 motion-reduce:relative motion-reduce:h-svh motion-reduce:min-h-[34rem]">
          <div
            aria-hidden
            style={{ opacity: `calc(1 - ${during(0.15, 0.8)})` }}
            className="absolute top-[calc(3.5rem+21svh)] left-1/2 size-[150vmin] -translate-1/2 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_26%,transparent),color-mix(in_oklab,var(--accent)_9%,transparent)_45%,transparent)] landscape:top-1/2 landscape:left-[70%]"
          />
          <div ref={logoSpot} aria-hidden className="pointer-events-none absolute top-[calc(3.5rem+21svh)] left-1/2 size-[min(70vw,33svh)] -translate-1/2 landscape:top-[52%] landscape:left-[70%] landscape:size-[min(44vw,70svh)]" />
          {/* The metal lies over everything. Only the mark on the first screen answers to the pointer. */}
          <div className={cn("absolute inset-0 z-20", !has("mark") && "pointer-events-none [&_button]:hidden")}>
            <Liquid story={story} logo={logoSpot} keyboard={keyboardSpot} card={cardSpot} chart={chartSpot} site={site} bars={bars} className="size-full rounded-none" />
          </div>
          <div
            onFocus={() => story.current > 0.4 && window.scrollTo(0, 0)}
            style={{ opacity: `calc(1 - ${during(0.1, 0.5)})`, transform: `translateY(calc(${during(0, 0.7)} * -16svh))` }}
            className="pointer-events-none relative z-30 mx-auto flex h-full max-w-7xl flex-col items-center justify-end gap-[2.2svh] px-5 pb-[5svh] text-center landscape:items-start landscape:justify-center landscape:pt-14 landscape:pb-0 landscape:gap-5 landscape:text-left"
          >
            <h1 className="display max-w-[10ch] text-[clamp(2.25rem,min(10.5vw,6.2svh),6rem)]! landscape:text-[clamp(2.5rem,min(6.6vw,15svh),6.5rem)]! text-balance">{title}</h1>
            <p className="max-w-sm text-pretty text-muted md:text-lg">{description}</p>
            <div className={cn("flex flex-wrap justify-center gap-3", has("mark") && "*:pointer-events-auto")}>{children}</div>
          </div>
        </div>

        <Panel {...keyboard} typed from={at.land[1]} to={at.card[0]} live={has("keyboard")} onFocus={rest("keyboard")}>
          <div {...stand("keyboard")} className="absolute inset-0 motion-reduce:transform-none! motion-reduce:opacity-100!">
            <Keyboard3d
              text={keyboard.title}
              description={keyboard.text}
              typing={has("keyboard")}
              camera={keyboardCamera}
              className={cn(
                layout,
                "motion-reduce:h-full! [&_h2]:text-[clamp(2.5rem,min(6vw,12svh),5.5rem)]! [&>div:first-child]:px-0 [&>div:first-child]:[grid-area:words] landscape:[&>div:first-child]:items-start landscape:[&>div:first-child]:self-end landscape:[&>div:first-child]:text-left",
                "motion-reduce:[&>[role=group]]:mt-0! motion-reduce:[&>[role=group]]:[grid-area:thing] landscape:motion-reduce:[&>[role=group]]:row-span-2",
                "motion-safe:[&>[role=group]]:absolute motion-safe:[&>[role=group]]:inset-0 motion-safe:[&>[role=group]]:mt-0! motion-safe:[&>[role=group]]:h-full! motion-safe:[&>[role=group]]:max-w-none! motion-safe:[&>[role=group]]:rounded-none!",
              )}
            />
          </div>
          <div ref={keyboardSpot} aria-hidden className="pointer-events-none min-h-0 [grid-area:thing] portrait:-mx-5 motion-reduce:h-[24rem]" />
        </Panel>

        <Panel {...card} from={at.card[1]} to={at.chart[0]} live={has("card")} onFocus={rest("card")}>
          <div {...stand("card")} className="flex min-h-0 items-center justify-center [grid-area:thing] motion-reduce:transform-none! motion-reduce:opacity-100!">
            <div ref={cardSpot} className="w-[min(17rem,66vw,34svh)] landscape:w-[min(25rem,34vw,50svh)] rounded-ui">
              <HolographicCard className="flex aspect-[5/7] flex-col justify-between p-[8%] [container-type:inline-size]">
                <div className="flex items-start justify-between text-sm font-medium">
                  <span>Shifu</span>
                  <span className="tabular-nums">0001</span>
                </div>
                <svg aria-hidden viewBox="0 0 100 100" className="mx-auto w-3/5 stroke-white" strokeWidth="13" strokeLinecap="round">
                  {[0, 45, 90, 135].map((a) => <path key={a} d="M10 50H90" transform={`rotate(${a} 50 50)`} />)}
                </svg>
                <div>
                  <p className="display text-[clamp(1.35rem,11cqw,2.75rem)]!">Holographic card</p>
                  <p className="mt-2 text-sm">The foil moves with the light.</p>
                </div>
              </HolographicCard>
            </div>
          </div>
        </Panel>

        <Panel {...chart} from={at.chart[1]} to={at.flood[0]} live={has("chart")} onFocus={rest("chart")}>
          <div ref={findChart} {...stand("chart")} className="flex min-h-0 flex-col items-center justify-center [grid-area:thing] motion-reduce:transform-none! motion-reduce:opacity-100!">
            {has("near-chart") || has("near-site") || now.includes("card") ? (
              <BarChart3d title="Orders" columns={columns} rows={rows} className="flex max-h-[40rem] min-h-0 flex-1 flex-col motion-reduce:min-h-[28rem] [&>[role=group]]:aspect-auto! [&>[role=group]]:min-h-0 [&>[role=group]]:flex-1 [&>[role=group]]:rounded-none" />
            ) : null}
          </div>
        </Panel>

        <div ref={site} className={cn("absolute inset-0 motion-reduce:static", !has("site") && "pointer-events-none opacity-0")}>
          {(has("near-site") || has("site")) &&
            looks.map((look, i) => (
              <div
                key={look.theme}
                onFocus={() => !(has("site") && has(`look-${i}`)) && goTo(((i ? at.waves[i - 1][1] : at.flood[1]) + 0.2) / at.end)}
                style={{ clipPath: i ? `inset(calc((1 - var(--wave-${i}, 0)) * 100%) 0 0 0)` : undefined }}
                className="absolute inset-0 motion-reduce:relative motion-reduce:h-svh motion-reduce:min-h-[40rem] motion-reduce:[clip-path:none]!"
              >
                <DemoSite theme={getTheme(look.theme)} title={look.title} text={look.text} image={look.image}>
                  {look.action}
                </DemoSite>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
