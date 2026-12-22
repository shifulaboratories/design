"use client";

/**
 * TiltCard: a card that leans toward the cursor while a soft glare slides across it. TiltLayer
 * lifts parts of the content off the surface, so they drift apart as the card turns.
 *
 * Use when: one featured card, like a plan, product or event, should feel physical on hover.
 *
 * Usage:
 * ```tsx
 * <TiltCard className="max-w-sm p-6">
 *   <TiltLayer depth={48}><Badge>New</Badge></TiltLayer>
 *   <TiltLayer depth={24}><h3>Studio plan</h3></TiltLayer>
 *   <p>Everything in Team, plus a shared brand kit.</p>
 * </TiltCard>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { usePointer } from "@/lib/motion";

export type TiltCardProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Furthest the card leans, in degrees. */
  maxTilt?: number;
  /** Strength of the glare, from 0 (off) to 1. */
  glare?: number;
  /** How far the card grows while hovered. 1 keeps its size. */
  scale?: number;
  /** Turns the effect off and leaves a plain card. */
  disabled?: boolean;
};

export function TiltCard({ maxTilt = 12, glare = 0.5, scale = 1.02, disabled = false, className, style, children, ...props }: TiltCardProps) {
  const frame = React.useRef<HTMLDivElement>(null);
  const card = React.useRef<HTMLDivElement>(null);
  const shine = React.useRef<HTMLDivElement>(null);

  usePointer(
    frame,
    ({ x, y, active }) => {
      if (!card.current || !shine.current) return;
      const turn = (x - 0.5) * 2 * maxTilt;
      const tip = (0.5 - y) * 2 * maxTilt;
      card.current.style.transform = active ? `rotateX(${tip}deg) rotateY(${turn}deg) scale(${1 + (scale - 1) * active})` : "";
      // Layers lift as the pointer arrives, so the card is flat and sharp at rest.
      card.current.style.setProperty("--tilt-lift", String(active));
      shine.current.style.opacity = String(active * glare);
      shine.current.style.backgroundImage = `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgb(255 255 255 / 0.55), rgb(255 255 255 / 0.12) 35%, transparent 65%)`;
    },
    { disabled },
  );

  return (
    <div ref={frame} className="w-full perspective-[900px]">
      <div
        ref={card}
        className={cn("relative mx-auto w-full rounded-ui border border-border bg-surface text-foreground shadow-ui transform-3d", className)}
        style={style}
        {...props}
      >
        {children}
        <div ref={shine} aria-hidden className="pointer-events-none absolute inset-0 translate-z-px rounded-[inherit] opacity-0" />
      </div>
    </div>
  );
}

export type TiltLayerProps = React.HTMLAttributes<HTMLDivElement> & {
  /** How far the layer floats above the card while hovered, in px. */
  depth?: number;
};

export function TiltLayer({ depth = 32, className, style, ...props }: TiltLayerProps) {
  return <div className={cn("transform-3d", className)} style={{ ...style, transform: `translateZ(calc(var(--tilt-lift, 0) * ${depth}px))` }} {...props} />;
}
