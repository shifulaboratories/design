"use client";

/**
 * The live scenes on the home page, each one a component from the library. The page opens on the
 * Shifu mark, which turns into the keyboard; the rest load as they come near the screen.
 */
import * as React from "react";
import dynamic from "next/dynamic";
import { Keyboard3d } from "@/components/ui/keyboard-3d";
import { phase, useScrollProgress } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MarkScene } from "./mark-scene";
import { Stage } from "./stage";

const ExplodedChip = dynamic(() => import("@/components/ui/exploded-chip").then((m) => m.ExplodedChip));
const ShatteredGlass = dynamic(() => import("@/components/ui/shattered-glass").then((m) => m.ShatteredGlass));
const InfiniteCanvas = dynamic(() => import("@/components/ui/infinite-canvas").then((m) => m.InfiniteCanvas));

/** The mark becomes the keyboard over this much of the pinned stretch. The rest is time to type. */
const LANDED = 0.62;

/**
 * The Shifu mark in liquid. Scrolling melts it, and it sets as a keyboard that types the next line.
 * Without motion, the two follow each other as plain sections.
 */
export function Opening({ title, description, line, detail, children, action }: { title: string; description: string; line: string; detail: string; children: React.ReactNode; action: React.ReactNode }) {
  const root = React.useRef<HTMLDivElement>(null);
  const logo = React.useRef<HTMLDivElement>(null);
  const keyboard = React.useRef<HTMLDivElement>(null);
  const flight = React.useRef(0);
  const [landed, setLanded] = React.useState(false);
  const goTo = useScrollProgress(
    root,
    (p) => {
      flight.current = Math.min(1, p / LANDED);
      root.current?.style.setProperty("--p", p.toFixed(4));
      setLanded(p >= LANDED);
    },
    "contain",
    { speed: 14, rest: 0 },
  );
  return (
    // Runs up behind the site header, so the first screen is all scene.
    <div ref={root} style={{ "--p": 0 } as React.CSSProperties} className="-mt-14 h-[300svh] motion-reduce:h-auto">
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-clip motion-reduce:static motion-reduce:h-auto">
        <div className="absolute inset-0 motion-reduce:relative motion-reduce:h-svh motion-reduce:min-h-[34rem]">
          <div
            aria-hidden
            style={{ opacity: `calc(1 - ${phase(0.1, 0.5)})` }}
            className="absolute top-[34%] left-1/2 size-[150vmin] -translate-1/2 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_26%,transparent),color-mix(in_oklab,var(--accent)_9%,transparent)_45%,transparent)] md:top-1/2 md:left-[70%]"
          />
          <div className={cn("absolute inset-0 transition-opacity delay-300 duration-300", landed && "pointer-events-none opacity-0")}>
            <MarkScene flight={flight} logo={logo} keyboard={keyboard} className="size-full rounded-none" />
          </div>
          <div ref={logo} aria-hidden className="pointer-events-none absolute top-[34%] left-1/2 size-[min(74vw,40svh)] -translate-1/2 md:top-[52%] md:left-[70%] md:size-[min(44vw,70svh)]" />
          <div
            onFocus={() => flight.current > 0.3 && window.scrollTo(0, 0)}
            style={{ opacity: `calc(1 - ${phase(0.06, 0.24)})`, transform: `translateY(calc(${phase(0, 0.3)} * -16svh))` }}
            className="pointer-events-none relative mx-auto flex h-full max-w-7xl flex-col items-center justify-end gap-5 px-5 pb-[9svh] text-center md:items-start md:justify-center md:pt-14 md:pb-0 md:text-left"
          >
            <h1 className="display max-w-[10ch] text-[clamp(2.75rem,min(6.6vw,15svh),6.5rem)]! text-balance">{title}</h1>
            <p className="max-w-sm text-pretty text-muted md:text-lg">{description}</p>
            <div className={cn("flex flex-wrap justify-center gap-3", !landed && "*:pointer-events-auto")}>{children}</div>
          </div>
        </div>
        <div
          onFocus={() => flight.current < 1 && goTo(LANDED + 0.12)}
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-2 pt-14 transition-opacity duration-300 motion-reduce:pointer-events-auto motion-reduce:static motion-reduce:py-20 motion-reduce:opacity-100",
            !landed && "pointer-events-none opacity-0",
          )}
        >
          <div ref={keyboard} className="contents">
            <Keyboard3d
              text={line}
              description={detail}
              typing={landed}
              className="[&_[role=group]]:h-[clamp(14rem,min(54vw,100svh-20rem),44rem)] [&_[role=group]]:max-w-7xl max-sm:[&_[role=group]]:h-80 [&_h2]:text-[clamp(2.25rem,min(7vw,12svh),5.5rem)]!"
            />
          </div>
          <div className="relative z-10">{action}</div>
        </div>
      </div>
    </div>
  );
}

/** The chip comes apart as you scroll, one layer for each thing a component is made of. */
export function Inside({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Stage className="min-h-[300svh] motion-reduce:min-h-[min(100svh,760px)]">
        <ExplodedChip
          title={title}
          screens={3}
          className="bg-transparent"
          layers={[
            { title: "Your theme", detail: "It picks up your colours" },
            { title: "The component", detail: "One file, and it’s yours to edit" },
            { title: "Small helpers", detail: "They come along when you install" },
            { title: "React and Tailwind", detail: "The stack you already use" },
            { title: "No 3D packages", detail: "Plain canvas, CSS and WebGL" },
          ]}
        />
      </Stage>
      <div className="absolute inset-x-0 bottom-2 flex justify-center max-md:bottom-[18svh] motion-reduce:bottom-2">{children}</div>
    </div>
  );
}

/**
 * A pane of glass with the whole library behind it. It breaks where you click, and scrolling blows it
 * out of the way, which leaves the wall to throw around.
 */
export function GlassWall({ text, items, children }: { text: string; items: { name: string; title: string }[]; children: React.ReactNode }) {
  const root = React.useRef<HTMLElement>(null);
  const blown = React.useRef(0);
  const pictures = React.useMemo(
    () => items.map(({ name, title }) => ({ src: `/thumbs/shifu/${name}.webp`, alt: title, title, href: `/components/${name}` })),
    [items],
  );
  useScrollProgress(
    root,
    (raw) => {
      // The last stretch is time with the wall, and then the next section rises over it.
      const p = Math.min(1, raw * 1.6);
      root.current?.style.setProperty("--p", p.toFixed(4));
      blown.current = Math.max(0, (p - 0.2) / 0.42);
      // Once it is gone, clicks and focus belong to the wall.
      root.current?.style.setProperty("--glass", p > 0.66 ? "hidden" : "visible");
    },
    "contain",
    { speed: 14, rest: 0 },
  );
  return (
    <section ref={root} style={{ "--p": 0 } as React.CSSProperties} className="h-[360svh] motion-reduce:h-auto">
      <Stage className="sticky top-0 h-svh min-h-[32rem] overflow-clip motion-reduce:static motion-reduce:flex motion-reduce:h-auto motion-reduce:flex-col">
        <div style={{ opacity: `calc(0.18 + ${phase(0.18, 0.45)} * 0.82)` }} className="h-full motion-reduce:h-svh motion-reduce:opacity-100!">
          {/* Fades out at the top and bottom, so the wall has no edge. */}
          <InfiniteCanvas
            label="Animated components"
            items={pictures}
            size={300}
            className="h-full mask-[linear-gradient(transparent,black_18%,black_74%,transparent)]"
          />
        </div>
        <div
          style={{ opacity: `calc(1 - ${phase(0.5, 0.66)})`, visibility: `var(--glass, visible)` as React.CSSProperties["visibility"] }}
          className="absolute inset-0 motion-reduce:static motion-reduce:order-first"
        >
          <ShatteredGlass text={text} breakAfter={null} progress={blown} className="h-full [&_[role=group]]:h-full motion-reduce:[&_[role=group]]:h-[30rem]" />
        </div>
        <div style={{ opacity: phase(0.55, 0.7) }} className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-10 motion-reduce:static motion-reduce:opacity-100! *:pointer-events-auto">
          {children}
        </div>
      </Stage>
    </section>
  );
}
