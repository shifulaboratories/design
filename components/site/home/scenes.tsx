"use client";

/**
 * The live scenes on the home page, each one a component from the library. The page opens on the
 * Shifu mark, which turns into the keyboard; the rest load as they come near the screen.
 */
import * as React from "react";
import dynamic from "next/dynamic";
import { Keyboard3d } from "@/components/ui/keyboard-3d";
import { clamp, lerp, phase, useReducedMotion, useScrollProgress } from "@/lib/motion";
import type { SceneFrame } from "@/lib/scene";
import type { View } from "@/lib/solids";
import { cn } from "@/lib/utils";
import { between, caseSolids, keyboardView, PITCH, rescale, spotIn, toChip, YAW } from "./keyboard-case";
import { MarkScene } from "./mark-scene";
import { Stage } from "./stage";

const ExplodedChip = dynamic(() => import("@/components/ui/exploded-chip").then((m) => m.ExplodedChip));
const ShatteredGlass = dynamic(() => import("@/components/ui/shattered-glass").then((m) => m.ShatteredGlass));
const InfiniteCanvas = dynamic(() => import("@/components/ui/infinite-canvas").then((m) => m.InfiniteCanvas));

/** The pinned story in screens of scrolling, one part after another. */
const LANDED = 1.24;
const OPEN = [1.62, 2.75] as const;
const CHIP = [2.72, 4.6] as const;
const TOTAL = 4.85;
/** How far the keyboard is open when the camera starts to move in. */
const DIVE = 0.42;
const from = (a: number, b: number) => phase(a / TOTAL, b / TOTAL);

const layers: React.ComponentProps<typeof ExplodedChip>["layers"] = [
  { title: "Your theme", detail: "It picks up your colours" },
  { title: "The component", detail: "One file, and it’s yours to edit" },
  { title: "Small helpers", detail: "They come along when you install" },
  { title: "React and Tailwind", detail: "The stack you already use" },
  { title: "No 3D packages", detail: "Plain canvas, CSS and WebGL" },
];

/**
 * One object all the way through. The Shifu mark melts and sets as a keyboard, which types. Then its keys
 * pop off, the plate under them lifts, and the camera drops onto the chip inside, which comes apart.
 * Without motion, the mark, the keyboard and the chip follow each other as plain sections.
 */
export function Opening({ title, description, line, detail, inside, children, keyboardLink, chipLink }: { title: string; description: string; line: string; detail: string; inside: string; children: React.ReactNode; keyboardLink: React.ReactNode; chipLink: React.ReactNode }) {
  const root = React.useRef<HTMLDivElement>(null);
  const logo = React.useRef<HTMLDivElement>(null);
  const keyboard = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const flight = React.useRef(0);
  const open = React.useRef(0);
  const chip = React.useRef(0);
  const [landed, setLanded] = React.useState(false);
  const [opened, setOpened] = React.useState(false);
  const goTo = useScrollProgress(
    root,
    (p) => {
      const at = p * TOTAL;
      flight.current = clamp(at / LANDED);
      open.current = clamp((at - OPEN[0]) / (OPEN[1] - OPEN[0]));
      chip.current = (at - CHIP[0]) / (CHIP[1] - CHIP[0]);
      root.current?.style.setProperty("--p", p.toFixed(4));
      setLanded(at >= LANDED);
      setOpened(open.current > 0.3);
    },
    "contain",
    { speed: 14, rest: 0 },
  );

  // Both canvases look through one camera, so the keys and what is under them stay lined up.
  const shared = React.useRef({ yaw: YAW, pitch: PITCH, matrix: null as Float32Array | null });
  const keyboardCamera = React.useCallback(
    (f: SceneFrame, yaw: number, pitch: number) => {
      if (reduced || !root.current || !keyboard.current) return null;
      Object.assign(shared.current, { yaw, pitch });
      // Until the camera dives in, the keys' own view is exact. After that, follow the chip's.
      if (open.current > DIVE && shared.current.matrix) return shared.current.matrix;
      return keyboardView(f, spotIn(root.current.firstElementChild as HTMLElement, keyboard.current), yaw, pitch).matrix;
    },
    [reduced],
  );
  const place = React.useCallback(
    (f: SceneFrame, own: View, p: number) => {
      if (reduced || !root.current) return { camera: own };
      if (!open.current) return null;
      const { yaw, pitch } = shared.current;
      const far = keyboardView(f, spotIn(root.current.firstElementChild as HTMLElement, keyboard.current), yaw, pitch);
      const dive = clamp((open.current - DIVE) / (1 - DIVE));
      const camera = between({ ...far, matrix: rescale(far.matrix, "chip"), eye: toChip(far.eye) }, own, dive * dive * (3 - 2 * dive), f);
      shared.current.matrix = rescale(camera.matrix, "keyboard");
      const drop = clamp(p / 0.3);
      return { camera, solids: caseSolids(f, open.current, drop), reach: drop < 1 ? lerp(10.5, 4, drop) : undefined, shadow: drop };
    },
    [reduced],
  );

  return (
    // Runs up behind the site header, so the first screen is all scene.
    <div ref={root} style={{ "--p": 0, "--tall": TOTAL + 1 } as React.CSSProperties} className="-mt-14 h-[calc(var(--tall)*100svh)] motion-reduce:h-auto">
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-clip motion-reduce:static motion-reduce:flex motion-reduce:h-auto motion-reduce:flex-col">
        <div className="absolute inset-0 motion-reduce:relative motion-reduce:h-svh motion-reduce:min-h-[34rem]">
          <div
            aria-hidden
            style={{ opacity: `calc(1 - ${from(0.15, 0.7)})` }}
            className="absolute top-[34%] left-1/2 size-[150vmin] -translate-1/2 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_26%,transparent),color-mix(in_oklab,var(--accent)_9%,transparent)_45%,transparent)] md:top-1/2 md:left-[70%]"
          />
          <div className={cn("absolute inset-0 transition-opacity delay-300 duration-300", landed && "pointer-events-none opacity-0")}>
            <MarkScene flight={flight} logo={logo} keyboard={keyboard} className="size-full rounded-none" />
          </div>
          <div ref={logo} aria-hidden className="pointer-events-none absolute top-[34%] left-1/2 size-[min(74vw,40svh)] -translate-1/2 md:top-[52%] md:left-[70%] md:size-[min(44vw,70svh)]" />
          <div
            onFocus={() => flight.current > 0.3 && window.scrollTo(0, 0)}
            style={{ opacity: `calc(1 - ${from(0.1, 0.45)})`, transform: `translateY(calc(${from(0, 0.6)} * -16svh))` }}
            className="pointer-events-none relative mx-auto flex h-full max-w-7xl flex-col items-center justify-end gap-5 px-5 pb-[9svh] text-center md:items-start md:justify-center md:pt-14 md:pb-0 md:text-left"
          >
            <h1 className="display max-w-[10ch] text-[clamp(2.75rem,min(6.6vw,15svh),6.5rem)]! text-balance">{title}</h1>
            <p className="max-w-sm text-pretty text-muted md:text-lg">{description}</p>
            <div className={cn("flex flex-wrap justify-center gap-3", !landed && "*:pointer-events-auto")}>{children}</div>
          </div>
        </div>

        <div
          onFocus={() => (flight.current < 1 || open.current > 0.2) && goTo((LANDED + 0.2) / TOTAL)}
          style={{ "--words": `calc(1 - ${from(1.62, 1.85)})` } as React.CSSProperties}
          className={cn(
            "absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 pt-14 transition-opacity duration-300 motion-reduce:pointer-events-auto motion-reduce:static motion-reduce:py-20 motion-reduce:opacity-100",
            !landed && "opacity-0",
            (!landed || opened) && "pointer-events-none",
          )}
        >
          {/* Its canvas covers the screen, so keys can fly off it. The empty box is where the keyboard goes. */}
          <Keyboard3d
            text={line}
            description={detail}
            typing={landed}
            open={reduced ? undefined : open}
            camera={keyboardCamera}
            className="motion-safe:[&_[role=group]]:absolute motion-safe:[&_[role=group]]:inset-0 motion-safe:[&_[role=group]]:mt-0! motion-safe:[&_[role=group]]:h-full! motion-safe:[&_[role=group]]:max-w-none! motion-safe:[&_[role=group]]:rounded-none! [&_h2]:text-[clamp(2.25rem,min(7vw,12svh),5.5rem)]! [&>div:first-child]:opacity-[var(--words)] motion-reduce:[&>div:first-child]:opacity-100"
          />
          <div ref={keyboard} aria-hidden className="pointer-events-none h-[clamp(14rem,min(54vw,100svh-20rem),44rem)] w-full max-w-7xl max-sm:h-80 motion-reduce:invisible motion-reduce:absolute" />
          <div className="relative z-10 opacity-[var(--words)] motion-reduce:opacity-100">{keyboardLink}</div>
        </div>

        {/* Below the keyboard in the stack, so the keys pass in front of the chip. Only the heading stays above them. */}
        <div
          onFocus={() => chip.current <= 0 && goTo((CHIP[0] + 1.1) / TOTAL)}
          className={cn("absolute inset-0 motion-reduce:pointer-events-auto motion-reduce:relative", !opened && "pointer-events-none")}
        >
          <h2
            style={{ opacity: `calc(${from(1.95, 2.2)} * (1 - ${from(2.42, 2.62)}))`, transform: `translateY(calc((1 - ${from(1.95, 2.3)}) * 3svh))` }}
            className="display pointer-events-none absolute inset-x-0 top-[13svh] z-10 px-5 text-center text-[clamp(2.25rem,min(7vw,12svh),5.5rem)]! motion-reduce:static motion-reduce:transform-none! motion-reduce:opacity-100!"
          >
            {inside}
          </h2>
          <ExplodedChip key={String(reduced)} progress={reduced ? undefined : chip} place={place} className="bg-transparent" layers={layers} />
          <div style={{ opacity: from(4.2, 4.5) }} className={cn("absolute inset-x-0 bottom-2 flex justify-center max-md:bottom-[18svh] motion-reduce:static motion-reduce:pb-[20svh] motion-reduce:opacity-100! md:motion-reduce:pb-4", !opened && "invisible motion-reduce:visible")}>
            {chipLink}
          </div>
        </div>
      </div>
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
