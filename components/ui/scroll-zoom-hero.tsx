"use client";
/**
 * ScrollZoomHero: a headline over a tilted screenshot that swings flat and grows to fill the screen as you scroll.
 *
 * Use when: a product page opens with one strong screenshot or video and the page can spare a long scroll.
 *
 * Usage:
 * ```tsx
 * <ScrollZoomHero
 *   title="See the whole job at once."
 *   description="Quotes, crews and invoices on one board."
 *   actions={<a href="/demo">Book a demo</a>}
 *   media={<img src="/app.png" alt="Job board" className="size-full object-cover" />}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { phase, useScrollScene } from "@/lib/motion";

export type ScrollZoomHeroProps = {
  title: string;
  description?: string;
  /** Buttons or links under the description. */
  actions?: React.ReactNode;
  /** The screenshot, video or live UI. It should fill its box. */
  media: React.ReactNode;
  /** How long the effect lasts, in screen heights. */
  screens?: number;
  className?: string;
};

export function ScrollZoomHero({ title, description, actions, media, screens = 2.6, className }: ScrollZoomHeroProps) {
  const ref = React.useRef<HTMLElement>(null);
  const scrollTo = useScrollScene(ref);

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--screens": screens, "--z": phase(0, 0.8) } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto", className)}
    >
      <div className="@container-size sticky top-0 h-[var(--scroll-view,100svh)] overflow-clip perspective-[1200px] motion-reduce:static motion-reduce:h-auto motion-reduce:[container-type:normal]">
        <div
          onFocus={() => scrollTo(0)}
          style={{ transform: "translateY(calc(var(--z) * -70cqh)) scale(calc(1 - var(--z) * 0.15))" }}
          className="absolute inset-x-0 top-0 flex h-[46%] flex-col items-center justify-center gap-4 px-5 text-center motion-reduce:static motion-reduce:h-auto motion-reduce:transform-none! motion-reduce:py-12"
        >
          <h2 className="display max-w-3xl text-(length:--type-hero) text-balance">{title}</h2>
          {description && <p className="max-w-xl leading-relaxed text-pretty text-muted">{description}</p>}
          {actions && <div className="flex flex-wrap justify-center gap-3">{actions}</div>}
        </div>
        <div
          style={{
            transform:
              "translateY(calc((1 - var(--z)) * 32cqh)) rotateX(calc((1 - var(--z)) * 42deg)) scale(calc(0.72 + var(--z) * 0.28))",
            borderRadius: "calc((1 - var(--z)) * 1.5rem)",
          }}
          className="absolute inset-0 origin-center overflow-hidden bg-surface shadow-2xl ring-1 ring-border will-change-transform motion-reduce:static motion-reduce:mx-auto motion-reduce:aspect-video motion-reduce:w-[calc(100%-2.5rem)] motion-reduce:max-w-5xl motion-reduce:transform-none! motion-reduce:rounded-ui!"
        >
          {media}
        </div>
      </div>
    </section>
  );
}
