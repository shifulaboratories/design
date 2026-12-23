"use client";
/**
 * CylinderCarousel: cards fixed around a drum that turns as you scroll, bringing each one to the front.
 *
 * Use when: showing five to ten similar items, like templates, products or customer stories, as one striking object.
 *
 * Usage:
 * ```tsx
 * <CylinderCarousel
 *   label="Templates"
 *   items={[
 *     { id: "crm", content: <TemplateCard title="CRM" /> },
 *     { id: "portal", content: <TemplateCard title="Client portal" /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type CylinderCarouselProps = {
  /** Read out as the name of the list. */
  label: string;
  /** Five or more cards look best. Each fills a portrait panel. */
  items: { id: string; content: React.ReactNode }[];
  className?: string;
};

export function CylinderCarousel({ label, items, className }: CylinderCarouselProps) {
  const ref = React.useRef<HTMLElement>(null);
  const scrollTo = useScrollScene(ref);
  const last = Math.max(1, items.length - 1);
  // Fewer than five cards would sit almost edge-on, so leave gaps instead.
  const sides = Math.max(5, items.length);
  const step = 360 / sides;
  const radius = (0.54 / Math.tan(Math.PI / sides)).toFixed(4);

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--n": last } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*(1+var(--n)*0.5))] motion-reduce:h-auto", className)}
    >
      <div className="@container sticky top-0 flex h-[var(--scroll-view,100svh)] items-center justify-center overflow-clip perspective-[1300px] motion-reduce:static motion-reduce:h-auto motion-reduce:py-12">
        <ul
          aria-label={label}
          style={
            {
              "--r": `calc(var(--w) * ${radius})`,
              "--turn": `calc(var(--p) * ${-last * step}deg)`,
              transform: "translateZ(calc(var(--r) * -1)) rotateX(-9deg) rotateY(var(--turn))",
            } as React.CSSProperties
          }
          className="relative aspect-3/4 w-(--w) [--w:min(17rem,58cqw,calc(var(--scroll-view,100svh)*0.46))] transform-3d will-change-transform motion-reduce:grid motion-reduce:aspect-auto motion-reduce:w-full motion-reduce:max-w-5xl motion-reduce:transform-none! motion-reduce:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] motion-reduce:gap-4 motion-reduce:px-5"
        >
          {items.map((item, i) => (
            <li
              key={item.id}
              onFocus={() => scrollTo(i / last)}
              style={{ transform: `rotateY(${(i * step).toFixed(3)}deg) translateZ(var(--r))` }}
              className="absolute inset-0 transform-3d motion-reduce:relative motion-reduce:aspect-3/4 motion-reduce:transform-none!"
            >
              <div className="absolute inset-0 overflow-hidden rounded-ui border border-border bg-surface shadow-ui backface-hidden">
                {item.content}
                {/* Shade grows as the card turns away from the front. */}
                <span
                  aria-hidden
                  style={{ opacity: `calc((1 - cos(var(--turn) + ${(i * step).toFixed(3)}deg)) * 0.7)` }}
                  className="pointer-events-none absolute inset-0 bg-background motion-reduce:hidden"
                />
              </div>
              <div aria-hidden className="absolute inset-0 rotate-y-180 rounded-ui border border-border bg-surface-2 backface-hidden motion-reduce:hidden" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
