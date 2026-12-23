"use client";

/**
 * HolographicCard: a collectible card with a foil finish. The rainbow, the sparkle and the light
 * all shift as the card tilts toward the cursor.
 *
 * Use when: something should feel rare, like a membership, an event pass, a badge or a reward.
 *
 * Usage:
 * ```tsx
 * <HolographicCard className="aspect-[5/7] max-w-xs p-6">
 *   <h3>Founding member</h3>
 *   <p>No. 0042</p>
 * </HolographicCard>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { usePointer } from "@/lib/motion";

export type HolographicCardProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Strength of the foil, from 0 to 1. */
  foil?: number;
  /** Furthest the card leans, in degrees. */
  maxTilt?: number;
  /** Base colour under the foil. Dark colours show it best, and the text is white. */
  base?: string;
};

const layer = "pointer-events-none absolute inset-0 rounded-[inherit]";

export function HolographicCard({
  foil = 0.7,
  maxTilt = 16,
  base = "linear-gradient(150deg, oklch(0.33 0.07 285), oklch(0.17 0.04 265))",
  className,
  style,
  children,
  ...props
}: HolographicCardProps) {
  const frame = React.useRef<HTMLDivElement>(null);
  const card = React.useRef<HTMLDivElement>(null);

  usePointer(frame, ({ x, y, active }) => {
    const el = card.current;
    if (!el) return;
    el.style.transform = active ? `rotateX(${(0.5 - y) * 2 * maxTilt}deg) rotateY(${(x - 0.5) * 2 * maxTilt}deg)` : "";
    el.style.setProperty("--holo-x", `${x * 100}%`);
    el.style.setProperty("--holo-y", `${y * 100}%`);
    el.style.setProperty("--holo-on", String(active));
  });

  return (
    <div ref={frame} className="w-full perspective-[900px]">
      <div
        ref={card}
        className={cn("relative isolate mx-auto w-full overflow-hidden rounded-ui text-white shadow-ui", className)}
        style={{ ...style, background: base }}
        {...props}
      >
        <div
          aria-hidden
          className={cn(layer, "-z-10 mix-blend-color-dodge")}
          style={{
            opacity: `calc(${foil} * (0.75 + var(--holo-on, 0) * 0.25))`,
            backgroundImage:
              "repeating-linear-gradient(115deg, oklch(0.6 0.2 20) 0%, oklch(0.65 0.17 90) 8%, oklch(0.6 0.17 150) 16%, oklch(0.6 0.14 220) 24%, oklch(0.55 0.2 300) 32%, oklch(0.6 0.2 20) 40%)",
            backgroundSize: "250% 250%",
            backgroundPosition: "var(--holo-x, 35%) var(--holo-y, 30%)",
            maskImage: "radial-gradient(circle at var(--holo-x, 75%) var(--holo-y, 15%), black 15%, rgb(0 0 0 / 0.3) 80%)",
          }}
        />
        <div
          aria-hidden
          className={cn(layer, "-z-10 mix-blend-overlay")}
          style={{
            opacity: foil,
            backgroundImage:
              "radial-gradient(circle, rgb(255 255 255 / 1) 0.8px, transparent 1.4px), radial-gradient(circle, rgb(255 255 255 / 0.6) 0.5px, transparent 1px)",
            backgroundSize: "11px 13px, 7px 9px",
            maskImage:
              "repeating-linear-gradient(75deg, transparent 0 6%, black 12%, transparent 18% 22%)",
            maskSize: "220% 220%",
            maskPosition: "var(--holo-y, 40%) var(--holo-x, 40%)",
          }}
        />
        {children}
        <div
          aria-hidden
          className={cn(layer, "mix-blend-soft-light")}
          style={{
            opacity: "var(--holo-on, 0)",
            backgroundImage: "radial-gradient(circle at var(--holo-x, 50%) var(--holo-y, 50%), rgb(255 255 255 / 0.8), transparent 55%)",
          }}
        />
        <div aria-hidden className={cn(layer, "border border-white/20")} />
      </div>
    </div>
  );
}
