"use client";
/**
 * GardenText: a headline that grows. Leaves creep up the letters, flowers open all over them, and
 * butterflies move in. The cursor parts the leaves, and a press sends petals flying.
 *
 * Use when: spring campaigns, weddings, wellness, florists or a gentle "coming soon" need a living headline.
 *
 * Usage:
 * ```tsx
 * <GardenText text="In bloom" />
 * ```
 */
import * as React from "react";
import { createFitter, distances, LetteringScene, maskOf, sampler, springStep, type LetteringSceneProps, type Layout } from "@/lib/lettering";
import { begin2d, seeded, type SceneColors, type SceneSetup } from "@/lib/scene";

export type GardenTextProps = {
  /** One to four short words. */
  text: string;
  /** Hues of the flowers, 0 to 360. By default they come from the theme's accent. */
  hues?: number[];
  /** How many flowers, 1 is normal, 0 is leaves only. */
  flowers?: number;
  butterflies?: number;
  /** Seconds until the last flower is open. */
  duration?: number;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: LetteringSceneProps["as"];
  className?: string;
};

type Sprite = { image: HTMLCanvasElement; size: number };
type Plant = { x: number; y: number; angle: number; size: number; born: number; sprite: number; flower: boolean; phase: number; push: number; speed: number };
type Petal = { x: number; y: number; vx: number; vy: number; turn: number; spin: number; hue: number; size: number; age: number };

const LEAVES = 5;
const BLOOMS = 5;

function hueOf([r, g, b]: [number, number, number]) {
  const max = Math.max(r, g, b), range = max - Math.min(r, g, b);
  if (range < 0.05) return 330;
  const h = max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return (h * 60 + 360) % 360;
}

/** Draws one sprite, with the origin in the middle and a radius of 1. */
function sprite(size: number, paint: (ctx: CanvasRenderingContext2D) => void): Sprite {
  const image = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const ctx = image.getContext("2d")!;
  ctx.setTransform(size / 2, 0, 0, size / 2, size / 2, size / 2);
  paint(ctx);
  return { image, size };
}

/** A leaf or petal from the origin out to `long`, with a gradient along it. */
function blade(ctx: CanvasRenderingContext2D, long: number, wide: number, inner: string, outer: string, notch = 0) {
  const fill = ctx.createLinearGradient(0, 0, long, 0);
  fill.addColorStop(0, inner);
  fill.addColorStop(1, outer);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(long * 0.3, -wide * 1.1, long * 0.85, -wide, long, -notch);
  ctx.lineTo(long * (1 - notch), 0);
  ctx.lineTo(long, notch);
  ctx.bezierCurveTo(long * 0.85, wide, long * 0.3, wide * 1.1, 0, 0);
  ctx.fill();
}

function makeSprites(hues: number[], px: number) {
  const random = seeded(3);
  const leaves = Array.from({ length: LEAVES }, (_, i) =>
    sprite(px, (ctx) => {
      const hue = 98 + i * 11, light = 27 + ((i * 7) % 15);
      ctx.translate(-0.9, 0);
      blade(ctx, 1.8, 0.42 + (i % 3) * 0.08, `hsl(${hue} 48% ${light - 9}%)`, `hsl(${hue - 12} 52% ${light + 13}%)`);
      // Half in shade, with a rib and veins.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 2, 1);
      ctx.clip();
      blade(ctx, 1.8, 0.42 + (i % 3) * 0.08, "hsl(140 50% 10% / .32)", "hsl(120 50% 12% / .16)");
      ctx.restore();
      ctx.strokeStyle = `hsl(${hue - 14} 50% ${light + 26}% / .7)`;
      ctx.lineWidth = 0.045;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1.6, 0);
      for (const v of [0.45, 0.8, 1.15])
        for (const s of [-1, 1]) {
          ctx.moveTo(v, 0);
          ctx.lineTo(v + 0.22, s * 0.24);
        }
      ctx.stroke();
    }),
  );
  const ring = (ctx: CanvasRenderingContext2D, n: number, long: number, wide: number, inner: string, outer: string, from = 0, notch = 0) => {
    for (let k = 0; k < n; k++) {
      ctx.save();
      ctx.rotate(from + (k / n) * Math.PI * 2 + (random() - 0.5) * 0.12);
      ctx.shadowColor = "rgb(40 10 20 / .35)";
      ctx.shadowBlur = px * 0.035;
      blade(ctx, long * (0.95 + random() * 0.08), wide, inner, outer, notch);
      ctx.restore();
    }
  };
  const heart = (ctx: CanvasRenderingContext2D, r: number, hue: number) => {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
    g.addColorStop(0, `hsl(${hue} 95% 68%)`);
    g.addColorStop(1, `hsl(${hue - 14} 85% 40%)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4, d = r * 0.95 * Math.sqrt(k / 26);
      ctx.fillStyle = `hsl(${hue - 8} 90% ${35 + (k % 3) * 17}%)`;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.1, 0, 7);
      ctx.fill();
    }
  };
  const blooms = hues.flatMap((h) => [
    // Daisy
    sprite(px, (ctx) => {
      ring(ctx, 15, 0.94, 0.12, `hsl(${h} 60% 84%)`, `hsl(${h} 70% 97%)`);
      heart(ctx, 0.27, 46);
    }),
    // Peony, many rows of petals
    sprite(px, (ctx) => {
      for (let r = 0; r < 5; r++) ring(ctx, 9 - r, 0.94 - r * 0.17, 0.32 - r * 0.045, `hsl(${h - 8} 82% ${36 + r * 5}%)`, `hsl(${h} 88% ${64 + r * 5}%)`, r * 0.5, 0.03);
      heart(ctx, 0.11, 42);
    }),
    // Cosmos
    sprite(px, (ctx) => {
      ring(ctx, 8, 0.94, 0.33, `hsl(${h + 14} 78% 42%)`, `hsl(${h + 8} 88% 70%)`, 0, 0.05);
      ring(ctx, 8, 0.4, 0.07, `hsl(${h + 20} 70% 30% / .8)`, `hsl(${h + 14} 80% 55% / 0)`);
      heart(ctx, 0.17, 48);
    }),
    // Forget-me-not
    sprite(px, (ctx) => {
      ring(ctx, 5, 0.92, 0.46, `hsl(${h - 20} 70% 62%)`, `hsl(${h - 16} 84% 80%)`);
      heart(ctx, 0.15, 50);
    }),
    // Dahlia
    sprite(px, (ctx) => {
      for (let r = 0; r < 4; r++) ring(ctx, 14 - r * 2, 0.95 - r * 0.21, 0.13, `hsl(${h - 14} 84% ${30 + r * 6}%)`, `hsl(${h + r * 7} 90% ${56 + r * 6}%)`, r * 0.21);
      heart(ctx, 0.12, 38);
    }),
  ]);
  return [...leaves, ...blooms];
}

/** Scatters plants evenly inside the letters: small leaves first, then flowers on top. */
function sow(layout: Layout, width: number, height: number, amount: number, kinds: number) {
  const random = seeded(9);
  const plants: Plant[] = [];
  const em = layout.size;
  const mask = maskOf(layout, { x: 0, y: 0, width, height }, 1);
  const depth = sampler(distances(mask), mask);
  const span = Math.max(1, layout.right - layout.left);
  const when = (x: number, y: number) => ((x - layout.left) / span) * 0.6 + ((layout.bottom - y) / (layout.bottom - layout.top || 1)) * 0.28;
  const scatter = (gap: number, add: (x: number, y: number, d: number) => void) => {
    for (let y = layout.top - gap, r = 0; y < layout.bottom + gap; y += gap * 0.87, r++)
      for (let x = layout.left - gap + (r % 2) * gap * 0.5; x < layout.right + gap; x += gap) {
        const px = x + (random() - 0.5) * gap * 0.75, py = y + (random() - 0.5) * gap * 0.75;
        const d = depth(px, py);
        if (d < 0) add(px, py, d);
      }
  };
  scatter(em * 0.041, (x, y, d) => {
    // Leaves at the edge point outwards, so the outline looks grown, not cut.
    const nx = depth(x + 2, y) - depth(x - 2, y), ny = depth(x, y + 2) - depth(x, y - 2);
    const edge = d > -em * 0.03;
    const angle = edge ? Math.atan2(ny, nx) + (random() - 0.5) * 1.3 : random() * Math.PI * 2;
    plants.push({ x, y, angle, size: em * (0.034 + random() * 0.02), born: when(x, y) + random() * 0.06, sprite: Math.floor(random() * LEAVES), flower: false, phase: random() * 6.3, push: 0, speed: 0 });
  });
  const flowers: Plant[] = [];
  if (amount > 0)
    for (const [gap, size, chance] of [[0.085, 0.034, 0.75], [0.15, 0.062, 0.8]])
      scatter((em * gap) / Math.sqrt(amount), (x, y, d) => {
        if (random() > chance || d > -em * 0.018) return;
        flowers.push({ x, y, angle: random() * 6.3, size: em * size * (0.75 + random() * 0.5), born: when(x, y) + 0.1 + random() * 0.1, sprite: LEAVES + Math.floor(random() * kinds), flower: true, phase: random() * 6.3, push: 0, speed: 0 });
      });
  return [...plants, ...flowers];
}

const garden =
  (text: string, hues: number[] | undefined, flowers: number, butterflies: number, duration: number): SceneSetup =>
  (canvas, root) => {
    const ctx = canvas.getContext("2d")!;
    const fit = createFitter(root, { weight: 800, tracking: 0.03, fill: [0.86, 0.66], leading: 1.04 });
    let layout: Layout | null = null;
    let colors: SceneColors | null = null;
    let palette: number[] = [];
    let sprites: Sprite[] = [];
    let plants: Plant[] = [];
    let start = -1;
    let gust = 0;
    let blown = false;
    const petals: Petal[] = [];
    const random = seeded(21);
    const flies = Array.from({ length: butterflies }, (_, i) => ({ x: -40 - i * 60, y: 40 + i * 50, heading: 0, rest: 0, perch: i * 7 + 3, landed: false, size: 1 - (i % 2) * 0.25 }));

    return {
      press: () => void (blown = true),
      draw(f) {
        const next = fit(text, f.width, f.height);
        const first = !layout;
        if (f.colors !== colors) {
          colors = f.colors;
          const h = hueOf(colors.accent.rgb);
          palette = hues?.length ? hues : [h, h + 38, h - 42];
          sprites = [];
        }
        if (next !== layout || !sprites.length) {
          layout = next;
          sprites = makeSprites(palette, Math.max(24, Math.min(160, Math.ceil(layout.size * 0.17 * f.dpr))));
          plants = sow(layout, f.width, f.height, flowers, palette.length * BLOOMS);
        }
        if (first) start = f.time;
        const age = f.still ? 99 : f.time - start;
        const em = layout.size;
        if (blown && !f.still) {
          gust = 1;
          for (const p of plants)
            if (p.flower && petals.length < 160 && random() < 0.75 && Math.hypot(p.x - f.pointer.x, p.y - f.pointer.y) < em * 1.3)
              for (let k = 0; k < 3; k++)
                petals.push({ x: p.x, y: p.y, vx: em * (0.4 + random() * 1.5), vy: -em * (0.2 + random() * 0.9), turn: random() * 6, spin: (random() - 0.5) * 9, hue: palette[Math.floor(random() * palette.length)], size: em * (0.018 + random() * 0.016), age: 0 });
        }
        blown = false;
        gust *= Math.exp(-f.dt * 1.4);

        begin2d(ctx, f);
        const k = f.dpr;
        const reach = em * 0.42;
        for (const p of plants) {
          const t = Math.max(0, Math.min(1, (age - p.born * duration) / (p.flower ? 0.9 : 0.6)));
          if (t <= 0) continue;
          // Pop a little past full size, then settle.
          const grow = 1 + 1.9 * (t - 1) ** 3 + 0.9 * (t - 1) ** 2;
          const wind = f.still ? 0 : Math.sin(f.time * 1.4 + p.x * 0.013 + p.phase * 0.25) * (0.09 + gust * 0.5) + gust * 0.35;
          const dx = p.x - f.pointer.x, dy = p.y - f.pointer.y, far = Math.hypot(dx, dy);
          const near = far < reach ? (1 - far / reach) ** 2 * f.pointer.over : 0;
          if (f.still) p.push = 0;
          else if (near > 0 || Math.abs(p.push) > 0.001 || Math.abs(p.speed) > 0.001) [p.push, p.speed] = springStep(p.push, p.speed, near, 70, 7, f.dt);
          const away = (p.push * em * (p.flower ? 0.055 : 0.085)) / (far || 1);
          const size = p.size * grow * (p.flower ? 1 + p.push * 0.35 : 1);
          const angle = p.angle + wind * (p.flower ? 0.7 : 1) + (p.flower ? (1 - t) * -2.2 : p.push * 0.8);
          const c = Math.cos(angle) * size * k, s = Math.sin(angle) * size * k;
          ctx.setTransform(c, s, -s, c, (p.x + dx * away + wind * em * 0.012) * k, (p.y + dy * away) * k);
          ctx.drawImage(sprites[p.sprite].image, -1, -1, 2, 2);
        }

        for (let i = petals.length - 1; i >= 0; i--) {
          const p = petals[i];
          p.age += f.dt;
          p.vx += (em * 0.35 - p.vx) * f.dt * 0.9;
          p.vy += (em * 0.32 - p.vy) * f.dt * 0.9;
          p.x += (p.vx + Math.sin(p.age * 5 + p.turn) * em * 0.25) * f.dt;
          p.y += p.vy * f.dt;
          p.turn += p.spin * f.dt;
          if (p.age > 4 || p.y > f.height + 20 || p.x > f.width + 20) {
            petals.splice(i, 1);
            continue;
          }
          ctx.setTransform(k, 0, 0, k, p.x * k, p.y * k);
          ctx.rotate(p.turn);
          // Tumbling shows it edge on.
          ctx.scale(p.size, p.size * (0.25 + 0.75 * Math.abs(Math.sin(p.age * 6 + p.spin))));
          ctx.globalAlpha = Math.min(1, (4 - p.age) * 1.5);
          ctx.translate(-0.9, 0);
          blade(ctx, 1.8, 0.75, `hsl(${p.hue - 8} 80% 52%)`, `hsl(${p.hue} 88% 76%)`);
          ctx.globalAlpha = 1;
        }

        const perches = plants.filter((p) => p.flower && p.size > em * 0.055);
        flies.forEach((b, i) => {
          if (!perches.length || (!f.still && age < duration * 0.55 + i * 0.5)) return;
          const spot = perches[(b.perch * 13) % perches.length];
          const goal = { x: spot.x, y: spot.y - em * 0.03 };
          if (f.still) Object.assign(b, { ...goal, landed: true, heading: i ? 0.5 : -0.4 });
          else {
            const scared = f.pointer.over > 0.3 && Math.hypot(b.x - f.pointer.x, b.y - f.pointer.y) < em * 0.45;
            if (b.landed && ((b.rest += f.dt) > 3.5 + i || scared || gust > 0.5)) Object.assign(b, { landed: false, rest: 0, perch: b.perch + 5 });
            else if (!b.landed) {
              const dx = goal.x - b.x, dy = goal.y - b.y, far = Math.hypot(dx, dy);
              const speed = Math.min(em * 1.5, far * 2.2 + 14);
              const flutter = Math.min(1, far / (em * 0.5)) * em * 0.55;
              b.x += ((dx / (far || 1)) * speed + Math.sin(f.time * 3.1 + i) * flutter) * f.dt;
              b.y += ((dy / (far || 1)) * speed + Math.cos(f.time * 4.3 + i * 2) * flutter) * f.dt;
              b.heading += (Math.max(-0.7, Math.min(0.7, dx / (em * 2))) - b.heading) * f.dt * 4;
              if (far < 3) Object.assign(b, { landed: true, rest: 0 });
            }
          }
          const flap = f.still ? 0.8 : b.landed ? 0.62 + 0.36 * Math.sin(f.time * 2.2 + i) : 0.2 + 0.8 * Math.abs(Math.sin(f.time * 15 + i * 2));
          const size = Math.max(9, em * 0.1) * b.size;
          for (const side of [-1, 1]) {
            ctx.setTransform(k, 0, 0, k, b.x * k, b.y * k);
            ctx.rotate(b.heading);
            ctx.scale(side * flap * size, size);
            const h = i % 2 ? palette[0] : palette[1 % palette.length] + 150;
            for (const [angle, long, wide] of [[0.75, 0.85, 0.42], [-0.62, 1.15, 0.5]]) {
              ctx.save();
              ctx.rotate(angle);
              blade(ctx, long, wide, `hsl(${h} 30% 12%)`, `hsl(${h} 45% 16%)`);
              ctx.translate(long * 0.12, 0);
              blade(ctx, long * 0.76, wide * 0.72, `hsl(${h - 25} 88% 48%)`, `hsl(${h} 92% 72%)`);
              ctx.restore();
            }
          }
          ctx.setTransform(k, 0, 0, k, b.x * k, b.y * k);
          ctx.rotate(b.heading);
          ctx.fillStyle = "hsl(260 22% 14%)";
          ctx.beginPath();
          ctx.ellipse(0, 0, size * 0.075, size * 0.42, 0, 0, 7);
          ctx.fill();
        });
      },
    };
  };

export function GardenText({ text, hues, flowers = 1, butterflies = 2, duration = 2.6, as, className }: GardenTextProps) {
  const hueKey = hues?.join();
  const setup = React.useMemo(
    () => garden(text, hueKey?.split(",").map(Number), flowers, butterflies, duration),
    [text, hueKey, flowers, butterflies, duration],
  );
  return <LetteringScene text={text} as={as} setup={setup} className={className} />;
}
