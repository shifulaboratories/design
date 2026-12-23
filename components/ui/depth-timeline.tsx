"use client";
/**
 * DepthTimeline: milestones float toward you out of the distance as you scroll, each one stopping in focus before it passes.
 *
 * Use when: telling a company story, roadmap or project history where each date deserves a moment.
 *
 * Usage:
 * ```tsx
 * <DepthTimeline
 *   items={[
 *     { date: "2021", title: "Two people, one van", description: "First job: a leaking roof in Leeds." },
 *     { date: "2024", title: "Forty crews", description: "Every job runs on our own software." },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type Milestone = {
  /** Year, month or version. */
  date: string;
  title: string;
  description?: string;
};

export type DepthTimelineProps = {
  /** Oldest first. */
  items: Milestone[];
  className?: string;
};

export function DepthTimeline({ items, className }: DepthTimelineProps) {
  const ref = React.useRef<HTMLElement>(null);
  useScrollScene(ref);
  const last = Math.max(1, items.length - 1);

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--n": last } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*(1+var(--n)*0.7))] motion-reduce:h-auto", className)}
    >
      <div className="@container sticky top-0 h-[var(--scroll-view,100svh)] overflow-clip perspective-[800px] perspective-origin-[50%_38%] motion-reduce:static motion-reduce:h-auto motion-reduce:py-12">
        {/* The floor: a grid that rolls toward the viewer at the milestones' speed. */}
        <div
          aria-hidden
          style={{
            "--line": "color-mix(in oklab, var(--muted) 45%, transparent)",
            transform: "translateX(-50%) rotateX(90deg)",
            backgroundImage:
              "linear-gradient(to right, var(--line) 2px, transparent 2px), linear-gradient(to bottom, var(--line) 2px, transparent 2px)",
            backgroundSize: "160px 160px",
            backgroundPosition: `50% calc(var(--p) * ${last * 640}px)`,
            maskImage: "linear-gradient(to top, black, transparent 90%)",
          } as React.CSSProperties}
          className="pointer-events-none absolute bottom-0 left-1/2 h-[2400px] w-[3200px] origin-bottom motion-reduce:hidden"
        />
        <ol className="absolute inset-0 transform-3d motion-reduce:static motion-reduce:mx-auto motion-reduce:flex motion-reduce:max-w-2xl motion-reduce:flex-col motion-reduce:gap-4 motion-reduce:px-5">
          {items.map((item, i) => (
            <li
              key={`${item.date} ${item.title}`}
              style={
                {
                  // Milestones past this one: 0 in focus, negative ahead, positive gone by.
                  "--d": `(var(--p) * ${last} - ${i})`,
                  "--side": i % 2 ? 1 : -1,
                  transform:
                    "translate(-50%, -50%) translate3d(calc(var(--side) * var(--sway)), 0, calc(var(--d) * 640px)) rotateY(calc(var(--side) * -10deg))",
                  opacity: "clamp(0, 1.6 - var(--d) * 3.2, 1)",
                  zIndex: items.length - i,
                } as React.CSSProperties
              }
              className="absolute top-[46%] left-1/2 w-[min(24rem,78cqw)] overflow-hidden rounded-ui border border-border bg-surface p-6 shadow-ui [--sway:4cqw] will-change-transform @2xl:[--sway:17cqw] motion-reduce:static motion-reduce:w-auto motion-reduce:transform-none! motion-reduce:opacity-100!"
            >
              <p className="display text-4xl tabular-nums @2xl:text-5xl">{item.date}</p>
              <h3 className="mt-4 text-lg font-semibold tracking-tight">{item.title}</h3>
              {item.description && <p className="mt-1 text-sm leading-relaxed text-muted">{item.description}</p>}
              {/* Haze that clears as the card comes closer. */}
              <span
                aria-hidden
                style={{ opacity: "clamp(0, var(--d) * -0.34, 0.92)" }}
                className="absolute inset-0 bg-background motion-reduce:hidden"
              />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
