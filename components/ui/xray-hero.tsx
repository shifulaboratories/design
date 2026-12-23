"use client";
/**
 * XrayHero: a picture with a second one hidden underneath. The cursor opens a liquid window onto it.
 *
 * Use when: showing what is inside a product, before and after, or sketch and result, on the first screen.
 *
 * Usage:
 * ```tsx
 * <XrayHero
 *   front={<img src="/radio.jpg" alt="Orange radio" className="size-full object-cover" />}
 *   inside={<img src="/radio-xray.jpg" alt="Circuit board and two speakers inside the radio" className="size-full object-cover" />}
 * >
 *   <h1>Nothing to hide.</h1>
 * </XrayHero>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { damp, useFrame, useReducedMotion } from "@/lib/motion";

export type XrayHeroProps = {
  /** What people see first. It should fill its box. */
  front: React.ReactNode;
  /** The hidden layer, lined up with the front. It should fill its box. */
  inside: React.ReactNode;
  /** Text and buttons over the front. */
  children?: React.ReactNode;
  /** The same text styled for the hidden layer, so it changes as the window passes over it. Hidden from screen readers. */
  insideText?: React.ReactNode;
  /** Radius of the window as a share of the shorter side. */
  size?: number;
  /** Where the window waits when nobody is pointing, from 0 to 1. */
  rest?: { x: number; y: number };
  /** Words on the button that opens the whole picture. */
  showLabel?: string;
  hideLabel?: string;
  className?: string;
};

type Drop = { x: number; y: number; r: number };

/** One outline around a string of circles, each joined to the next, so a fast move leaves a tail. */
function outline(drops: Drop[], grow: number) {
  const n = (v: number) => v.toFixed(1);
  let path = "";
  drops.forEach((d, i) => {
    const r = d.r + grow;
    if (r <= 0.5) return;
    path += `M${n(d.x - r)} ${n(d.y)}A${n(r)} ${n(r)} 0 1 1 ${n(d.x + r)} ${n(d.y)}A${n(r)} ${n(r)} 0 1 1 ${n(d.x - r)} ${n(d.y)}Z`;
    const to = drops[i + 1];
    if (!to || to.r + grow <= 0.5) return;
    const gap = Math.hypot(to.x - d.x, to.y - d.y);
    if (gap <= Math.abs(d.r - to.r) + 0.5) return;
    // The two outer tangents. Always clockwise, like the circles, so overlaps add up instead of cutting out.
    const base = Math.atan2(to.y - d.y, to.x - d.x);
    const lean = Math.acos((d.r - to.r) / gap);
    const point = (at: Drop, a: number) => `${n(at.x + Math.cos(a) * (at.r + grow))} ${n(at.y + Math.sin(a) * (at.r + grow))}`;
    path += `M${point(d, base - lean)}L${point(to, base - lean)}L${point(to, base + lean)}L${point(d, base + lean)}Z`;
  });
  return `path("${path || "M0 0Z"}")`;
}

const TAIL = 9;

export function XrayHero({
  front,
  inside,
  children,
  insideText,
  size = 0.24,
  rest = { x: 0.68, y: 0.55 },
  showLabel = "Show what's inside",
  hideLabel = "Close it up",
  className,
}: XrayHeroProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const hidden = React.useRef<HTMLDivElement>(null);
  const rim = React.useRef<HTMLDivElement>(null);
  const drops = React.useRef<Drop[]>([]);
  const pointer = React.useRef<{ x: number; y: number } | null>(null);
  const still = React.useRef("");
  const touched = React.useRef(false);
  const [open, setOpen] = React.useState(false);
  const reduced = useReducedMotion();

  const step = React.useCallback(
    (dt: number, elapsed: number) => {
      const { clientWidth: w, clientHeight: h } = root.current!;
      const radius = Math.min(w, h) * size;
      // Before anyone points, it takes one slow look around and settles.
      const look = touched.current || !dt ? 0 : Math.max(0, 1 - elapsed / 4.5);
      const goal = pointer.current ?? {
        x: w * rest.x + Math.sin(elapsed * 1.7) * w * 0.2 * look,
        y: h * rest.y + Math.sin(elapsed * 2.6) * h * 0.2 * look,
      };
      const list = drops.current;
      if (!list.length) for (let i = 0; i < TAIL; i++) list.push({ ...goal, r: dt ? 0 : radius * (1 - i / TAIL) });
      const reach = open ? Math.hypot(w, h) * 1.05 : radius;
      list.forEach((d, i) => {
        const lead = i ? list[i - 1] : goal;
        const speed = dt ? (i ? 26 : 13) : Infinity;
        d.x = damp(d.x, lead.x, speed, dt || 1);
        d.y = damp(d.y, lead.y, speed, dt || 1);
        d.r = damp(d.r, reach * (1 - (i / TAIL) * 0.85), dt ? (open ? 3.4 : 6) : Infinity, dt || 1);
      });
      const shape = outline(list, 0);
      if (shape === still.current) return;
      still.current = shape;
      hidden.current!.style.clipPath = shape;
      rim.current!.style.clipPath = outline(list, 3);
    },
    [open, size, rest.x, rest.y],
  );
  useFrame(root, step);

  // With reduced motion the window opens in one place, and the button shows everything at once.
  React.useEffect(() => {
    if (!reduced) return;
    const place = () => {
      drops.current = [];
      step(0, 0);
    };
    const resize = new ResizeObserver(place);
    resize.observe(root.current!);
    return () => {
      resize.disconnect();
      drops.current = [];
    };
  }, [reduced, step]);

  const point = (event: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    pointer.current = { x: event.clientX - box.left, y: event.clientY - box.top };
    touched.current = true;
  };
  const text = "absolute inset-0 flex flex-col p-6 @2xl:p-12";

  return (
    <div
      ref={root}
      onPointerDown={point}
      onPointerMove={point}
      onPointerLeave={() => (pointer.current = null)}
      onPointerCancel={() => (pointer.current = null)}
      className={cn("@container relative isolate h-[min(100svh,44rem)] w-full touch-pan-y overflow-hidden bg-surface", className)}
    >
      <div className="absolute inset-0">{front}</div>
      <div className={text}>{children}</div>
      <div ref={rim} aria-hidden className="pointer-events-none absolute inset-0 bg-accent will-change-[clip-path] [clip-path:circle(0)]" />
      <div ref={hidden} className="pointer-events-none absolute inset-0 will-change-[clip-path] [clip-path:circle(0)]">
        <div className="absolute inset-0">{inside}</div>
        {insideText && (
          <div aria-hidden inert className={text}>
            {insideText}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-pressed={open}
        onClick={() => setOpen(!open)}
        className="absolute bottom-5 left-6 z-10 cursor-pointer rounded-control border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent @2xl:bottom-10 @2xl:left-12"
      >
        {open ? hideLabel : showLabel}
      </button>
    </div>
  );
}
