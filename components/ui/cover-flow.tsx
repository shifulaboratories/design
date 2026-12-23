"use client";
/**
 * CoverFlow: a shelf of covers that swing past in 3D, with the chosen one facing you above its reflection.
 *
 * Use when: people browse albums, books, posters, apps or templates by their cover.
 *
 * Usage:
 * ```tsx
 * <CoverFlow
 *   label="Records"
 *   items={[
 *     { src: "/covers/tide.jpg", alt: "Moon over dark water", title: "Night Tide", caption: "Marlow" },
 *     { src: "/covers/dunes.jpg", alt: "Dunes at sunset", title: "Long Light", caption: "The Hours" },
 *   ]}
 *   defaultIndex={1}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, useReducedMotion } from "@/lib/motion";

export type CoverFlowItem = {
  src: string;
  alt: string;
  title: string;
  caption?: string;
};

export type CoverFlowProps = {
  /** Name of the shelf for screen readers. */
  label: string;
  items: CoverFlowItem[];
  defaultIndex?: number;
  /** Called when another cover reaches the middle. */
  onChange?: (index: number) => void;
  /** Mirror the covers on the shelf. */
  reflection?: boolean;
  className?: string;
};

export function CoverFlow({ label, items, defaultIndex = 0, onChange, reflection = true, className }: CoverFlowProps) {
  const stage = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(defaultIndex);
  const reduced = useReducedMotion();
  const last = items.length - 1;
  const motion = React.useRef({ at: defaultIndex, speed: 0, goal: defaultIndex });
  const wake = React.useRef(() => {});
  const changed = React.useRef(onChange);
  React.useEffect(() => {
    changed.current = onChange;
  });

  const go = React.useCallback(
    (next: number) => {
      const to = clamp(Math.round(next), 0, last);
      motion.current.goal = to;
      wake.current();
      setIndex((now) => {
        if (now !== to) queueMicrotask(() => changed.current?.(to));
        return to;
      });
    },
    [last],
  );

  React.useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const now = motion.current;
    const covers = [...el.querySelectorAll<HTMLElement>("[data-cover]")];
    let drag: { id: number; x: number; at: number; moved: number; speed: number } | null = null;

    const paint = () => {
      const size = covers[0]?.offsetWidth || 1;
      covers.forEach((cover, i) => {
        const d = i - now.at;
        const side = clamp(d, -1, 1);
        // Covers turn as they pass the middle, and lean into a fast swipe.
        const turn = -side * 62 + clamp(now.speed * 2.2, -16, 16) * (1 - Math.abs(side));
        const x = side * size * 0.62 + (d - side) * size * 0.27;
        const z = -Math.abs(side) * size * 0.55 - Math.max(0, Math.abs(d) - 1) * size * 0.05;
        cover.style.transform = `translate3d(${x.toFixed(2)}px, 0, ${z.toFixed(2)}px) rotateY(${turn.toFixed(2)}deg)`;
        cover.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
        cover.style.setProperty("--shade", clamp(Math.abs(d) * 0.22, 0, 0.6).toFixed(3));
        cover.style.visibility = Math.abs(d) > 6 ? "hidden" : "";
      });
    };
    const loop = createLoop((dt) => {
      if (drag) return false;
      if (reduced) Object.assign(now, { at: now.goal, speed: 0 });
      else {
        // A spring in small steps, so it stays steady at any frame rate.
        for (let i = 0; i < 4; i++) {
          now.speed += ((now.goal - now.at) * 130 - now.speed * 17) * (dt / 4);
          now.at += now.speed * (dt / 4);
        }
        if (Math.abs(now.goal - now.at) < 0.001 && Math.abs(now.speed) < 0.01) Object.assign(now, { at: now.goal, speed: 0 });
      }
      paint();
      return now.at !== now.goal || now.speed !== 0;
    });
    wake.current = loop.start;
    paint();
    if (now.at !== now.goal) loop.start();

    const down = (e: PointerEvent) => {
      if (e.button === 0) drag = { id: e.pointerId, x: e.clientX, at: e.timeStamp, moved: 0, speed: 0 };
    };
    const move = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      const size = (covers[0]?.offsetWidth || 1) * 0.5;
      const by = -(e.clientX - drag.x) / size;
      const dt = Math.max((e.timeStamp - drag.at) / 1000, 1 / 240);
      drag.moved += Math.abs(e.clientX - drag.x);
      if (drag.moved > 4 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      // Past either end it pulls back.
      const over = now.at + by < 0 || now.at + by > last;
      now.at += by * (over ? 0.25 : 1);
      drag.speed += (by / dt - drag.speed) * 0.4;
      now.speed = drag.speed;
      Object.assign(drag, { x: e.clientX, at: e.timeStamp });
      paint();
    };
    const up = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      const { moved, speed, at } = drag;
      drag = null;
      if (moved > 4) go(now.at + (e.timeStamp - at > 80 ? 0 : speed * 0.16));
      else {
        const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-cover]");
        if (hit) go(covers.indexOf(hit as HTMLElement));
      }
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    const sized = new ResizeObserver(paint);
    sized.observe(el);
    return () => {
      loop.stop();
      sized.disconnect();
      wake.current = () => {};
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [go, last, reduced, items.length]);

  const item = items[index];
  if (!item) return null;
  const button =
    "grid size-10 shrink-0 cursor-pointer place-items-center rounded-control border border-border bg-surface text-foreground transition-colors hover:bg-surface-2 disabled:cursor-default disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";
  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("@container w-full overflow-clip bg-background py-10 text-foreground", className)}
      onKeyDown={(e) => {
        const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }[e.key];
        if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        go(to);
      }}
    >
      <div
        ref={stage}
        className="relative mx-auto h-[calc(var(--cover)*1.3)] cursor-grab touch-pan-y perspective-[1100px] select-none [--cover:clamp(11rem,34cqw,22rem)] active:cursor-grabbing"
      >
        <ul className="absolute top-0 left-1/2 transform-3d">
          {items.map((cover, i) => (
            <li
              key={cover.src + i}
              data-cover=""
              aria-hidden={i !== index || undefined}
              className="absolute top-0 -left-[calc(var(--cover)/2)] size-(--cover) transform-3d will-change-transform"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover.src} alt={cover.alt} draggable={false} className="size-full rounded-[calc(var(--radius)*0.5)] object-cover shadow-ui" />
              {reflection && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cover.src}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute top-[calc(100%+4px)] left-0 size-full -scale-y-100 rounded-[calc(var(--radius)*0.5)] mask-t-from-0% mask-t-to-28% object-cover opacity-45"
                />
              )}
              <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[calc(var(--radius)*0.5)] bg-background opacity-(--shade)" />
            </li>
          ))}
        </ul>
      </div>
      <div className="relative z-10 mx-auto flex max-w-md items-center justify-between gap-4 px-5">
        <button type="button" aria-label="Previous cover" disabled={index === 0} onClick={() => go(index - 1)} className={button}>
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path d="M10 3.5 5.5 8l4.5 4.5" />
          </svg>
        </button>
        <div aria-live="polite" className="min-w-0 text-center">
          <p className="display truncate text-2xl">{item.title}</p>
          {item.caption && <p className="mt-1 truncate text-sm text-muted">{item.caption}</p>}
        </div>
        <button type="button" aria-label="Next cover" disabled={index === last} onClick={() => go(index + 1)} className={button}>
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>
        </button>
      </div>
    </section>
  );
}
