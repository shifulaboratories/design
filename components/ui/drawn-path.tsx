"use client";
/**
 * DrawnPath: a winding line that draws itself from step to step as you scroll, lifting each step when it arrives.
 *
 * Use when: explaining a process, onboarding or a customer journey of three to seven steps.
 *
 * Usage:
 * ```tsx
 * <DrawnPath
 *   steps={[
 *     { title: "Call", description: "Thirty minutes on what slows you down." },
 *     { title: "Plan", description: "A fixed price and a date." },
 *     { title: "Launch", description: "Live in weeks, with training." },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type PathStep = {
  title: string;
  description: string;
  /** Icon in the marker. Defaults to the step number. */
  icon?: React.ReactNode;
};

export type DrawnPathProps = {
  steps: PathStep[];
  className?: string;
};

type Shape = { width: number; height: number; d: string };

export function DrawnPath({ steps, className }: DrawnPathProps) {
  const ref = React.useRef<HTMLOListElement>(null);
  const line = React.useRef<SVGPathElement>(null);
  const head = React.useRef<SVGGElement>(null);
  const progress = React.useRef(0);
  const [shape, setShape] = React.useState<Shape | null>(null);
  const [reached, setReached] = React.useState(0);

  const draw = React.useCallback((p: number) => {
    progress.current = p;
    const path = line.current;
    const list = ref.current;
    if (!path || !list) return;
    const length = path.getTotalLength();
    const tip = path.getPointAtLength(length * p);
    path.style.strokeDasharray = `${length}`;
    path.style.strokeDashoffset = `${length * (1 - p)}`;
    head.current?.setAttribute("transform", `translate(${tip.x} ${tip.y})`);
    const top = list.getBoundingClientRect().top;
    const markers = [...list.querySelectorAll("[data-marker]")];
    setReached(
      markers.filter((m) => {
        const box = m.getBoundingClientRect();
        return box.top + box.height / 2 - top <= tip.y + 4;
      }).length,
    );
  }, []);

  // The line's tip stays about two thirds of the way down the screen.
  useScrollScene(ref, { range: { from: 0.66, to: 0.66 }, onProgress: draw });

  // Draw through the real marker positions, so the line fits any text length and screen width.
  React.useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      const box = list.getBoundingClientRect();
      const points = [...list.querySelectorAll("[data-marker]")].map((m) => {
        const r = m.getBoundingClientRect();
        return { x: Math.round(r.left - box.left + r.width / 2), y: Math.round(r.top - box.top + r.height / 2) };
      });
      const d = points
        .map((pt, i) => {
          if (i === 0) return `M ${pt.x} ${pt.y}`;
          const from = points[i - 1];
          const bend = (pt.y - from.y) * 0.55;
          return `C ${from.x} ${from.y + bend}, ${pt.x} ${pt.y - bend}, ${pt.x} ${pt.y}`;
        })
        .join(" ");
      setShape({ width: Math.round(box.width), height: Math.round(box.height), d });
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [steps.length]);

  React.useLayoutEffect(() => draw(progress.current), [shape, draw]);

  return (
    <ol ref={ref} className={cn("@container relative isolate mx-auto flex w-full max-w-4xl flex-col gap-20 px-5 py-10", className)}>
      {shape && (
        <svg aria-hidden width={shape.width} height={shape.height} fill="none" className="pointer-events-none absolute top-0 left-0 -z-10">
          <path d={shape.d} strokeWidth={2} strokeDasharray="2 8" strokeLinecap="round" className="stroke-muted/60" />
          <path ref={line} d={shape.d} strokeWidth={4} strokeLinecap="round" className="stroke-accent" />
          <g ref={head} className="motion-reduce:hidden">
            <circle r={14} className="fill-accent/25" />
            <circle r={6} className="fill-accent" />
          </g>
        </svg>
      )}
      {steps.map((step, i) => {
        const on = i < reached;
        return (
          <li
            key={step.title}
            className={cn("flex items-center gap-5 perspective-[900px] @2xl:w-[68%]", i % 2 === 1 && "@2xl:flex-row-reverse @2xl:self-end")}
          >
            <span
              data-marker
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums transition-colors duration-300 [&_svg]:size-5",
                on ? "border-accent bg-accent text-accent-foreground" : "border-border bg-surface text-foreground",
              )}
            >
              {step.icon ?? i + 1}
            </span>
            <div
              className={cn(
                "flex-1 rounded-ui border border-border bg-surface p-5 transition-[transform,box-shadow] duration-500 ease-out motion-reduce:transform-none motion-reduce:transition-none",
                on
                  ? "shadow-ui"
                  : i % 2 === 1
                    ? "[transform:translateZ(-60px)_rotateY(-16deg)]"
                    : "[transform:translateZ(-60px)_rotateY(16deg)]",
              )}
            >
              <h3 className="text-lg font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{step.description}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
