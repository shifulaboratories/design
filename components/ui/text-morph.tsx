"use client";
/**
 * TextMorph: one word melts into the next, like ink running together.
 *
 * Use when: a headline ends in a word that changes, to list who or what something is for.
 *
 * Usage:
 * ```tsx
 * <h1>We automate <TextMorph words={["invoices", "follow-ups", "reports"]} className="text-accent" /></h1>
 * ```
 */
import * as React from "react";
import { useInView, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type TextMorphProps = {
  words: string[];
  /** Seconds each word rests before it melts. */
  interval?: number;
  /** Seconds one melt takes. */
  duration?: number;
  /** Start over after the last word. By default it plays through once and rests there. */
  loop?: boolean;
  /** Hold on the current word. Looping text needs a way to pause it, so wire this to a button. */
  paused?: boolean;
  className?: string;
};

export function TextMorph({ words, interval = 1.6, duration = 0.9, loop = false, paused = false, className }: TextMorphProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  const box = React.useRef<HTMLSpanElement>(null);
  const incoming = React.useRef<HTMLSpanElement>(null);
  const outgoing = React.useRef<HTMLSpanElement>(null);
  const filterId = `morph${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const inView = useInView(root, { amount: 0.1 });
  const reduced = useReducedMotion();
  const [{ index, previous }, setWord] = React.useState<{ index: number; previous: number | null }>({ index: 0, previous: null });
  const atEnd = !loop && index >= words.length - 1;
  const playing = inView && !paused && !reduced && !atEnd && words.length > 1;

  React.useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => setWord((w) => ({ index: (w.index + 1) % words.length, previous: w.index })),
      (interval + (previous === null ? 0 : duration)) * 1000,
    );
    return () => clearTimeout(timer);
  }, [playing, index, previous, interval, duration, words.length]);

  React.useLayoutEffect(() => {
    const frame = box.current;
    const next = incoming.current;
    const old = outgoing.current;
    if (previous === null || reduced || !frame || !next || !old) return;
    const timing = { duration: duration * 1000, easing: "ease-in-out", fill: "both" } as const;
    // Two blurred words, then a filter that hardens the overlap back into crisp edges: that's the melt.
    frame.style.filter = `url(#${filterId})`;
    const runs = [
      old.animate(
        [
          { filter: "blur(0)", opacity: 1, transform: "none" },
          { filter: "blur(.12em)", opacity: 0.75, offset: 0.5 },
          { filter: "blur(.24em)", opacity: 0, transform: "scaleY(.86)" },
        ],
        timing,
      ),
      next.animate(
        [
          { filter: "blur(.24em)", opacity: 0, transform: "scaleY(.86)" },
          { filter: "blur(.12em)", opacity: 0.75, offset: 0.5 },
          { filter: "blur(0)", opacity: 1, transform: "none" },
        ],
        timing,
      ),
      frame.animate([{ width: `${old.offsetWidth}px` }, { width: `${next.offsetWidth}px` }], { ...timing, fill: "none" }),
    ];
    runs[1].onfinish = () => {
      frame.style.filter = "";
      runs[1].cancel();
    };
    return () => {
      frame.style.filter = "";
      runs.forEach((r) => r.cancel());
    };
  }, [index, previous, duration, reduced, filterId]);

  return (
    <span ref={root} className={cn("relative inline-block whitespace-nowrap", className)}>
      <span className="sr-only">{words.join(", ")}</span>
      <span ref={box} aria-hidden className="relative inline-flex justify-center">
        <span ref={incoming} className="inline-block">
          {words[index] ?? words[0]}
        </span>
        {previous !== null && !reduced && (
          <span ref={outgoing} className="absolute left-1/2 top-0 opacity-0 [translate:-50%]">
            {words[previous]}
          </span>
        )}
      </span>
      <svg aria-hidden className="absolute size-0">
        <filter id={filterId} x="-20%" y="-30%" width="140%" height="160%" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -7" />
        </filter>
      </svg>
    </span>
  );
}
