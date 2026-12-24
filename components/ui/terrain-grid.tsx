"use client";
/**
 * TerrainGrid: wireframe hills rolling towards the viewer, with a ridge that rises under the cursor.
 *
 * Use when: a hero, footer or section needs a wide, moving backdrop with room for text above it.
 *
 * Usage:
 * ```tsx
 * <TerrainGrid height={0.8}>
 *   <h2 className="display text-4xl">Cover more ground</h2>
 * </TerrainGrid>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, alpha, begin2d, mix, type SceneSetup } from "@/lib/scene";

export type TerrainGridProps = {
  /** How tall the hills are, 1 is normal. */
  height?: number;
  /** How fast the ground moves, 1 is normal. */
  speed?: number;
  /** Colour the peaks with the accent. */
  peaks?: boolean;
  /** Content in the sky above the hills. */
  children?: React.ReactNode;
  className?: string;
};

const COLUMNS = 56;
const ROWS = 40;
const WIDE = 15;
const FAR = 13;

/** Smooth hills with a flatter valley down the middle. */
function hill(x: number, z: number) {
  const a = Math.sin(x * 0.55 + Math.sin(z * 0.21) * 1.3) * Math.cos(z * 0.47);
  const b = Math.sin(x * 1.13 + z * 0.62 + 1.7) * 0.42;
  const c = Math.sin(x * 2.3 - z * 1.7) * 0.12;
  const valley = Math.min(1, 0.22 + (x * x) / 22);
  return Math.max(-0.25, a + b + c + 0.25) * valley * 1.3;
}

const terrain =
  (height: number, speed: number, peaks: boolean): SceneSetup =>
  (canvas) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const step = FAR / ROWS;
    return {
      draw(f) {
        begin2d(ctx, f);
        const { background, foreground, accent } = f.colors;
        const gone = f.time * 0.85 * speed;
        const shift = gone % step;
        const horizon = f.height * 0.46;
        const eye = 1.75;
        const lens = Math.max(f.width * 0.52, f.height * 0.9);
        const over = f.still ? 0 : f.pointer.over;

        // Where the cursor points on flat ground.
        const drop = Math.max(0.06, (f.pointer.y - horizon) / lens);
        const pz = Math.min(FAR, eye / drop);
        const px = ((f.pointer.x - f.width / 2) / lens) * pz;

        const glow = ctx.createLinearGradient(0, horizon - f.height * 0.42, 0, horizon + f.height * 0.06);
        glow.addColorStop(0, alpha(accent, 0));
        glow.addColorStop(0.45, alpha(accent, 0.03));
        glow.addColorStop(1, alpha(accent, 0.2));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, f.width, f.height);

        const row = (r: number) => {
          const z = 0.9 + r * step - shift;
          return Array.from({ length: COLUMNS + 1 }, (_, i) => {
            const x = (i / COLUMNS - 0.5) * WIDE * Math.max(1, f.width / f.height / 1.7);
            const near = Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / 0.9) * over;
            const y = hill(x, z + gone) * height + near * 0.75;
            return { x: f.width / 2 + (x / z) * lens, y: horizon + ((eye - y) / z) * lens, high: y };
          });
        };

        ctx.lineJoin = "round";
        let back = row(ROWS);
        for (let r = ROWS - 1; r >= 0; r--) {
          const front = row(r);
          // Paint over whatever is behind this strip, then draw its lines.
          ctx.beginPath();
          back.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
          for (let i = COLUMNS; i >= 0; i--) ctx.lineTo(front[i].x, front[i].y);
          ctx.closePath();
          ctx.fillStyle = background.css;
          ctx.fill();

          const clear = 1 - r / ROWS;
          const lines = new Path2D();
          const tops = new Path2D();
          for (let i = 0; i <= COLUMNS; i++) {
            const path = peaks && front[i].high > 0.75 * height ? tops : lines;
            path.moveTo(back[i].x, back[i].y);
            path.lineTo(front[i].x, front[i].y);
            if (i < COLUMNS) path.lineTo(front[i + 1].x, front[i + 1].y);
          }
          ctx.lineWidth = 0.6 + clear * 0.7;
          ctx.strokeStyle = alpha(foreground, 0.07 + clear * 0.3);
          ctx.stroke(lines);
          ctx.strokeStyle = alpha(mix(foreground, accent, 0.85), 0.22 + clear * 0.7);
          ctx.stroke(tops);
          back = front;
        }
      },
    };
  };

export function TerrainGrid({ height = 1, speed = 1, peaks = true, children, className }: TerrainGridProps) {
  const setup = React.useMemo(() => terrain(height, speed, peaks), [height, speed, peaks]);
  return (
    <Scene setup={setup} className={cn("@container h-[32rem] w-full bg-background", className)}>
      {children && <div className="relative flex h-1/2 flex-col items-center justify-center gap-4 px-6 text-center">{children}</div>}
    </Scene>
  );
}
