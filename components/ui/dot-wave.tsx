"use client";
/**
 * DotWave: a floor of dots running to the horizon that rolls gently and sends out a ring of
 * ripples from every click.
 *
 * Use when: a hero, empty state or sign-up panel should feel alive and answer to touch.
 *
 * Usage:
 * ```tsx
 * <DotWave className="min-h-[520px]">
 *   <Hero align="center" title="Every signal, in order" description="…" />
 * </DotWave>
 * ```
 */
import * as React from "react";
import { Backdrop, type Rgb, type Scene } from "@/lib/backdrop";

export type DotWaveProps = {
  children?: React.ReactNode;
  /** Space between dots at the front, in px. */
  gap?: number;
  /** Height of the waves, 1 is normal. */
  strength?: number;
  /** Where the floor meets the sky, as a share of the height from the top. */
  horizon?: number;
  /** Resting dots, then dots lifted by a wave. Any CSS colours. */
  colors?: [string, string];
  /** Show a pause button in the bottom corner. Turn it off only if the page has its own. */
  pauseButton?: boolean;
  className?: string;
};

const COLORS: [string, string] = ["var(--muted)", "var(--accent)"];
/** Distance from the eye to the front row, in px: smaller is a steeper perspective. */
const FOCAL = 420;
const RING_SPEED = 420;
const RING_LIFE = 3.2;
const SHADES = 10;

type Ring = { x: number; z: number; age: number };

function createDots(canvas: HTMLCanvasElement, params: React.RefObject<{ gap: number; strength: number; horizon: number }>): Scene | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  let width = 0;
  let height = 0;
  let time = 0;
  let shades: string[] = [];
  // One ring is already under way, so the first frame (and the still) shows what a click does.
  let rings: Ring[] = [{ x: 90, z: 190, age: 0.75 }];

  const onClick = (e: MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    // Enter or Space on a button is a click with no position: start from the button.
    const from = e.detail === 0 && e.target instanceof Element ? e.target.getBoundingClientRect() : null;
    const px = (from ? from.left + from.width / 2 : e.clientX) - box.left;
    const py = (from ? from.top + from.height / 2 : e.clientY) - box.top;
    const top = height * params.current.horizon;
    const scale = Math.max((py - top) / (height - top), 0.22);
    rings = [...rings.slice(-5), { x: (px - width / 2) / scale, z: FOCAL / scale - FOCAL, age: 0 }];
  };
  const host = canvas.parentElement;
  host?.addEventListener("click", onClick);

  return {
    resize(w, h, dpr) {
      width = w;
      height = h;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    recolor([rest, lifted]: Rgb[]) {
      shades = Array.from({ length: SHADES }, (_, i) => {
        const k = i / (SHADES - 1);
        return `rgb(${rest.map((c, j) => Math.round(c + (lifted[j] - c) * k)).join(" ")})`;
      });
    },
    draw(delta) {
      time += delta;
      const { gap, strength, horizon } = params.current;
      const top = height * horizon;
      const drop = height - top;
      rings = rings.filter((r) => (r.age += delta) < RING_LIFE);
      ctx.clearRect(0, 0, width, height);
      const lit: Path2D[] = [];
      for (let z = FOCAL / 0.2 - FOCAL; z > -FOCAL * 0.12; z -= gap) {
        const scale = FOCAL / (FOCAL + z);
        const far = Math.min(1, (scale - 0.2) / 0.3);
        const columns = Math.ceil(width / 2 / scale / gap) + 1;
        lit.length = 0;
        for (let c = -columns; c <= columns; c++) {
          const x = c * gap;
          const roll = Math.sin(x * 0.006 + time * 0.9) * 0.5 + Math.sin(z * 0.009 - time * 0.7 + x * 0.003) * 0.5;
          let lift = roll * 18;
          let heat = Math.max(0, roll - 0.2) * 0.75;
          for (const ring of rings) {
            const off = Math.hypot(x - ring.x, z - ring.z) - ring.age * RING_SPEED;
            if (off > 90 || off < -260) continue;
            const fade = (1 - ring.age / RING_LIFE) ** 2;
            const wave = Math.cos(off * 0.05) * Math.exp(-((off / 90) ** 2)) * fade;
            lift += wave * 58;
            heat += Math.max(0, wave) * 1.5;
          }
          const px = width / 2 + x * scale;
          const py = top + (drop - lift * strength) * scale;
          const size = Math.max(0.5, (1.9 + Math.min(heat, 1) * 2) * scale);
          const shade = Math.min(SHADES - 1, Math.round(Math.min(heat, 1) * (SHADES - 1)));
          const path = (lit[shade] ??= new Path2D());
          // Under a pixel or so a square looks the same as a circle and draws much faster.
          if (size < 1.1) path.rect(px - size * 0.89, py - size * 0.89, size * 1.78, size * 1.78);
          else {
            path.moveTo(px + size, py);
            path.arc(px, py, size, 0, Math.PI * 2);
          }
        }
        lit.forEach((path, shade) => {
          ctx.globalAlpha = far * (0.45 + 0.55 * (shade / (SHADES - 1)));
          ctx.fillStyle = shades[shade];
          ctx.fill(path);
        });
      }
      ctx.globalAlpha = 1;
    },
    dispose() {
      host?.removeEventListener("click", onClick);
    },
  };
}

export function DotWave({ children, gap = 30, strength = 1, horizon = 0.3, colors = COLORS, pauseButton = true, className }: DotWaveProps) {
  const params = React.useRef({ gap, strength, horizon });
  React.useEffect(() => {
    params.current = { gap: Math.max(12, gap), strength, horizon };
  }, [gap, strength, horizon]);
  const setup = React.useCallback((el: HTMLCanvasElement) => createDots(el, params), []);

  return (
    <Backdrop setup={setup} colors={colors} pauseButton={pauseButton} className={className}>
      {children}
    </Backdrop>
  );
}
