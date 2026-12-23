"use client";

/**
 * Story: the frame every scroll story sits in. A pinned stage where scrolling moves one picture
 * from start to finish, with chapters of text that take turns beside it.
 *
 * It handles the parts every story needs:
 *  - the stage stays put for `screens` screens and reports how far along it is, from 0 to 1
 *  - text sits beside the picture on wide containers and above it on narrow ones; `room` says what is left
 *  - tabbing to a link inside a chapter scrolls to that chapter
 *  - with "reduce motion" on nothing is pinned: one finished picture, then every chapter in order
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, useReducedMotion, useScrollScene } from "@/lib/motion";
import { Scene, type SceneFrame, type SceneSetup } from "@/lib/scene";

export type Chapter = {
  title: React.ReactNode;
  text?: React.ReactNode;
  /** Buttons or links. */
  actions?: React.ReactNode;
};

/** What a scene reads while it draws. */
export type StoryState = {
  /** How far the story is, from 0 to 1. */
  current: number;
  /** True when the whole stage is free for the picture, because the text sits below it. */
  still: boolean;
};

/** Container width from which the text sits beside the picture. Matches Tailwind's @3xl. */
const WIDE = 768;

/** How far `p` is through a stretch of the story, from 0 to 1, eased at both ends. */
export const ease = (p: number, from: number, to: number) => {
  const t = clamp((p - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** The part of the stage the text leaves free, in CSS pixels. `x` and `y` are its middle. */
export function room({ width, height }: Pick<SceneFrame, "width" | "height">, story: StoryState) {
  if (story.still) return { x: width / 2, y: height / 2, width, height };
  if (width >= WIDE) return { x: width * 0.7, y: height / 2, width: width * 0.6, height };
  return { x: width / 2, y: height * 0.66, width, height: height * 0.68 };
}

/** Says whether anything a frame depends on has changed, so a story at rest costs nothing to keep on screen. */
export function changes() {
  let last = "";
  let colors: unknown;
  return (f: SceneFrame, story: StoryState) => {
    const { x, y, over } = f.pointer;
    const now = [story.current.toFixed(5), story.still, f.width, f.height, f.dpr, over.toFixed(2), over > 0.004 && [x.toFixed(1), y.toFixed(1)]].join();
    const same = now === last && colors === f.colors;
    last = now;
    colors = f.colors;
    return !same;
  };
}

/** The pointer's place on the stage, from -1 to 1 each way, easing back to 0 when it leaves. */
export const lean = (f: SceneFrame) => ({
  x: (f.pointer.x / f.width - 0.5) * 2 * f.pointer.over,
  y: (f.pointer.y / f.height - 0.5) * 2 * f.pointer.over,
});

export type StoryProps = {
  chapters: Chapter[];
  /** Where each chapter starts, from 0 to 1. The first should be 0. Spread evenly when left out. */
  marks?: number[];
  /** Heading level of the first chapter. Later ones are one level below it. */
  as?: "h1" | "h2" | "h3";
  /** What the picture shows, for screen readers. */
  label: string;
  /** Draws the picture. Keep it stable (module scope or useCallback). */
  scene?: (story: StoryState) => SceneSetup;
  /** Elements on the stage, behind the scene if there is one. Animate them with `--p`, which runs from 0 to 1. */
  children?: React.ReactNode;
  onProgress?: (progress: number) => void;
  /** The moment shown with reduced motion. */
  rest?: number;
  /** How long the story takes, in screen heights. */
  screens?: number;
  /** A fixed dark backdrop, for pictures that bring their own sky. Text turns white on it. */
  night?: string;
  /** Text colour of each chapter, for a scene that paints its own backdrop. "theme" is the default. */
  tones?: ("theme" | "dark" | "light")[];
  maxDpr?: number;
  className?: string;
};

export function Story({ chapters, marks, as: First = "h2", label, scene, children, onProgress, rest = 1, screens = 5, night, tones, maxDpr = 1.5, className }: StoryProps) {
  const root = React.useRef<HTMLElement>(null);
  const copy = React.useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const [story] = React.useState<StoryState & { redraw: () => void }>(() => ({ current: 0, still: false, redraw: () => {} }));
  const starts = marks ?? chapters.map((_, i) => i / chapters.length);
  const Rest = First === "h1" ? "h2" : "h3";

  const setup = React.useMemo<SceneSetup | null>(
    () =>
      scene
        ? (canvas, el, redraw) => {
            // eslint-disable-next-line react-hooks/immutability -- a handle for scroll to call, never rendered
            story.redraw = redraw;
            return scene(story)(canvas, el, redraw);
          }
        : null,
    [scene, story],
  );

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- a value for the canvas to read, never rendered
    story.still = still;
    story.redraw();
  }, [story, still]);

  const scrollTo = useScrollScene(root, {
    rest,
    onProgress: (p) => {
      // eslint-disable-next-line react-hooks/immutability -- a value for the canvas to read, never rendered
      story.current = p;
      story.redraw();
      [...(copy.current?.children ?? [])].forEach((el, i) => {
        const inn = i === 0 ? 1 : clamp((p - starts[i]) / 0.035);
        const out = i === chapters.length - 1 ? 0 : clamp((p - starts[i + 1] + 0.03) / 0.03);
        const { style } = el as HTMLElement;
        style.opacity = String(inn * (1 - out));
        style.transform = `translateY(${((1 - inn) * 28 - out * 28).toFixed(1)}px)`;
        style.pointerEvents = inn > 0.5 && out < 0.5 ? "auto" : "none";
      });
      onProgress?.(p);
    },
  });

  return (
    <section
      ref={root}
      style={{ "--p": 0, "--screens": screens, background: night } as React.CSSProperties}
      className={cn("@container relative h-[calc(var(--scroll-view,100svh)*var(--screens))] bg-background motion-reduce:h-auto", night && "text-white", className)}
    >
      <div className="sticky top-0 h-[var(--scroll-view,100svh)] overflow-clip motion-reduce:static motion-reduce:h-auto">
        <div role="img" aria-label={label} className="absolute inset-0 motion-reduce:relative motion-reduce:h-[var(--scroll-view,100svh)]">
          {children}
          {setup && <Scene setup={setup} maxDpr={maxDpr} pauseButton={false} className="absolute! inset-0 rounded-none!" />}
        </div>
        <div
          ref={copy}
          className={cn(
            "pointer-events-none absolute inset-x-6 top-0 grid h-[36%] place-items-center text-center *:col-start-1 *:row-start-1",
            "@3xl:right-auto @3xl:left-[6%] @3xl:h-full @3xl:w-[36%] @3xl:place-items-center @3xl:text-left",
            "motion-reduce:static motion-reduce:h-auto! motion-reduce:w-auto! motion-reduce:place-items-start! motion-reduce:gap-8 motion-reduce:p-6 motion-reduce:text-left motion-reduce:*:col-start-auto! motion-reduce:*:row-start-auto! motion-reduce:*:transform-none! motion-reduce:*:opacity-100! motion-reduce:@3xl:p-12",
          )}
        >
          {chapters.map(({ title, text, actions }, i) => {
            const Heading = i ? Rest : First;
            const tone = tones?.[i] ?? "theme";
            return (
              <div
                key={i}
                style={{ opacity: i ? 0 : 1 }}
                onFocus={() => scrollTo(Math.min(1, i === chapters.length - 1 ? 1 : (starts[i] + starts[i + 1]) / 2))}
                className={cn("flex w-full flex-col items-center gap-3 motion-reduce:pointer-events-auto! motion-reduce:items-start @3xl:items-start @3xl:gap-5", tone === "light" && "text-white motion-reduce:text-foreground", tone === "dark" && "text-[#1c1a22] motion-reduce:text-foreground")}
              >
                <Heading className="display text-3xl text-balance @3xl:text-5xl">{title}</Heading>
                {text && <p className={cn("max-w-md text-sm leading-relaxed text-pretty @3xl:text-base", night ? "text-white/85" : tone === "theme" ? "text-muted" : "motion-reduce:text-muted")}>{text}</p>}
                {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
