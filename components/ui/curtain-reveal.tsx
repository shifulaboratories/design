"use client";
/**
 * CurtainReveal: one section lifts away like a curtain, bending as it goes, to show the next one waiting behind it.
 *
 * Use when: two sections should feel like an act change, such as a hero giving way to the product or a footer appearing.
 *
 * Usage:
 * ```tsx
 * <CurtainReveal
 *   cover={<h2>Everything you know about invoicing</h2>}
 * >
 *   <p>Now it takes one click.</p>
 * </CurtainReveal>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type CurtainRevealProps = {
  /** The section that lifts off. Should fit one screen. */
  cover: React.ReactNode;
  /** The section behind it. Should fit one screen. */
  children: React.ReactNode;
  /** Classes for the cover, like its background. */
  coverClassName?: string;
  /** How long the effect lasts, in screen heights. */
  screens?: number;
  className?: string;
};

export function CurtainReveal({ cover, children, coverClassName, screens = 2.2, className }: CurtainRevealProps) {
  const ref = React.useRef<HTMLElement>(null);
  const scrollTo = useScrollScene(ref);

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--screens": screens } as React.CSSProperties}
      className="h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto"
    >
      <div className="@container sticky top-0 h-[var(--scroll-view,100svh)] overflow-clip perspective-[1400px] motion-reduce:static motion-reduce:h-auto">
        <div
          onFocus={() => scrollTo(0)}
          style={{
            transform: "translateY(calc(var(--p) * -112%)) rotateX(calc(var(--p) * 24deg))",
            // The hem bows most halfway up and is straight at both ends.
            borderRadius: "0 0 50% 50% / 0 0 calc(var(--p) * (1 - var(--p)) * 80%) calc(var(--p) * (1 - var(--p)) * 80%)",
          }}
          className={cn(
            "absolute inset-0 z-10 flex origin-top flex-col items-center justify-center overflow-hidden bg-primary px-5 text-center text-primary-foreground shadow-2xl will-change-transform",
            "motion-reduce:relative motion-reduce:min-h-72 motion-reduce:transform-none! motion-reduce:rounded-none! motion-reduce:shadow-none",
            coverClassName,
          )}
        >
          {cover}
        </div>
        <div
          onFocus={() => scrollTo(1)}
          style={{ transform: "translateY(calc((1 - var(--p)) * 14%)) scale(calc(0.86 + var(--p) * 0.14))" }}
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-background px-5 will-change-transform motion-reduce:static motion-reduce:transform-none! motion-reduce:py-16",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </section>
  );
}
