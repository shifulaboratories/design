"use client";

/**
 * DeviceMockup: a laptop whose lid opens as it scrolls up the page, with your screenshot or live
 * markup on the screen.
 *
 * Use when: a landing page introduces a product and the screenshot should make an entrance.
 *
 * Usage:
 * ```tsx
 * <DeviceMockup label="The dashboard on a laptop">
 *   <img src="/dashboard.png" alt="" className="size-full object-cover" />
 * </DeviceMockup>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, useFrame, useInView, useReducedMotion, useScrollProgress } from "@/lib/motion";

export type DeviceMockupProps = {
  /** What's on the screen. Shown as a picture, so it can't be clicked. */
  children: React.ReactNode;
  /** Describes the picture for screen readers. */
  label: string;
  /** Follow the scroll, or play once when it comes into view. */
  openOn?: "scroll" | "view";
  /** Where the lid starts to lift, from 0 (entering at the bottom) to 1 (gone at the top). */
  from?: number;
  /** Where the lid is fully open, on the same scale. */
  to?: number;
  className?: string;
};

export function DeviceMockup({ children, label, openOn = "scroll", from = 0.2, to = 0.5, className }: DeviceMockupProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const lid = React.useRef<HTMLDivElement>(null);
  const glow = React.useRef<HTMLDivElement>(null);
  const openness = React.useRef(0);
  const reduced = useReducedMotion();
  const seen = useInView(root, { once: true, amount: 0.5 });

  const draw = (open: number) => {
    if (!lid.current || !glow.current) return;
    // 0 lies flat on the keyboard, 1 leans back a little.
    lid.current.style.transform = `rotateX(${open * 98 - 90}deg)`;
    glow.current.style.opacity = String(clamp((open - 0.35) * 2));
  };

  useScrollProgress(root, (p) => {
    if (openOn === "scroll" && !reduced) draw(clamp((p - from) / (to - from)));
  });
  useFrame(
    root,
    (dt) => {
      openness.current = damp(openness.current, 1, 3, dt);
      draw(openness.current);
    },
    openOn === "view" && seen,
  );
  React.useEffect(() => {
    if (reduced) draw(1);
  }, [reduced]);

  return (
    <div ref={root} role="img" aria-label={label} className={cn("@container w-full max-w-2xl", className)}>
      <div inert className="perspective-[230cqw] perspective-origin-[50%_30%]">
        <div className="mx-auto w-[76cqw] pb-[12cqw] transform-3d rotate-x-[-13deg]">
          <div ref={lid} className="relative aspect-[16/10] w-full origin-bottom transform-3d" style={{ transform: "rotateX(-90deg)" }}>
            <div className="absolute inset-0 rounded-[2.4cqw] bg-[oklch(0.2_0_0)] p-[1.4cqw] shadow-[inset_0_0_0_0.25cqw_oklch(0.62_0_0)] backface-hidden">
              <div className="relative size-full overflow-hidden rounded-[1.2cqw] bg-black">
                <div ref={glow} className="size-full bg-background text-foreground" style={{ opacity: 0 }}>
                  {children}
                </div>
              </div>
            </div>
            {/* The outside of the lid, seen while it is closed. */}
            <div className="absolute inset-0 flex rotate-y-180 items-center justify-center rounded-[2.4cqw] bg-[linear-gradient(160deg,oklch(0.85_0_0),oklch(0.68_0_0))] backface-hidden">
              <span className="size-[7cqw] rounded-full bg-[oklch(0.55_0_0)]" />
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-[12cqw] h-[50cqw] origin-bottom translate-y-full transform-3d">
            <div className="absolute inset-0 origin-top rotate-x-90 rounded-b-[2.4cqw] bg-[linear-gradient(180deg,oklch(0.68_0_0),oklch(0.86_0_0))]">
              <div className="mx-auto mt-[3cqw] grid h-[23cqw] w-[66cqw] grid-cols-14 grid-rows-5 gap-[0.5cqw] rounded-[1cqw] bg-[oklch(0.6_0_0)] p-[0.6cqw]">
                {Array.from({ length: 57 }, (_, i) => (
                  <span key={i} className={cn("rounded-[0.5cqw] bg-[oklch(0.22_0_0)]", i === 56 && "col-span-14 mx-[15cqw]")} />
                ))}
              </div>
              <div className="mx-auto mt-[2cqw] h-[17cqw] w-[26cqw] rounded-[1cqw] bg-[oklch(0.78_0_0)] shadow-[inset_0_0_0_0.15cqw_oklch(0.65_0_0)]" />
            </div>
            {/* Front edge */}
            <div
              className="absolute inset-x-0 top-0 h-[1.8cqw] rounded-b-[1.4cqw] bg-[linear-gradient(180deg,oklch(0.75_0_0),oklch(0.5_0_0))]"
              style={{ transform: "translateZ(50cqw)" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
