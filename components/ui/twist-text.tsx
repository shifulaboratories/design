"use client";
/**
 * TwistText: a headline printed on the sides of a tower that is cut into slabs. The slabs twist round
 * one after another, like a puzzle cube, until the next line of text falls into place.
 *
 * Use when: a headline should rotate through a few big words, such as services, audiences or promises.
 *
 * Usage:
 * ```tsx
 * <TwistText words={["Design", "Build", "Launch"]} />
 * ```
 */
import * as React from "react";
import { Pause, Play } from "lucide-react";
import { useFrame, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type TwistTextProps = {
  /** Words or very short lines, one on each side of the tower. */
  words: string[];
  /** Seconds each word holds. 0 waits for a press. */
  hold?: number;
  /** How many slabs the tower is cut into, 3 to 14. */
  slabs?: number;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: "h1" | "h2" | "h3" | "h4" | "p";
  className?: string;
};

const FACES = [
  "bg-primary text-primary-foreground",
  "bg-accent text-accent-foreground",
  "bg-surface text-foreground",
  "bg-surface-2 text-foreground",
];

export function TwistText({ words, hold = 1.6, slabs = 8, as: Heading = "h2", className }: TwistTextProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const rows = React.useRef<(HTMLDivElement | null)[]>([]);
  const reduced = useReducedMotion();
  const [paused, setPaused] = React.useState(false);
  // Quarter turns so far. Side n of the tower shows the word for the latest turn that faces it.
  const [turn, setTurn] = React.useState(0);
  const goal = React.useRef(0);
  const rest = React.useRef(0);
  const state = React.useRef<{ at: number; speed: number }[]>([]);
  const pointer = React.useRef<{ x: number; y: number } | null>(null);
  const count = Math.max(3, Math.min(14, Math.round(slabs)));
  const longest = Math.max(...words.map((w) => [...w].length));

  const go = () => {
    goal.current += 1;
    rest.current = 0;
    setTurn(goal.current);
  };

  useFrame(root, (dt) => {
    if (!paused && hold > 0 && words.length > 1 && (rest.current += dt) > hold + 1.2) go();
    for (let i = 0; i < count; i++) {
      const s = (state.current[i] ??= { at: 0, speed: 0 });
      // The twist climbs from the bottom slab: each one chases the slab below it.
      const below = i === count - 1 ? goal.current : (state.current[i + 1]?.at ?? goal.current);
      let aim = below + (goal.current - below) * 0.4;
      const p = pointer.current;
      // The cursor pushes the slabs it is next to, and the rest lean after them.
      if (p) aim += p.x * 0.13 * Math.exp(-(((i + 0.5) / count - p.y) ** 2) * 22);
      const steps = Math.max(1, Math.ceil(dt * 120));
      for (let k = 0; k < steps; k++) {
        s.speed += ((aim - s.at) * 120 - s.speed * 15) * (dt / steps);
        s.at += s.speed * (dt / steps);
      }
      rows.current[i]?.style.setProperty("transform", `rotateY(${(-s.at * 90).toFixed(2)}deg)`);
    }
  });

  // Without motion the tower stands square on whichever word was asked for.
  React.useEffect(() => {
    if (!reduced) return;
    rows.current.forEach((row, i) => {
      state.current[i] = { at: goal.current, speed: 0 };
      row?.style.setProperty("transform", `rotateY(${-goal.current * 90}deg)`);
    });
  }, [reduced, turn, count]);

  const wordOn = (side: number) => {
    // The side facing us, the one it came from, and the two that come next.
    const offset = (((side - turn) % 4) + 4) % 4;
    const index = turn + (offset === 3 ? -1 : offset);
    return ((index % words.length) + words.length) % words.length;
  };

  return (
    <div className={cn("group/twist @container w-full", className)}>
      <Heading className="sr-only">{words.join(", ")}</Heading>
      <div
        ref={root}
        aria-hidden
        onClick={go}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          pointer.current = { x: ((e.clientX - box.left) / box.width - 0.5) * 2, y: (e.clientY - box.top) / box.height };
        }}
        onPointerLeave={() => (pointer.current = null)}
        style={
          {
            "--em": `min(${(100 / (longest * 0.62 + 1.7)).toFixed(2)}cqw, 9rem)`,
            "--w": `calc(var(--em) * ${(longest * 0.58 + 0.5).toFixed(2)})`,
            "--h": "calc(var(--em) * 1.36)",
            perspective: "calc(var(--w) * 2.6)",
            perspectiveOrigin: "50% -30%",
          } as React.CSSProperties
        }
        className="grid cursor-pointer place-items-center overflow-clip py-[calc(var(--em)*0.55)] select-none"
      >
        <div className="relative h-(--h) w-(--w) [transform-style:preserve-3d]" style={{ transform: "translateZ(calc(var(--w) * -0.5))" }}>
          {/* Shadow on the ground. */}
          <div
            className="absolute inset-x-0 top-full h-(--w) origin-top rounded-full bg-black/25 blur-xl"
            style={{ transform: "translateY(calc(var(--em) * 0.1)) rotateX(-90deg) translateY(-50%) scale(1.05)" }}
          />
          {Array.from({ length: count }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                rows.current[i] = el;
              }}
              className="absolute inset-x-0 will-change-transform [transform-style:preserve-3d]"
              style={{ top: `${(i / count) * 100}%`, height: `calc(${100 / count}% + 0.6px)` }}
            >
              {FACES.map((tone, side) => (
                <div
                  key={side}
                  className={cn("absolute inset-0 overflow-hidden [backface-visibility:hidden]", tone)}
                  style={{ transform: `rotateY(${side * 90}deg) translateZ(calc(var(--w) / 2))` }}
                >
                  <div
                    className="display absolute inset-x-0 flex h-(--h) items-center justify-center leading-none whitespace-nowrap"
                    style={{ top: `calc(var(--h) * ${-i / count})`, fontSize: "var(--em)" }}
                  >
                    {words[wordOn(side)]}
                  </div>
                </div>
              ))}
              {/* The cut face, seen while a slab is out of line. */}
              <div
                className="absolute inset-x-0 top-0 h-(--w) origin-top bg-background"
                style={{ transform: "translateZ(calc(var(--w) / -2)) rotateX(90deg) scale(0.996)", backgroundImage: "linear-gradient(var(--muted), var(--muted))" }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex h-8 justify-center gap-2 opacity-0 transition-opacity duration-150 group-focus-within/twist:opacity-100 group-hover/twist:opacity-100 motion-reduce:opacity-100 pointer-coarse:opacity-100">
        {words.length > 1 && (
          <button
            type="button"
            onClick={go}
            className="h-8 cursor-pointer rounded-control border border-border bg-surface px-3 text-sm text-foreground hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Next
          </button>
        )}
        {hold > 0 && !reduced && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play motion" : "Pause motion"}
            className="grid size-8 cursor-pointer place-items-center rounded-control border border-border bg-surface text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}
