"use client";
/**
 * ParallaxLayers: a scene made of stacked layers that move at different speeds as the page scrolls, so it reads as deep space.
 *
 * Use when: a hero or section break should feel like a landscape or a stage, with a headline sitting among the layers.
 *
 * Usage:
 * ```tsx
 * <ParallaxLayers
 *   layers={[
 *     { depth: 0, content: <img src="/sky.png" alt="" /> },
 *     { depth: 0.5, content: <h2>Get out there</h2> },
 *     { depth: 1.2, content: <img src="/trees.png" alt="" /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useScrollScene } from "@/lib/motion";

export type ParallaxLayer = {
  /** 0 is far away and barely moves, 1 scrolls with the page, above 1 rushes past up close. */
  depth: number;
  content: React.ReactNode;
  className?: string;
};

export type ParallaxLayersProps = {
  /** Back to front. */
  layers: ParallaxLayer[];
  /** How far layers drift apart. 0 turns the effect off. */
  strength?: number;
  /** Set a height here, like h-[80svh]. */
  className?: string;
};

export function ParallaxLayers({ layers, strength = 1, className }: ParallaxLayersProps) {
  const ref = React.useRef<HTMLElement>(null);
  // At rest, 0.5 lines every layer up as drawn.
  useScrollScene(ref, { range: "cover", rest: 0.5 });

  return (
    <section
      ref={ref}
      style={{ "--p": 0.5 } as React.CSSProperties}
      className={cn("@container-size relative h-[80svh] w-full overflow-clip bg-surface-2", className)}
    >
      {layers.map((layer, i) => (
        <div
          key={i}
          style={{
            transform: `translate3d(0, calc((var(--p) - 0.5) * ${((1 - layer.depth) * strength * 70).toFixed(2)}cqh), 0) scale(calc(1 + var(--p) * ${(layer.depth * strength * 0.18).toFixed(3)}))`,
          }}
          className={cn("absolute inset-0 origin-bottom will-change-transform", layer.className)}
        >
          {layer.content}
        </div>
      ))}
    </section>
  );
}
