"use client";
/**
 * LiquidButton: an outlined button that fills with liquid on hover or focus. The surface is a small
 * wave simulation, so it ripples where the cursor moves through it and splashes on click. The label
 * changes colour exactly at the waterline. Pass `progress` to use the liquid as a fill gauge instead.
 *
 * Use when: a call to action deserves a playful hover, or a button should show its own progress, like an upload.
 *
 * Usage:
 * ```tsx
 * <LiquidButton size="lg" onClick={start}>Dive in</LiquidButton>
 * <LiquidButton tone="accent" progress={uploaded / total}>Uploading</LiquidButton>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";

export type LiquidButtonTone = "primary" | "accent";
export type LiquidButtonSize = "sm" | "md" | "lg";

const tones: Record<LiquidButtonTone, { front: string; back: string }> = {
  primary: { front: "bg-primary text-primary-foreground", back: "bg-primary/35" },
  accent: { front: "bg-accent text-accent-foreground", back: "bg-accent/35" },
};

const sizes: Record<LiquidButtonSize, string> = {
  sm: "h-9 gap-1.5 px-4 text-[13px]",
  md: "h-11 gap-2 px-6 text-sm",
  lg: "h-14 gap-2.5 px-8 text-base",
};

export interface LiquidButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** @default "primary" */
  tone?: LiquidButtonTone;
  /** @default "md" */
  size?: LiquidButtonSize;
  /** Fill level from 0 to 1. When set, the liquid shows this instead of reacting to hover. */
  progress?: number;
}

const COLUMNS = 28;

export function LiquidButton({
  tone = "primary",
  size = "md",
  progress,
  className,
  children,
  type = "button",
  ...props
}: LiquidButtonProps) {
  const root = React.useRef<HTMLButtonElement>(null);
  const front = React.useRef<HTMLSpanElement>(null);
  const back = React.useRef<HTMLSpanElement>(null);
  const setLevel = React.useRef<(level: number) => void>(() => {});
  const controlled = progress !== undefined;
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const el = root.current;
    const frontEl = front.current;
    const backEl = back.current;
    if (!el || !frontEl || !backEl) return;

    // Each column of the surface is a spring that also pulls on its neighbours.
    const height = new Float32Array(COLUMNS);
    const speed = new Float32Array(COLUMNS);
    let level = 0;
    let levelSpeed = 0;
    let trailing = 0;
    let target = 0;
    let frame = 0;
    let last = 0;
    let pointerX: number | null = null;

    const surface = (fill: number, flip: number) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (fill <= 0.001) return "inset(100% 0 0 0)";
      if (fill >= 0.999 && !frame) return "none";
      // Overshoot both ends, so an empty button is truly empty and a full one has no gap at the top.
      const y0 = h + 4 - fill * (h + 12);
      const at = (i: number) => y0 + height[flip > 0 ? i : COLUMNS - 1 - i] * flip;
      let d = `M0 ${h} L0 ${at(0).toFixed(1)}`;
      for (let i = 1; i < COLUMNS; i++) {
        const x = (i / (COLUMNS - 1)) * w;
        const px = ((i - 1) / (COLUMNS - 1)) * w;
        d += ` Q${px.toFixed(1)} ${at(i - 1).toFixed(1)} ${((x + px) / 2).toFixed(1)} ${((at(i) + at(i - 1)) / 2).toFixed(1)}`;
      }
      return `path("${d} L${w} ${at(COLUMNS - 1).toFixed(1)} L${w} ${h} Z")`;
    };
    const paint = () => {
      frontEl.style.clipPath = surface(level, 1);
      backEl.style.clipPath = surface(trailing, -0.8);
    };

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016) / 2;
      last = now;
      for (let pass = 0; pass < 2; pass++) {
        levelSpeed += ((target - level) * 38 - levelSpeed * 9.5) * dt;
        level += levelSpeed * dt;
        trailing += (Math.min(1, target ? level + 0.16 : level * 1.3) - trailing) * 9 * dt;
        // A moving level keeps the surface choppy, most of it under the cursor.
        const source = pointerX === null ? COLUMNS / 2 : pointerX * (COLUMNS - 1);
        for (let i = 0; i < COLUMNS; i++) {
          const left = height[Math.max(0, i - 1)];
          const right = height[Math.min(COLUMNS - 1, i + 1)];
          speed[i] += ((left + right - 2 * height[i]) * 420 - height[i] * 46 - speed[i] * 2.6) * dt;
          speed[i] -= levelSpeed * 260 * Math.exp(-((i - source) ** 2) / 14) * dt;
        }
        for (let i = 0; i < COLUMNS; i++) height[i] = Math.max(-14, Math.min(14, height[i] + speed[i] * dt));
      }
      const calm =
        Math.abs(target - level) < 0.002 &&
        Math.abs(levelSpeed) < 0.01 &&
        Math.abs(trailing - level) < 0.2 &&
        height.every((h, i) => Math.abs(h) < 0.15 && Math.abs(speed[i]) < 1.5);
      if (calm) {
        level = target;
        trailing = target;
        height.fill(0);
        speed.fill(0);
        frame = 0;
      } else frame = requestAnimationFrame(step);
      paint();
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    setLevel.current = (next) => {
      target = Math.max(0, Math.min(1, next));
      if (reduced) {
        cancelAnimationFrame(frame);
        frame = 0;
        level = trailing = target;
        height.fill(0);
        paint();
      } else if (Math.abs(target - level) > 0.001) wake();
    };

    const splash = (e: PointerEvent, force: number) => {
      const r = el.getBoundingClientRect();
      pointerX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      if (reduced) return;
      const i = Math.round(pointerX * (COLUMNS - 1));
      for (let k = -2; k <= 2; k++) if (speed[i + k] !== undefined) speed[i + k] += force / (1 + Math.abs(k));
      wake();
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      splash(e, 60);
      if (!controlled) setLevel.current(1);
    };
    const move = (e: PointerEvent) => splash(e, Math.max(-60, Math.min(60, e.movementY * 6 - Math.abs(e.movementX) * 3)));
    const down = (e: PointerEvent) => {
      splash(e, 320);
      // A dip in the level sends a wave to both sides.
      if (!controlled && !reduced) levelSpeed -= 2.4;
      if (!controlled) setLevel.current(1);
    };
    const focus = () => !controlled && el.matches(":focus-visible") && setLevel.current(1);
    const rest = () => {
      pointerX = null;
      if (!controlled && !el.matches(":focus-visible")) setLevel.current(0);
    };
    const blur = () => !controlled && !el.matches(":hover") && setLevel.current(0);

    el.addEventListener("pointerenter", over);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerleave", rest);
    el.addEventListener("pointercancel", rest);
    el.addEventListener("focus", focus);
    el.addEventListener("blur", blur);
    const resize = new ResizeObserver(() => !frame && paint());
    resize.observe(el);
    return () => {
      el.removeEventListener("pointerenter", over);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerleave", rest);
      el.removeEventListener("pointercancel", rest);
      el.removeEventListener("focus", focus);
      el.removeEventListener("blur", blur);
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [controlled, reduced]);

  React.useEffect(() => {
    if (progress !== undefined) setLevel.current(progress);
  }, [progress, reduced]);

  const label = "absolute inset-0 inline-flex items-center justify-center gap-[inherit] whitespace-nowrap";
  return (
    <button
      ref={root}
      type={type}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden whitespace-nowrap rounded-control border border-foreground/25 bg-surface font-medium text-foreground transition-transform duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 [&_svg]:shrink-0",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-45",
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
      <span ref={back} aria-hidden className={cn("absolute inset-0 [clip-path:inset(100%_0_0_0)]", tones[tone].back)} />
      {/* The same label again in the liquid's colours, cut off at the waterline. */}
      <span ref={front} aria-hidden className={cn(label, "[clip-path:inset(100%_0_0_0)]", tones[tone].front)}>
        {children}
      </span>
    </button>
  );
}
