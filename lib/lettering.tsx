"use client";

/**
 * Lettering: what the canvas text effects share. It fits a headline to its box (choosing the line
 * breaks that make it biggest), in the theme's display font, and turns letters into the shapes the
 * effects need: a mask, distances to the nearest edge, points spread inside.
 *
 * `LetteringScene` is a Scene whose text is also a real heading for screen readers and search, and
 * plain large type until the canvas starts or where it can't run.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, type SceneProps } from "@/lib/scene";

/** One letter. `x` is its left side and `y` its baseline, in CSS pixels. */
export type Letter = { char: string; index: number; line: number; x: number; y: number; width: number };
export type Layout = { key: string; font: string; size: number; letters: Letter[]; left: number; top: number; right: number; bottom: number };

type FitOptions = {
  /** Lightest weight to use, whatever the theme says. */
  weight?: number;
  /** Extra space between letters, in ems. */
  tracking?: number;
  /** Line height, in ems. */
  leading?: number;
  /** Share of the box the text may fill. */
  fill?: [width: number, height: number];
  /** Largest type size, in px. */
  max?: number;
};

let pen: CanvasRenderingContext2D | null = null;
const measurer = () => (pen ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })!);

/** Every way to break words into `count` lines is too many to try, so keep the widest line as short as possible. */
function breakLines(words: string[], count: number, measure: (s: string) => number) {
  let low = Math.max(...words.map(measure));
  let high = measure(words.join(" "));
  const wrap = (width: number) => {
    const lines: string[] = [];
    for (const word of words) {
      const last = lines.at(-1);
      if (last !== undefined && measure(`${last} ${word}`) <= width) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    return lines;
  };
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (wrap(mid).length <= count) high = mid;
    else low = mid;
  }
  return wrap(high + 0.01);
}

/**
 * Lays out text as large as fits a box, centred. A line break in the text is kept; without one, the text
 * wraps wherever that makes it bigger. Font, weight and tracking come from the scene's `data-lettering`
 * element. Returns the same object until something changes, so compare it to know when to rebuild.
 */
export function createFitter(root: HTMLElement, { weight = 600, tracking = 0, leading = 0.98, fill = [0.9, 0.8], max = Infinity }: FitOptions = {}) {
  const cache = new Map<string, Layout>();
  return (text: string, width: number, height: number): Layout => {
    const style = getComputedStyle(root.querySelector("[data-lettering]") ?? root);
    const heavy = Math.max(weight, Number(style.fontWeight) || 400);
    const font = (px: number) => `${heavy} ${px}px ${style.fontFamily}`;
    const key = [text, width, height, font(100), style.letterSpacing, document.fonts.check(font(100))].join("|");
    const known = cache.get(key);
    if (known) return known;

    const ctx = measurer();
    ctx.font = font(100);
    const space = ((parseFloat(style.letterSpacing) || 0) / parseFloat(style.fontSize) + tracking) * 100;
    const measure = (s: string) => ctx.measureText(s).width + space * (s.length - 1);
    const words = text.trim().split(/\s+/);
    const options = text.includes("\n")
      ? [text.split("\n").map((line) => line.trim())]
      : words.map((_, i) => breakLines(words, i + 1, measure)).slice(0, 6);
    const best = options
      .map((lines) => {
        const above = Math.max(...[...lines[0]].map((c) => ctx.measureText(c).actualBoundingBoxAscent));
        const below = Math.max(...[...lines.at(-1)!].map((c) => ctx.measureText(c).actualBoundingBoxDescent), 0);
        const tall = above + below + (lines.length - 1) * leading * 100;
        const wide = Math.max(...lines.map(measure));
        return { lines, above, tall, size: Math.min(max, ((width * fill[0]) / wide) * 100, ((height * fill[1]) / tall) * 100) };
      })
      .reduce((a, b) => (b.size > a.size * 1.04 ? b : a));

    const k = best.size / 100;
    const top = (height - best.tall * k) / 2;
    const letters: Letter[] = [];
    best.lines.forEach((line, l) => {
      const start = (width - measure(line) * k) / 2;
      const chars = [...line];
      chars.forEach((char, i) => {
        if (!char.trim()) return;
        const before = chars.slice(0, i).join("");
        const x = start + (ctx.measureText(before + char).width - ctx.measureText(char).width + space * i) * k;
        letters.push({ char, index: letters.length, line: l, x, y: top + (best.above + l * leading * 100) * k, width: ctx.measureText(char).width * k });
      });
    });
    const layout: Layout = {
      key, font: font(best.size), size: best.size, letters, top, bottom: top + best.tall * k,
      left: Math.min(...letters.map((c) => c.x)), right: Math.max(...letters.map((c) => c.x + c.width)),
    };
    if (cache.size > 12) cache.clear();
    cache.set(key, layout);
    return layout;
  };
}

/** Which cells of a grid are inside the letters. `scale` is cells per CSS pixel; `x` and `y` are the grid's corner. */
export type Mask = { width: number; height: number; scale: number; x: number; y: number; ink: Uint8ClampedArray };

export function maskOf(layout: Layout, box: { x: number; y: number; width: number; height: number }, scale: number, letters = layout.letters): Mask {
  const width = Math.max(1, Math.ceil(box.width * scale));
  const height = Math.max(1, Math.ceil(box.height * scale));
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.setTransform(scale, 0, 0, scale, -box.x * scale, -box.y * scale);
  ctx.font = layout.font;
  for (const c of letters) ctx.fillText(c.char, c.x, c.y);
  const { data } = ctx.getImageData(0, 0, width, height);
  const ink = new Uint8ClampedArray(width * height);
  for (let i = 0; i < ink.length; i++) ink[i] = data[i * 4 + 3];
  return { width, height, scale, x: box.x, y: box.y, ink };
}

/** Squared distances along one row or column (Felzenszwalb and Huttenlocher). */
function sweep(f: Float64Array, n: number, out: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = 0;
    do s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
    while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  for (let q = 0, i = 0; q < n; q++) {
    while (z[i + 1] < q) i++;
    out[q] = (q - v[i]) ** 2 + f[v[i]];
  }
}

/** Distance from each cell to the letters' edge, in CSS pixels: negative inside, positive outside. */
export function distances({ width, height, ink, scale }: Mask): Float32Array {
  const most = Math.max(width, height);
  const f = new Float64Array(most), out = new Float64Array(most), z = new Float64Array(most + 1), v = new Int32Array(most);
  const field = new Float32Array(width * height);
  for (const side of [1, -1]) {
    // Partly covered cells hold part of the distance, which keeps the edge smooth.
    const grid = new Float64Array(width * height);
    for (let i = 0; i < grid.length; i++) {
      const a = side > 0 ? ink[i] / 255 : 1 - ink[i] / 255;
      grid[i] = a >= 1 ? 0 : a <= 0 ? 1e12 : Math.max(0, 0.5 - a) ** 2;
    }
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) f[y] = grid[y * width + x];
      sweep(f, height, out, v, z);
      for (let y = 0; y < height; y++) grid[y * width + x] = out[y];
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) f[x] = grid[y * width + x];
      sweep(f, width, out, v, z);
      for (let x = 0; x < width; x++) field[y * width + x] += (side * Math.sqrt(out[x])) / scale;
    }
  }
  return field;
}

/** Reads a grid of values between its cells, at a point in CSS pixels. */
export function sampler(field: ArrayLike<number>, { width, height, scale, x: left, y: top }: Mask) {
  return (px: number, py: number) => {
    const x = Math.max(0, Math.min(width - 1.001, (px - left) * scale - 0.5));
    const y = Math.max(0, Math.min(height - 1.001, (py - top) * scale - 0.5));
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, at = j * width + i;
    return (field[at] * (1 - u) + field[at + 1] * u) * (1 - v) + (field[at + width] * (1 - u) + field[at + width + 1] * u) * v;
  };
}

/** A one-value texture that blends between cells, for distances and heights. */
export function fieldTexture(gl: WebGL2RenderingContext, width: number, height: number, data: Float32Array, channels: 1 | 4 = 1) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texImage2D(gl.TEXTURE_2D, 0, channels === 1 ? gl.R16F : gl.RGBA16F, width, height, 0, channels === 1 ? gl.RED : gl.RGBA, gl.FLOAT, data);
  smooth(gl);
  return texture;
}

/** Linear blending and clamped edges for the texture that is bound. */
export function smooth(gl: WebGL2RenderingContext) {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/** Moves a spring by `dt` seconds. Returns the new value and speed. */
export function springStep(value: number, speed: number, goal: number, stiffness: number, damping: number, dt: number): [number, number] {
  // Small steps, so a stiff spring stays stable when a frame is late.
  const steps = Math.max(1, Math.ceil(dt * 120));
  for (let i = 0, h = dt / steps; i < steps; i++) {
    speed += ((goal - value) * stiffness - speed * damping) * h;
    value += speed * h;
  }
  return [value, speed];
}

export type LetteringSceneProps = Omit<SceneProps, "fallback" | "label"> & {
  /** What screen readers and search read. */
  text: string;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: "h1" | "h2" | "h3" | "h4" | "p";
};

/** A Scene that shows text. Give it a height through `className`. */
export function LetteringScene({ text, as: Heading = "h2", children, className, ...scene }: LetteringSceneProps) {
  return (
    <Scene
      {...scene}
      fallback={
        <span className="display @container flex size-full group-has-[canvas]/scene:hidden items-center justify-center text-center leading-none text-balance text-foreground">
          <span className="text-[clamp(2rem,13cqw,8rem)]">{text}</span>
        </span>
      }
      className={cn("h-[clamp(18rem,38cqi,20rem)] w-full", className)}
    >
      <Heading data-lettering className="display sr-only">
        {text}
      </Heading>
      {children}
    </Scene>
  );
}
