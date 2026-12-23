"use client";
/**
 * TumbleweedEmpty: an empty state set in a small desert. A tumbleweed bowls past, bouncing and kicking up dust, over mesas in your theme's colours. Click to send a gust after it.
 *
 * Use when: a list, inbox or search has nothing in it yet and the page should have some charm and one clear next step.
 *
 * Usage:
 * ```tsx
 * <TumbleweedEmpty title="No invoices yet" description="Send your first one and it shows up here.">
 *   <Button>New invoice</Button>
 * </TumbleweedEmpty>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, rotate, seeded, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { isDark } from "@/lib/solids";

export type TumbleweedEmptyProps = {
  title: string;
  description?: string;
  /** The way out, usually one button. */
  children?: React.ReactNode;
  /** How hard it blows, 1 is normal. */
  wind?: number;
  className?: string;
};

type Twig = [x: number, y: number, z: number][];

/** Twigs start near the middle, curl outwards and run along the surface, like the real plant. */
const twigs: Twig[] = (() => {
  const random = seeded(21);
  return Array.from({ length: 120 }, () => {
    const start = random() * 0.45;
    let [a, b] = [random() * Math.PI * 2, Math.acos(random() * 2 - 1)];
    const [da, db] = [(random() - 0.5) * 0.62, (random() - 0.5) * 0.46];
    const end = 0.78 + random() * 0.26;
    const steps = 13;
    return Array.from({ length: steps }, (_, i) => {
      const t = i / (steps - 1);
      const r = start + (end - start) * (1 - (1 - t) ** 2.2);
      a += da * (0.5 + t) + (random() - 0.5) * 0.14;
      b += db * (0.5 + t) + (random() - 0.5) * 0.12;
      return [r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)];
    });
  });
})();

type Dust = { x: number; y: number; vx: number; vy: number; size: number; life: number; full: number };

/** Flat-topped hills. Each layer is a list of heights, repeated sideways. */
function mesa(seed: number, count: number) {
  const random = seeded(seed);
  const hills = Array.from({ length: count }, (_, i) => ({ at: (i + 0.2 + random() * 0.6) / count, wide: (0.13 + random() * 0.17) / count, tall: 0.45 + random() * 0.55, slope: 0.35 + random() * 0.35 }));
  return (x: number) => {
    const u = ((x % 1) + 1) % 1;
    return hills.reduce((most, h) => {
      const away = Math.min(Math.abs(u - h.at), 1 - Math.abs(u - h.at)) / h.wide;
      // A ledge part of the way down.
      const edge = clamp((1 + h.slope - away) / h.slope);
      return Math.max(most, h.tall * (edge > 0.55 ? 1 : edge > 0.4 ? 0.55 + (edge - 0.4) * 3 : edge * 1.375));
    }, 0.1 + 0.05 * Math.sin(u * Math.PI * 6 + seed));
  };
}
const ranges = [
  { height: mesa(3, 4), tall: 0.25, tone: 0.1, drift: 4 },
  { height: mesa(8, 3), tall: 0.15, tone: 0.2, drift: 9 },
];

const desert =
  (wind: number): SceneSetup =>
  (canvas, root) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const random = seeded(5);
    const weed = { x: -1, y: 0, vx: 0, vy: 0, roll: 0.4, squash: 0, wait: 0 };
    const dust: Dust[] = [];
    const curls = [0, 1, 2].map((i) => ({ at: i * 0.37, high: 0.2 + i * 0.22, speed: 0.3 + i * 0.06 }));
    let gust = 0;
    let press: { x: number; y: number } | null = null;
    let size: SceneFrame | null = null;

    const puff = (x: number, y: number, count: number, power: number) => {
      for (let i = 0; i < count; i++) {
        const full = 0.6 + random() * 0.9;
        dust.push({ x: x + (random() - 0.5) * 26, y, vx: (random() - 0.62) * 150 * power, vy: -random() * 78 * power, size: 4 + random() * 9 * power, life: full, full });
      }
    };

    const drawWeed = (f: SceneFrame, r: number, ground: number) => {
      const { foreground, accent, background } = f.colors;
      const dark = isDark(f);
      const straw = mix(accent, foreground, dark ? 0.35 : 0.5);
      const [x, y] = [weed.x, ground - weed.y - r];
      // Shadow: tight on the ground, wide and faint in the air.
      const lift = clamp(weed.y / 170);
      ctx.fillStyle = `rgb(0 0 0 / ${((dark ? 0.5 : 0.26) * (1 - lift * 0.75)).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(x + 8 + lift * 26, ground + 9, r * (0.95 + lift * 0.4), r * (0.17 + lift * 0.05), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(x, y + weed.squash * r * 0.5);
      ctx.scale(1 + weed.squash * 0.55, 1 - weed.squash * 0.5);
      const [c, s] = [Math.cos(weed.roll), Math.sin(weed.roll)];
      const lines = twigs.map((twig) => {
        const at = twig.map(([px, py, pz]) => rotate(px * c - py * s, px * s + py * c, pz, 0.35, 0.18));
        return { at, depth: at.reduce((sum, p) => sum + p[2], 0) / at.length };
      });
      lines.sort((a, b) => a.depth - b.depth);
      ctx.lineCap = ctx.lineJoin = "round";
      for (const { at, depth } of lines) {
        const near = clamp(depth * 0.75 + 0.5);
        // Lit from the sun side, and paler at the back.
        const [mx, my] = [at[8][0], at[8][1]];
        const sun = clamp(0.5 + mx * 0.35 - my * 0.55);
        const tone = mix(mix(straw, background, 0.52 * (1 - near)), dark ? { css: "", rgb: [1, 0.93, 0.8] } : { css: "", rgb: [0.22, 0.12, 0.05] }, dark ? sun * 0.4 * near : (1 - sun) * 0.55 * near);
        ctx.strokeStyle = tone.css;
        ctx.lineWidth = (0.7 + near * 1.05) * (r / 50);
        ctx.beginPath();
        ctx.moveTo(at[0][0] * r, at[0][1] * r);
        for (let i = 1; i < at.length - 1; i++) ctx.quadraticCurveTo(at[i][0] * r, at[i][1] * r, ((at[i][0] + at[i + 1][0]) / 2) * r, ((at[i][1] + at[i + 1][1]) / 2) * r);
        ctx.stroke();
      }
      ctx.restore();
    };

    const events = new AbortController();
    root.addEventListener("pointerdown", (e) => {
      const box = root.getBoundingClientRect();
      press = { x: e.clientX - box.left, y: e.clientY - box.top };
    }, { signal: events.signal });

    return {
      press() {
        if (!press || !size) return;
        gust = 1;
        // Blown away from where the click was, and always up.
        weed.vx += press.x < weed.x + 20 ? 420 : -330;
        weed.vy = Math.max(weed.vy, 0) + 430;
        weed.wait = 0;
      },
      draw(f) {
        size = f;
        begin2d(ctx, f);
        const { width: w, height: h, colors } = f;
        const { background, foreground, accent } = colors;
        const ground = h - Math.max(64, h * 0.15);
        const r = clamp(w * 0.08, 34, 58);
        const t = f.time;

        // Physics.
        if (f.still) Object.assign(weed, { x: w * 0.24, y: 62, roll: 0.9, squash: 0 });
        else {
          if (weed.x < 0 && weed.vx === 0 && weed.wait === 0) Object.assign(weed, { x: w * 0.12, y: 120, vx: 140, vy: 60 });
          gust = damp(gust, 0, 1.1, f.dt);
          if (weed.wait > 0) {
            weed.wait -= f.dt;
            if (weed.wait <= 0) Object.assign(weed, { x: -r * 1.6, y: 30 + random() * 80, vx: 150, vy: 90, wait: 0 });
          } else {
            const blow = (150 + Math.sin(t * 0.9) * 55 + gust * 260) * wind;
            weed.vx = damp(weed.vx, blow, 0.9, f.dt);
            weed.vy -= 620 * f.dt;
            weed.x += weed.vx * f.dt;
            weed.y += weed.vy * f.dt;
            weed.roll += (weed.vx / r) * f.dt * 0.8;
            if (weed.y < 0) {
              const hit = -weed.vy;
              weed.y = 0;
              // A twiggy ball never bounces twice the same.
              weed.vy = hit > 60 ? hit * (0.42 + random() * 0.36) + 40 : 60 + random() * 190;
              weed.vx *= 0.88;
              weed.squash = clamp(hit / 800, 0.05, 0.42);
              puff(weed.x, ground + 4, Math.round(5 + hit / 45), clamp(hit / 330, 0.5, 1.3));
            }
            weed.squash = damp(weed.squash, 0, 11, f.dt);
            if (weed.x > w + r * 2 || weed.x < -r * 4) weed.wait = 0.9;
          }
        }

        // Sky warms towards the horizon.
        const sky = ctx.createLinearGradient(0, h * 0.25, 0, ground);
        sky.addColorStop(0, alpha(accent, 0));
        sky.addColorStop(1, alpha(accent, 0.2));
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, ground);
        const [sx, sy, sr] = [w * 0.77, ground - h * 0.14, clamp(w * 0.11, 42, 96)];
        const halo = ctx.createRadialGradient(sx, sy, sr * 0.8, sx, sy, sr * 2.7);
        halo.addColorStop(0, alpha(accent, 0.3));
        halo.addColorStop(1, alpha(accent, 0));
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, w, ground);
        ctx.fillStyle = accent.css;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();

        for (const range of ranges) {
          ctx.fillStyle = mix(mix(background, accent, range.tone * 1.7), foreground, range.tone * 0.7).css;
          ctx.beginPath();
          ctx.moveTo(0, ground);
          for (let x = 0; x <= w; x += 2) ctx.lineTo(x, ground - range.height((x + t * range.drift) / Math.max(w, 640)) * range.tall * h);
          ctx.lineTo(w, ground);
          ctx.fill();
        }

        // Sand, with ripples that slide by.
        const sand = mix(mix(background, accent, 0.24), foreground, 0.06);
        ctx.fillStyle = sand.css;
        ctx.fillRect(0, ground - 1, w, h - ground + 1);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = alpha(foreground, 0.1);
        for (let row = 0; row < 7; row++) {
          const y = ground + 6 + row ** 1.75 * 3.6;
          const gap = 120 + row * 46;
          for (let k = -1; k < w / gap + 1; k++) {
            const x = k * gap + ((row * 71 - t * (13 + row * 7)) % gap);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + gap * 0.24, y - 2.5 - row * 0.4, x + gap * 0.5, y);
            ctx.stroke();
          }
        }

        // Wind: a line that runs along, then rolls into a curl.
        if (!f.still)
          for (const curl of curls) {
            const run = (t * curl.speed * (1 + gust * 0.4) + curl.at) % 1.5;
            if (run > 1) continue;
            const y = ground - 40 - curl.high * h * 0.42;
            const from = run * (w + 260) - 220;
            ctx.strokeStyle = alpha(foreground, 0.3 * Math.sin(run * Math.PI));
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i <= 44; i++) {
              const k = i / 44;
              const turn = clamp((k - 0.62) / 0.38);
              const a = turn * Math.PI * 1.75;
              const x = from + Math.min(k, 0.62) * 190 + Math.sin(a) * 15 * (1 - turn * 0.35);
              const up = -(1 - Math.cos(a)) * 13 * (1 - turn * 0.3) + Math.sin(k * 5 + t * 2) * 4 * (1 - turn);
              if (i) ctx.lineTo(x, y + up);
              else ctx.moveTo(x, y + up);
            }
            ctx.stroke();
          }

        if (weed.wait <= 0) drawWeed(f, r, ground);
        const grit = mix(sand, foreground, 0.22);
        for (let i = dust.length - 1; i >= 0; i--) {
          const d = dust[i];
          d.life -= f.dt;
          if (d.life <= 0) {
            dust.splice(i, 1);
            continue;
          }
          d.vx = damp(d.vx, 60 * wind, 1.4, f.dt);
          d.vy = damp(d.vy, -8, 2.4, f.dt);
          d.x += d.vx * f.dt;
          d.y += d.vy * f.dt;
          const age = 1 - d.life / d.full;
          ctx.fillStyle = alpha(grit, 0.34 * (1 - age) * clamp(age * 9));
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * (0.6 + age * 1.5), 0, Math.PI * 2);
          ctx.fill();
        }
      },
      dispose: () => events.abort(),
    };
  };

export function TumbleweedEmpty({ title, description, children, wind = 1, className }: TumbleweedEmptyProps) {
  const setup = React.useMemo(() => desert(wind), [wind]);
  return (
    <Scene setup={setup} className={cn("w-full border border-border bg-background text-foreground", className)}>
      <div className="flex min-h-[29rem] flex-col items-center px-6 pt-12 pb-64 text-center">
        <h3 className="display max-w-md text-3xl text-balance">{title}</h3>
        {description && <p className="mt-3 max-w-sm text-pretty">{description}</p>}
        {children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
      </div>
    </Scene>
  );
}
