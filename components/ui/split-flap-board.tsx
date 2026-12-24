"use client";
/**
 * SplitFlapBoard: an airport-style board whose letters flip over to each new value.
 *
 * Use when: showing a short live list with some theatre, like today's schedule, arrivals, orders or launches.
 * Use SplitFlap on its own for a single word or number.
 *
 * Usage:
 * ```tsx
 * <SplitFlapBoard
 *   caption="Today's sessions"
 *   columns={[{ key: "time", label: "Time", length: 5 }, { key: "client", label: "Client", length: 12 }]}
 *   rows={[{ time: "09:30", client: "Northwind" }]}
 * />
 * ```
 */
import * as React from "react";
import { useInView, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type SplitFlapColumn = {
  /** Which field of each row to show. */
  key: string;
  label: string;
  /** Number of flaps. Longer values are cut to fit. */
  length: number;
};

export type SplitFlapBoardProps = {
  columns: SplitFlapColumn[];
  /** One object per line. Change a value and only its letters flip. */
  rows: Record<string, string>[];
  /** Names the table for screen readers. */
  caption: string;
  /** Milliseconds per flip. */
  speed?: number;
  className?: string;
};

export type SplitFlapProps = {
  value: string;
  /** Number of flaps. Defaults to the length of the value. */
  length?: number;
  /** Milliseconds per flip. */
  speed?: number;
  /** Milliseconds to wait before the first flap moves. */
  delay?: number;
  className?: string;
};

/** The order the flaps turn in, like the drum in a real board. */
const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.,-/&'+$%";
/** Skip ahead when the next letter is far away, so no flap spins for long. */
const MAX_FLIPS = 9;

const KEYFRAMES = `@keyframes sd-flap-fall{to{transform:rotateX(-90deg);filter:brightness(.7)}}@keyframes sd-flap-land{from{transform:rotateX(90deg);filter:brightness(1.2)}}`;

const noop = () => () => {};
/** False on the server and during hydration, so the page arrives with the real text on the flaps. */
const useHydrated = () => React.useSyncExternalStore(noop, () => true, () => false);

/** The letters a flap turns through to get from one to the other. */
function flipPath(from: string, to: string) {
  if (from === to) return [];
  const a = DRUM.indexOf(from);
  const b = DRUM.indexOf(to);
  if (b === -1) return [to];
  const steps = (b - a + DRUM.length) % DRUM.length;
  const count = Math.min(steps, MAX_FLIPS);
  return Array.from({ length: count }, (_, i) => DRUM[(b - count + 1 + i + DRUM.length) % DRUM.length]);
}

function Half({ char, side, className, style }: { char: string; side: "top" | "bottom"; className?: string; style?: React.CSSProperties }) {
  return (
    <span
      className={cn(
        "absolute inset-x-0 h-1/2 overflow-hidden bg-foreground text-background [backface-visibility:hidden]",
        side === "top" ? "top-0 origin-bottom rounded-t-[0.12em]" : "bottom-0 origin-top rounded-b-[0.12em]",
        className,
      )}
      style={style}
    >
      <span className={cn("absolute inset-x-0 h-[200%] text-center leading-[1.5em]", side === "top" ? "top-0" : "bottom-0")}>{char}</span>
    </span>
  );
}

const Flap = React.memo(function Flap({ char, play, blank, speed, delay }: { char: string; play: boolean; blank: boolean; speed: number; delay: number }) {
  const [flip, setFlip] = React.useState<{ from: string; to: string; tick: number } | null>(null);
  const current = React.useRef(" ");

  React.useEffect(() => {
    if (!play) return;
    const path = flipPath(current.current, char);
    if (!path.length) return;
    let step = 0;
    let timer = setTimeout(function next() {
      const to = path[step];
      // The extra step at the end puts the settled letter on every layer.
      if (to === undefined) return setFlip({ from: char, to: char, tick: 0 });
      const from = current.current;
      current.current = to;
      step++;
      setFlip({ from, to, tick: step });
      timer = setTimeout(next, speed);
    }, delay);
    return () => clearTimeout(timer);
  }, [char, play, speed, delay]);

  const to = !play && !blank ? char : (flip?.to ?? " ");
  const from = !play && !blank ? char : (flip?.from ?? " ");
  const moving = from !== to;
  return (
    <span className="relative inline-block h-[1.5em] w-[0.95em] [perspective:5em]">
      <Half side="top" char={to} />
      <Half side="bottom" char={from} />
      {moving && (
        <React.Fragment key={flip?.tick}>
          <Half side="top" char={from} style={{ animation: `sd-flap-fall ${speed / 2}ms ease-in both` }} />
          <Half side="bottom" char={to} style={{ animation: `sd-flap-land ${speed / 2}ms ${speed / 2}ms ease-out both` }} />
        </React.Fragment>
      )}
      {/* The hinge. */}
      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-background opacity-35" />
    </span>
  );
});

/** One line of flaps, for a single word or number. */
export function SplitFlap({ value, length, speed = 70, delay = 0, className }: SplitFlapProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(root, { once: true, amount: 0.15 });
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const size = length ?? value.length;
  const chars = [...value.toUpperCase().padEnd(size).slice(0, size)];
  return (
    <span ref={root} className={cn("relative inline-flex font-mono font-medium", className)}>
      <style href="sd-split-flap" precedence="default">{KEYFRAMES}</style>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="inline-flex gap-[0.08em]">
        {chars.map((char, i) => (
          <Flap key={i} char={char} play={inView && !reduced} blank={hydrated && !reduced} speed={speed} delay={delay + i * 28} />
        ))}
      </span>
    </span>
  );
}

export function SplitFlapBoard({ columns, rows, caption, speed = 70, className }: SplitFlapBoardProps) {
  // Total width in em, so the type can shrink until the whole board fits its container.
  const ems = columns.reduce((sum, c) => sum + c.length * 1.03, 0) + (columns.length - 1) * 0.7;
  return (
    <div className={cn("@container w-full rounded-ui border border-border bg-surface p-(--space-card) shadow-ui", className)}>
      <table
        className="relative mx-auto border-separate border-spacing-0"
        style={{ fontSize: `min(1.5rem, calc(100cqw / ${(ems + 0.2).toFixed(2)}))` }}
      >
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={c.key} scope="col" className={cn("pb-2 text-left font-medium text-muted", i > 0 && "pl-[0.7em]")}>
                <span className="block text-xs">{c.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {columns.map((c, i) => (
                <td key={c.key} className={cn("py-[0.12em] leading-none", i > 0 && "pl-[0.7em]")}>
                  <SplitFlap value={row[c.key] ?? ""} length={c.length} speed={speed} delay={r * 110 + i * 60} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
