"use client";
/**
 * WaveText: letters that ripple in 3D as the text appears, and swell under the pointer.
 *
 * Use when: a short headline or a big closing line should feel alive and reward a hover. Keep it to a few words.
 *
 * Usage:
 * ```tsx
 * <h2 className="display text-6xl"><WaveText text="Make some waves" /></h2>
 * ```
 */
import * as React from "react";
import { useInView, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type WaveTextProps = {
  text: string;
  /** How far the letters travel, from 0 (still) to 2 (stormy). */
  strength?: number;
  /** Keep rippling while on screen. By default it settles after a few seconds. */
  loop?: boolean;
  className?: string;
};

/** Where a letter sits at one moment of the wave: `lift` is -1 to 1, `slope` is how fast it is changing. */
function pose(lift: number, slope: number, amount: number) {
  return {
    transform: `translate3d(0,${(-lift * 0.24 * amount).toFixed(4)}em,${(lift * 0.9 * amount).toFixed(4)}em) rotateX(${(slope * 38 * amount).toFixed(2)}deg) rotateY(${(-slope * 16 * amount).toFixed(2)}deg)`,
    // Crests catch the light.
    color: `color-mix(in oklab, currentColor, var(--accent) ${Math.round(Math.max(0, lift) * Math.min(1, amount) * 100)}%)`,
  };
}

export function WaveText({ text, strength = 1, loop = false, className }: WaveTextProps) {
  const root = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(root, { amount: 0.1 });
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const el = root.current;
    if (!el || !inView) return;
    const letters = [...el.querySelectorAll<HTMLElement>("[data-letter]")];
    if (reduced) {
      // One gentle, frozen ripple.
      letters.forEach((l, i) => Object.assign(l.style, pose(Math.sin(1 - i * 0.55), Math.cos(1 - i * 0.55), 0.55 * strength)));
      return () => letters.forEach((l) => l.removeAttribute("style"));
    }
    let centers: { x: number; y: number }[] = [];
    const measure = () => {
      const box = el.getBoundingClientRect();
      // offsetLeft ignores transforms, so a moving letter still reports its resting place.
      centers = letters.map((l) => {
        const word = l.parentElement!;
        return { x: box.left + word.offsetLeft + l.offsetLeft + l.offsetWidth / 2, y: box.top + word.offsetTop + l.offsetHeight / 2 };
      });
    };

    let frame = 0;
    let last = 0;
    let time = 0;
    let ambient = 1; // the ripple across the whole line
    let near = 0; // the swell under the pointer
    let pointer: { x: number; y: number } | null = null;
    const size = parseFloat(getComputedStyle(el).fontSize);

    const tick = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      time += dt;
      if (!loop) ambient *= Math.exp(-dt * (time < 1.2 ? 0 : 1.6));
      near += ((pointer ? 1 : 0) - near) * Math.min(1, dt * 7);
      const resting = ambient < 0.01 && near < 0.01 && !pointer;
      letters.forEach((l, i) => {
        if (resting) return l.removeAttribute("style");
        const phase = time * 5 - i * 0.55;
        let amount = ambient * (loop ? 0.7 : 1);
        if (pointer || near > 0.01) {
          const at = pointer ?? lastPointer;
          const d = Math.hypot(at.x - centers[i].x, at.y - centers[i].y) / (size * 1.6);
          amount += near * 1.3 * Math.exp(-d * d);
        }
        Object.assign(l.style, pose(Math.sin(phase), Math.cos(phase), amount * strength));
      });
      frame = resting ? 0 : requestAnimationFrame(tick);
      if (resting) last = 0;
    };
    let lastPointer = { x: 0, y: 0 };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      if (e.type === "pointerenter" || !centers.length) measure();
      pointer = lastPointer = { x: e.clientX, y: e.clientY };
      wake();
    };
    const leave = () => {
      pointer = null;
    };
    measure();
    wake();
    el.addEventListener("pointerenter", move);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      letters.forEach((l) => l.removeAttribute("style"));
      el.removeEventListener("pointerenter", move);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [text, strength, loop, inView, reduced]);

  return (
    <span ref={root} className={cn("relative inline-block", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, w) => (
          <React.Fragment key={w}>
            {w > 0 && " "}
            <span className="relative inline-block whitespace-nowrap [perspective:6em] [transform-style:preserve-3d]">
              {[...word].map((char, i) => (
                <span key={i} data-letter="" className="inline-block">
                  {char}
                </span>
              ))}
            </span>
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}
