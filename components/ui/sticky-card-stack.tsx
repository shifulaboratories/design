"use client";
/**
 * StickyCardStack: full-width cards that pin near the top and pile up, each one tipping back as the next lands on it.
 *
 * Use when: three to six features, steps or case studies each deserve a large card of their own.
 *
 * Usage:
 * ```tsx
 * <StickyCardStack
 *   items={[
 *     { title: "Capture", description: "Every lead lands in one inbox.", media: <img src="/inbox.png" alt="" /> },
 *     { title: "Quote", description: "Send a price in minutes." },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type StickyCard = {
  title: string;
  description: string;
  /** Visual beside the text, or below it on a phone. */
  media?: React.ReactNode;
};

export type StickyCardStackProps = {
  items: StickyCard[];
  className?: string;
};

export function StickyCardStack({ items, className }: StickyCardStackProps) {
  const ref = React.useRef<HTMLOListElement>(null);

  useScrollScene(ref, {
    range: "cover",
    onProgress: () => {
      // How far each card has slid over the ones before it. A card's depth is the total on top of it.
      const cards = [...(ref.current?.children ?? [])] as HTMLElement[];
      let depth = 0;
      for (let i = cards.length - 1; i >= 0; i--) {
        cards[i].style.setProperty("--depth", depth.toFixed(3));
        if (i === 0) break;
        const own = cards[i].getBoundingClientRect();
        const before = cards[i - 1].getBoundingClientRect();
        depth += Math.min(1, Math.max(0, 1 - (own.top - before.top) / before.height));
      }
    },
  });

  return (
    <ol
      ref={ref}
      className={cn("mx-auto flex w-full max-w-5xl flex-col gap-[calc(var(--scroll-view,100svh)*0.2)] px-5 pb-[calc(var(--scroll-view,100svh)*0.2)] motion-reduce:gap-5 motion-reduce:pb-5", className)}
    >
      {items.map((item, i) => (
        <li
          key={item.title}
          style={{ "--depth": 0, "--i": i } as React.CSSProperties}
          className="sticky top-[calc(var(--scroll-view,100svh)*0.12+var(--i)*0.875rem)] @container perspective-[1000px] motion-reduce:static"
        >
          <div
            style={{ transform: "scale(calc(1 - var(--depth) * 0.045)) rotateX(calc(min(var(--depth), 1) * -5deg))" }}
            className="relative grid min-h-[calc(var(--scroll-view,100svh)*0.62)] origin-top overflow-hidden rounded-ui border border-border bg-surface shadow-ui will-change-transform motion-reduce:min-h-0 motion-reduce:transform-none! @2xl:grid-cols-2"
          >
            <div className="flex flex-col justify-between gap-8 p-(--space-panel)">
              <span aria-hidden className="text-sm text-muted tabular-nums">
                {i + 1} / {items.length}
              </span>
              <div className="flex flex-col gap-3">
                <h3 className="display text-(length:--type-heading) text-balance">{item.title}</h3>
                <p className="max-w-md leading-relaxed text-muted">{item.description}</p>
              </div>
            </div>
            {item.media && <div className="relative min-h-48 overflow-hidden bg-surface-2">{item.media}</div>}
            <span
              aria-hidden
              style={{ opacity: "calc(min(var(--depth), 3) * 0.22)" }}
              className="pointer-events-none absolute inset-0 bg-background motion-reduce:hidden"
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
