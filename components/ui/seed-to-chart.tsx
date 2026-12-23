"use client";

/**
 * SeedToChart: a seed takes root and grows into a tree. In autumn the leaves come down, and land as the bars of a chart.
 *
 * Use when: an annual report, impact page or investor page should show results as something that was grown.
 *
 * Usage:
 * ```tsx
 * <SeedToChart
 *   data={[{ label: "2023", value: 18 }, { label: "2024", value: 41 }, { label: "2025", value: 96 }]}
 *   chapters={[{ title: "Planted in 2021." }, { title: "Five years of weather." }, { title: "The harvest." }]}
 * />
 * ```
 */
import * as React from "react";
import { clamp, lerp } from "@/lib/motion";
import { alpha, begin2d, mix, seeded, type SceneColor, type SceneSetup } from "@/lib/scene";
import { changes, ease, room, Story, type Chapter, type StoryState } from "@/lib/story";

export type SeedToChartDatum = { label: string; value: number };

export type SeedToChartProps = {
  /** Two to eight bars. */
  data: SeedToChartDatum[];
  /** Turns a value into the words above its bar. */
  format?: (value: number) => string;
  /** Three chapters: the seed, the tree and the chart. */
  chapters: Chapter[];
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

type Branch = { x: number; y: number; cx: number; cy: number; ex: number; ey: number; wide: number; thin: number; from: number; to: number };
type Leaf = { x: number; y: number; turn: number; size: number; tone: number; grown: number; falls: number; sway: number };

const TAU = Math.PI * 2;
/** Tiles across one bar, and about how many leaves the tree has. */
const ACROSS = 8;
const LEAVES = 1000;
const hue = (r: number, g: number, b: number): SceneColor => ({ css: `rgb(${r} ${g} ${b})`, rgb: [r / 255, g / 255, b / 255] });
const BARK = hue(112, 76, 54);
const GREENS = [hue(86, 158, 78), hue(116, 182, 84), hue(64, 134, 74), hue(154, 200, 92)];

/** Grows a tree, 1 unit tall, once. y runs down, so the crown is at negative y. */
function grow(random: () => number) {
  const branches: Branch[] = [];
  const tips: { x: number; y: number; at: number }[] = [];
  const add = (x: number, y: number, angle: number, long: number, wide: number, from: number, depth: number) => {
    const bow = (random() - 0.5) * 0.5;
    const ex = x + Math.cos(angle) * long, ey = y + Math.sin(angle) * long;
    const cx = x + Math.cos(angle + bow) * long * 0.55, cy = y + Math.sin(angle + bow) * long * 0.55;
    const to = from + 0.05 + long * 0.32;
    const thin = wide * 0.72;
    branches.push({ x, y, cx, cy, ex, ey, wide, thin, from, to });
    if (depth <= 4)
      for (let i = 0; i < 3; i++) {
        const k = 0.35 + random() * 0.65;
        tips.push({ x: lerp(x, ex, k) + (random() - 0.5) * 0.08, y: lerp(y, ey, k) + (random() - 0.5) * 0.08, at: to });
      }
    if (!depth) return;
    // A lower limb or two, so the crown is round rather than flat.
    if (depth === 6 || depth === 5) add(lerp(x, ex, 0.7), lerp(y, ey, 0.7), angle + (Math.cos(angle) > 0 ? 1 : -1) * (0.75 + random() * 0.3), long * 0.8, thin * 0.5, to, depth - 3);
    const count = depth > 6 ? 2 : random() < 0.38 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const spread = count === 2 ? (i ? 1 : -1) * (0.32 + random() * 0.26) : (i - 1) * (0.5 + random() * 0.18);
      // Twigs keep reaching for the light.
      const next = angle + spread, up = Math.atan2(Math.sin(next) - 0.16, Math.cos(next));
      add(ex, ey, up, long * (0.72 + random() * 0.14), thin * (count === 3 && i !== 1 ? 0.72 : 0.86), to - 0.02, depth - 1);
    }
  };
  add(0, 0, -Math.PI / 2 + 0.03, 0.225, 0.082, 0, 7);
  const top = Math.min(...tips.map(({ y }) => y)), latest = Math.max(...branches.map(({ to }) => to));
  const k = -1 / top;
  for (const b of branches) {
    for (const key of ["x", "y", "cx", "cy", "ex", "ey", "wide", "thin"] as const) b[key] *= k;
    b.from /= latest;
    b.to /= latest;
  }
  return { branches, tips: tips.map((t) => ({ x: t.x * k, y: t.y * k, at: t.at / latest })) };
}

const orchard =
  (labels: string[], shares: number[], words: string[]) =>
  (story: StoryState): SceneSetup =>
  (canvas) => {
    const c = canvas.getContext("2d");
    if (!c) return null;
    const changed = changes();
    const random = seeded(8);
    const { branches, tips } = grow(random);
    const reach = Math.max(...tips.map(({ x }) => Math.abs(x))) + 0.03;

    // Where each leaf ends up: rows of tiles, filled from the ground.
    const rows = LEAVES / (ACROSS * shares.reduce((a, b) => a + b, 0));
    const slots = shares.flatMap((share, bar) => Array.from({ length: Math.max(ACROSS, Math.round(share * rows) * ACROSS) }, (_, i) => ({ bar, column: i % ACROSS, row: Math.floor(i / ACROSS) })));
    const highest = Math.max(...slots.map(({ row }) => row)) + 1;
    slots.sort((a, b) => a.row / highest - b.row / highest);
    const order = slots.map((_, i) => i / slots.length);
    const leaves: Leaf[] = order.map((k) => {
      const tip = tips[Math.floor(random() * tips.length)];
      return {
        x: tip.x + (random() - 0.5) * 0.03, y: tip.y + (random() - 0.5) * 0.03, turn: random() * TAU, size: 0.75 + random() * 0.5,
        tone: Math.floor(random() * 4), grown: tip.at, falls: k * 0.85 + random() * 0.15, sway: random() * TAU,
      };
    });

    /** One leaf per tone, drawn once and stamped after that. */
    let stamps: HTMLCanvasElement[] = [];
    let inked: unknown = null;
    const SIZE = 48;
    const stamp = (color: SceneColor, vein: SceneColor, tile: boolean) => {
      const s = Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE });
      const d = s.getContext("2d")!;
      d.translate(SIZE / 2, SIZE / 2);
      if (tile) {
        d.fillStyle = color.css;
        d.beginPath();
        d.roundRect(-21, -21, 42, 42, 10);
        d.fill();
        return s;
      }
      const half = (side: number, fill: string) => {
        d.beginPath();
        d.moveTo(0, -23);
        d.bezierCurveTo(side * 16, -13, side * 16, 9, 0, 21);
        d.fillStyle = fill;
        d.fill();
      };
      half(1, mix(color, vein, 0.14).css);
      half(-1, color.css);
      d.strokeStyle = alpha(vein, 0.5);
      d.lineWidth = 1.6;
      d.beginPath();
      d.moveTo(0, -18);
      d.lineTo(0, 24);
      d.stroke();
      return s;
    };

    return {
      draw(f) {
        if (!changed(f, story) && inked === f.colors) return;
        const { colors } = f;
        if (inked !== colors) {
          inked = colors;
          const gold = hue(255, 190, 70), rust = hue(120, 30, 20);
          const autumn = [colors.accent, mix(colors.accent, gold, 0.45), mix(colors.accent, rust, 0.28), mix(colors.accent, gold, 0.2)];
          stamps = [...GREENS.map((g) => stamp(g, hue(20, 50, 30), false)), ...autumn.map((g) => stamp(g, rust, false)), ...autumn.map((g) => stamp(g, rust, true))];
        }
        const p = story.current;
        const space = room(f, story);
        const base = f.height < 560 && !story.still ? 0.88 : 0.86;
        const ground = Math.min(f.height * base, space.y + space.height * 0.37);
        const scale = Math.min((ground - (space.y - space.height * 0.5)) * 0.9, (space.width * 0.47) / reach);
        const middle = space.x;
        begin2d(c, f);

        // Earth, all the way across.
        const soil = mix(mix(colors.background, BARK, 0.24), colors.foreground, 0.02);
        const settle = ease(p, 0.62, 0.8);
        c.fillStyle = mix(soil, mix(colors.background, colors.foreground, 0.05), settle).css;
        c.beginPath();
        c.moveTo(0, f.height);
        c.lineTo(0, ground);
        const mound = scale * 0.035 * ease(p, 0.05, 0.1) * (1 - settle);
        c.lineTo(middle - scale * 0.3, ground);
        c.quadraticCurveTo(middle, ground - mound * 2, middle + scale * 0.3, ground);
        c.lineTo(f.width, ground);
        c.lineTo(f.width, f.height);
        c.fill();

        const time = clamp((p - 0.13) / 0.42);
        const bare = ease(p, 0.74, 0.92);
        c.save();
        c.translate(middle, ground);
        c.scale(scale, scale);
        c.lineCap = "round";

        // Roots go down first.
        const rooted = ease(p, 0.09, 0.32) * (1 - settle);
        if (rooted > 0) {
          c.strokeStyle = mix(BARK, soil, 0.25).css;
          for (let i = 0; i < 7; i++) {
            const side = (i - 3) / 3, long = (0.06 + 0.04 * ((i * 5) % 3)) * rooted;
            c.lineWidth = 0.013 * rooted * (1.2 - Math.abs(side) * 0.5);
            c.beginPath();
            c.moveTo(side * 0.012, 0.015);
            c.quadraticCurveTo(side * 0.06, 0.03 + long * 0.3, side * long * 1.6, 0.03 + long * (1.1 - Math.abs(side) * 0.6));
            c.stroke();
          }
        }
        // The seed drops, bounces and sinks in.
        const drop = clamp(p / 0.07), sink = ease(p, 0.07, 0.11);
        if (p < 0.2) {
          const fall = -0.62 * (1 - drop) * (1 - drop * 0.2) * (drop < 1 ? 1 : 0);
          c.save();
          c.translate(0, fall - 0.045 + sink * 0.085);
          c.rotate(0.5 + (1 - drop) * 2.4);
          const big = lerp(0.075, 0.03, Math.sqrt(drop));
          c.scale(big, big);
          c.fillStyle = mix(BARK, hue(255, 190, 120), 0.12).css;
          c.beginPath();
          c.moveTo(0, -1.35);
          c.bezierCurveTo(1.15, -0.5, 0.95, 1.05, 0, 1.1);
          c.bezierCurveTo(-0.95, 1.05, -1.15, -0.5, 0, -1.35);
          c.fill();
          c.strokeStyle = "rgb(255 240 220 / 0.4)";
          c.lineWidth = 0.13;
          c.beginPath();
          c.moveTo(-0.42, -0.35);
          c.quadraticCurveTo(-0.62, 0.2, -0.36, 0.62);
          c.stroke();
          c.restore();
          if (sink > 0) {
            c.fillStyle = soil.css;
            c.globalAlpha = sink;
            c.fillRect(-0.06, 0, 0.12, 0.1);
            c.globalAlpha = 1;
          }
        }

        // Wood. As the leaves go, it draws itself back in from the twigs.
        const wood = mix(BARK, colors.background, 0.05), light = mix(BARK, hue(255, 214, 170), 0.3);
        const until = time - bare * 1.15;
        const drawWood = (color: SceneColor, thick: number, shift: number) => {
          c.strokeStyle = color.css;
          for (const b of branches) {
            const t = clamp((until - b.from) / (b.to - b.from));
            if (t <= 0) continue;
            // Every branch keeps thickening while the tree above it grows.
            const age = 0.3 + 0.7 * clamp((until - b.from) / 0.55);
            const mx = lerp(b.x, b.cx, t), my = lerp(b.y, b.cy, t);
            const ex = lerp(mx, lerp(b.cx, b.ex, t), t), ey = lerp(my, lerp(b.cy, b.ey, t), t);
            c.lineWidth = Math.max(0.0022, lerp(b.wide, b.thin, 0.5) * age * thick);
            c.beginPath();
            c.moveTo(b.x - shift * b.wide * age, b.y);
            c.quadraticCurveTo(mx - shift * b.wide * age, my, ex - shift * b.thin * age, ey);
            c.stroke();
          }
        };
        if (until > 0) {
          drawWood(wood, 1, 0);
          drawWood(light, 0.22, 0.2);
        }
        c.restore();

        // Bars take up the free space above the ground.
        const n = shares.length;
        const area = { width: Math.min(space.width * 0.9, 560), height: (ground - (space.y - space.height * 0.5)) * 0.8 };
        const cell = Math.min(area.height / highest, area.width / (n * ACROSS + (n - 1) * 4));
        const pitch = cell * (ACROSS + 4);
        const start = middle - (pitch * (n - 1) + cell * ACROSS) / 2;

        slots.forEach(({ bar, column, row }, i) => {
          const leaf = leaves[i];
          const open = clamp((time - leaf.grown * 0.86) / 0.1);
          if (open <= 0) return;
          const spring = open < 1 ? 1 - (1 - open) ** 3 * Math.cos(open * 5) : 1;
          const go = clamp((p - (0.64 + leaf.falls * 0.2)) / 0.12);
          const soft = go * go * (3 - 2 * go);
          const breeze = Math.sin(p * 30 + leaf.sway) * 0.004 * (1 - go);
          const tx = start + bar * pitch + (column + 0.5) * cell, ty = ground - (row + 0.5) * cell;
          const lx = middle + (leaf.x + breeze) * scale, ly = ground + leaf.y * scale;
          const x = lerp(lx, tx, soft) + Math.sin(go * 8 + leaf.sway) * scale * 0.05 * Math.sin(go * Math.PI);
          const y = lerp(ly, ty, go ** 1.7);
          const land = clamp((go - 0.8) / 0.2);
          const size = lerp(scale * 0.05 * leaf.size * spring, cell * 1.02 * (SIZE / 42), soft);
          const red = ease(p, 0.54 + leaf.falls * 0.05, 0.62 + leaf.falls * 0.05);
          c.save();
          c.translate(x, y);
          c.rotate(lerp(leaf.turn + Math.sin(go * 10 + leaf.sway) * 1.2 * Math.sin(go * Math.PI), Math.round((leaf.turn * 2) / Math.PI) * (Math.PI / 2), soft));
          if (red < 1) c.drawImage(stamps[leaf.tone], -size / 2, -size / 2, size, size);
          if (red > 0 && land < 1) {
            c.globalAlpha = red;
            c.drawImage(stamps[4 + leaf.tone], -size / 2, -size / 2, size, size);
          }
          if (land > 0) {
            c.globalAlpha = land;
            const s = size * lerp(0.5, 0.96, land);
            c.drawImage(stamps[8 + leaf.tone], -s / 2, -s / 2, s, s);
          }
          c.restore();
        });

        const told = ease(p, 0.9, 0.97);
        if (told > 0) {
          c.globalAlpha = told;
          c.textAlign = "center";
          c.fillStyle = colors.foreground.css;
          const most = pitch - 4;
          shares.forEach((share, i) => {
            const x = start + i * pitch + (cell * ACROSS) / 2;
            const top = ground - Math.max(1, Math.round(share * rows)) * cell;
            c.textBaseline = "alphabetic";
            c.font = `600 ${Math.round(clamp(cell * 2.1, 13, 19))}px ${f.font}`;
            c.fillText(words[i], x, top - 10 + (1 - told) * 8, most);
            c.textBaseline = "top";
            c.font = `500 13px ${f.font}`;
            c.fillText(labels[i], x, ground + 12, most);
          });
          c.globalAlpha = 1;
        }
      },
    };
  };

export function SeedToChart({ data, format = String, chapters, as, screens = 6, className }: SeedToChartProps) {
  const most = Math.max(...data.map(({ value }) => value), 1e-9);
  const key = JSON.stringify(data.map(({ label, value }) => [label, Math.max(0, value) / most, format(value)]));
  const scene = React.useMemo(() => {
    const rows = JSON.parse(key) as [string, number, string][];
    return orchard(rows.map((r) => r[0]), rows.map((r) => r[1]), rows.map((r) => r[2]));
  }, [key]);
  return (
    <Story
      chapters={chapters}
      as={as}
      marks={[0, 0.2, 0.68]}
      screens={screens}
      rest={1}
      scene={scene}
      maxDpr={2}
      label={`A seed grows into a tree, and its leaves fall into a bar chart: ${data.map(({ label, value }) => `${label}, ${format(value)}`).join("; ")}`}
      className={className}
    />
  );
}
