"use client";
/**
 * SpotlightBorder: a card whose edge lights up where the cursor is, with a soft wash of light on its
 * face. Cards next to each other share the light, so the glow runs from one edge to the next.
 *
 * Use when: a grid of features, plans or links needs a premium hover that invites people to explore.
 *
 * Usage:
 * ```tsx
 * <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
 *   <SpotlightBorder>Fast setup</SpotlightBorder>
 *   <SpotlightBorder>Live sync</SpotlightBorder>
 *   <SpotlightBorder>Audit log</SpotlightBorder>
 * </div>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

/* Every card on the page shares one pointer listener, which also lets neighbours light up together. */
const cards = new Map<HTMLElement, number>();
let pointer: { x: number; y: number } | null = null;
let frame = 0;

function light() {
  frame = 0;
  // Read every box first, then write, so the browser lays out once.
  const boxes = [...cards].map(([el, reach]) => ({ el, reach, r: el.getBoundingClientRect() }));
  for (const { el, reach, r } of boxes) {
    const dx = pointer ? Math.max(r.left - pointer.x, 0, pointer.x - r.right) : Infinity;
    const dy = pointer ? Math.max(r.top - pointer.y, 0, pointer.y - r.bottom) : Infinity;
    if (pointer && Math.hypot(dx, dy) < reach) {
      el.style.setProperty("--light-x", `${(pointer.x - r.left).toFixed(0)}px`);
      el.style.setProperty("--light-y", `${(pointer.y - r.top).toFixed(0)}px`);
      el.dataset.lit = dx === 0 && dy === 0 ? "over" : "near";
    } else delete el.dataset.lit;
  }
}
const queue = () => {
  frame ||= requestAnimationFrame(light);
};
const onMove = (e: PointerEvent) => {
  pointer = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY };
  queue();
};
const onLeave = () => {
  pointer = null;
  queue();
};

function watch(el: HTMLElement, reach: number) {
  if (!cards.size) {
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", queue, { passive: true, capture: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }
  cards.set(el, reach);
  return () => {
    cards.delete(el);
    if (cards.size) return;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("scroll", queue, { capture: true });
    document.documentElement.removeEventListener("pointerleave", onLeave);
    cancelAnimationFrame(frame);
    frame = 0;
  };
}

export interface SpotlightBorderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Size of the pool of light, in pixels.
   * @default 260
   */
  radius?: number;
  /**
   * Any CSS colour for the light.
   * @default "var(--accent)"
   */
  color?: string;
  /** Where a dim light rests before the cursor arrives, as CSS lengths, e.g. ["80%", "0%"]. Leave out for none. */
  rest?: [x: string, y: string];
}

export function SpotlightBorder({ radius = 260, color = "var(--accent)", rest, className, style, children, ...props }: SpotlightBorderProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => (ref.current ? watch(ref.current, radius) : undefined), [radius]);

  return (
    <div
      ref={ref}
      className={cn("group/spot relative rounded-ui border border-border bg-surface p-5 text-foreground shadow-ui", className)}
      style={{ "--light": color, "--light-size": `${radius}px`, "--rest-x": rest?.[0], "--rest-y": rest?.[1], ...style } as React.CSSProperties}
      {...props}
    >
      {/* Light on the face of the card, only when the cursor is over it. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(var(--light-size)_circle_at_var(--light-x,50%)_var(--light-y,0%),color-mix(in_oklab,var(--light)_9%,transparent),transparent_75%)] opacity-0 transition-opacity duration-300 group-data-[lit=over]/spot:opacity-100 motion-reduce:transition-none"
      />
      {/* Light on the edge: a gradient the size of the card with everything but the border cut away. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -inset-px rounded-[inherit] p-[1.5px] transition-opacity duration-300 motion-reduce:transition-none",
          "bg-[radial-gradient(var(--light-size)_circle_at_var(--light-x,var(--rest-x,50%))_var(--light-y,var(--rest-y,0%)),var(--light)_15%,color-mix(in_oklab,var(--light)_40%,transparent)_45%,transparent_75%)]",
          "[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]",
          rest ? "opacity-60" : "opacity-0",
          "group-focus-within/spot:opacity-100 group-data-[lit]/spot:opacity-100",
        )}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
