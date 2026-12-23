"use client";
/**
 * ScrollTextReveal: a large statement whose words stand up and light one by one as you scroll.
 *
 * Use when: one or two sentences carry the pitch and you want people to slow down and read them.
 *
 * Usage:
 * ```tsx
 * <ScrollTextReveal text="We build the tools your team wishes it had, then we stay to keep them running." />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type ScrollTextRevealProps = {
  text: string;
  /** Element to render the text as. */
  as?: "p" | "h2" | "h3";
  /** How long the effect lasts, in screen heights. */
  screens?: number;
  /** Words lighting at the same time. Higher is softer. */
  spread?: number;
  className?: string;
};

export function ScrollTextReveal({ text, as: Tag = "p", screens = 2.4, spread = 4, className }: ScrollTextRevealProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  useScrollScene(ref);
  const words = text.split(/\s+/).filter(Boolean);

  return (
    <div
      ref={ref}
      style={{ "--p": 0, "--screens": screens, "--at": `var(--p) * ${words.length + spread}` } as React.CSSProperties}
      className="h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto"
    >
      <div className="sticky top-0 flex h-[var(--scroll-view,100svh)] items-center justify-center overflow-clip px-5 motion-reduce:static motion-reduce:h-auto motion-reduce:py-16">
        <Tag className={cn("display max-w-4xl text-3xl leading-[1.2] text-balance md:text-5xl md:leading-[1.2]", className)}>
          {words.map((word, i) => (
            <React.Fragment key={i}>
              {i > 0 && " "}
              <span
                style={
                  {
                    "--on": `clamp(0, (var(--at) - ${i}) / ${spread}, 1)`,
                    // Unlit words use the muted colour, so the text can be read before it lights.
                    color: "color-mix(in oklab, var(--foreground) calc(var(--on) * 100%), var(--muted))",
                    transform:
                      "perspective(12em) translateY(calc((1 - var(--on)) * 0.18em)) rotateX(calc((1 - var(--on)) * 52deg))",
                  } as React.CSSProperties
                }
                className="inline-block origin-bottom motion-reduce:transform-none!"
              >
                {word}
              </span>
            </React.Fragment>
          ))}
        </Tag>
      </div>
    </div>
  );
}
