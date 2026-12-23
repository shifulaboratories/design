"use client";
/**
 * MeteorField: streaks of light that fall out of one point in the sky and grow as they come
 * closer, over a slow field of stars.
 *
 * Use when: a launch, waitlist or pricing section should feel like an event.
 *
 * Usage:
 * ```tsx
 * <MeteorField className="min-h-[520px]">
 *   <Hero align="center" title="Version 4 lands Friday" description="…" />
 * </MeteorField>
 * ```
 */
import * as React from "react";
import { Backdrop, type Rgb, type Scene } from "@/lib/backdrop";

export type MeteorFieldProps = {
  children?: React.ReactNode;
  /** How many meteors are in the sky at once. */
  count?: number;
  /** 1 is normal, 2 is twice as fast. */
  speed?: number;
  /** Where the meteors come from, as shares of the width and height. Above the top edge looks best. */
  origin?: [number, number];
  /** Meteor heads and tails, then stars. Any CSS colours. */
  colors?: [string, string];
  /** Show a pause button in the bottom corner. Turn it off only if the page has its own. */
  pauseButton?: boolean;
  className?: string;
};

const COLORS: [string, string] = ["var(--accent)", "var(--foreground)"];

type Meteor = { angle: number; age: number; life: number; near: number };

/** Small seeded generator, so the server, a screenshot and every visitor start from the same sky. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createSky(
  canvas: HTMLCanvasElement,
  params: React.RefObject<{ count: number; speed: number; origin: [number, number] }>,
): Scene | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const random = seeded(11);
  const stars = Array.from({ length: 150 }, () => ({ x: random(), y: random(), near: random() ** 2, phase: random() * 6.3 }));
  let meteors: Meteor[] = [];
  let width = 0;
  let height = 0;
  let time = 0;
  let head = "255 255 255";
  let star = "255 255 255";

  const spawn = (progress?: number): Meteor => {
    const life = 2.6 + random() * 3.2;
    return { angle: random(), age: progress ? progress * life : -random() * 2.5, life, near: 0.35 + random() * 0.65 };
  };

  return {
    resize(w, h, dpr) {
      width = w;
      height = h;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    recolor([a, b]: Rgb[]) {
      head = a.join(" ");
      star = b.join(" ");
    },
    draw(delta) {
      time += delta;
      const { count, speed, origin } = params.current;
      ctx.clearRect(0, 0, width, height);

      for (const s of stars) {
        const x = (((s.x - time * 0.0016 * (0.3 + s.near)) % 1) + 1) % 1;
        const twinkle = 0.65 + 0.35 * Math.sin(time * 1.1 + s.phase);
        ctx.fillStyle = `rgb(${star} / ${(0.15 + s.near * 0.45) * twinkle})`;
        const r = 0.5 + s.near * 0.9;
        ctx.beginPath();
        ctx.arc(x * width, s.y * height, r, 0, Math.PI * 2);
        ctx.fill();
      }

      while (meteors.length < count) meteors.push(spawn(0.15 + random() * 0.75));
      if (meteors.length > count) meteors = meteors.slice(0, count);

      const ox = origin[0] * width;
      const oy = origin[1] * height;
      // Aim between the bottom corners as seen from the origin, so every streak crosses the section.
      const left = Math.atan2(height * 0.75 - oy, -width * 0.1 - ox);
      const right = Math.atan2(height * 1.1 - oy, width * 1.05 - ox);
      const reach = Math.max(Math.hypot(ox, height - oy), Math.hypot(width - ox, height - oy)) * 1.25;
      ctx.lineCap = "round";

      meteors.forEach((m, i) => {
        m.age += delta * speed * (0.6 + m.near * 0.6);
        if (m.age > m.life) meteors[i] = m = spawn();
        const p = m.age / m.life;
        if (p <= 0) return;
        // Squared distance reads as something flying toward you from far away.
        const angle = left + (right - left) * m.angle;
        const at = p ** 2 * reach * (0.55 + m.near * 0.6);
        const tail = Math.max(0, p - 0.16 - m.near * 0.1) ** 2 * reach * (0.55 + m.near * 0.6);
        const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
        const [x, y, tx, ty] = [ox + dx * at, oy + dy * at, ox + dx * tail, oy + dy * tail];
        const alpha = Math.min(1, p * 4) * Math.min(1, (1 - p) * 5) * (0.45 + m.near * 0.55);
        const thick = (0.8 + p * 4) * m.near;

        const streak = ctx.createLinearGradient(tx, ty, x, y);
        streak.addColorStop(0, `rgb(${head} / 0)`);
        streak.addColorStop(0.6, `rgb(${head} / ${alpha * 0.32})`);
        streak.addColorStop(1, `rgb(${head} / ${alpha})`);
        ctx.strokeStyle = streak;
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(x, y);
        ctx.stroke();

        const halo = thick * 5;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, halo);
        glow.addColorStop(0, `rgb(${head} / ${alpha * 0.55})`);
        glow.addColorStop(1, `rgb(${head} / 0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(x - halo, y - halo, halo * 2, halo * 2);
      });
    },
  };
}

const ORIGIN: [number, number] = [0.82, -0.35];

export function MeteorField({ children, count = 18, speed = 1, origin = ORIGIN, colors = COLORS, pauseButton = true, className }: MeteorFieldProps) {
  const params = React.useRef({ count, speed, origin });
  React.useEffect(() => {
    params.current = { count: Math.max(0, Math.round(count)), speed, origin };
  }, [count, speed, origin]);
  const setup = React.useCallback((el: HTMLCanvasElement) => createSky(el, params), []);

  return (
    <Backdrop
      setup={setup}
      colors={colors}
      pauseButton={pauseButton}
      className={className}
      // Dimmer in the middle, so a streak behind the text never hides it.
      canvasClassName="mask-[radial-gradient(ellipse_55%_55%,rgb(0_0_0/0.4)_45%,black)]"
    >
      {children}
    </Backdrop>
  );
}
