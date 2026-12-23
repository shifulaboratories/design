"use client";
/**
 * ImageDreamer: a picture that forms out of noise like an AI image model draws it. Paint over any part and it dissolves and comes back as something else.
 *
 * Use when: an image generator or editor should show a picture being made, or let people repaint one part of it.
 *
 * Usage:
 * ```tsx
 * <ImageDreamer
 *   alt="A cabin by a lake"
 *   pictures={[
 *     { src: "/lake-summer.webp", name: "Summer" },
 *     { src: "/lake-winter.webp", name: "Snow" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { Scene, createProgram, fullScreenVertex, type SceneSetup } from "@/lib/scene";
import { coverGlsl, loadTextures } from "@/lib/textures";

export type DreamPicture = {
  /** Versions of one scene work best: same place, different season or style. */
  src: string;
  /** What to call it on the brush, like "Snow". */
  name: string;
};

export type ImageDreamerProps = {
  /** Two to four pictures of the same size. The first one appears by itself. */
  pictures: DreamPicture[];
  alt: string;
  /** Seconds from pure noise to a finished picture. */
  seconds?: number;
  /** Denoising steps to count out. */
  steps?: number;
  /** Brush width, as a share of the picture's height. */
  brush?: number;
  className?: string;
};

const COLS = 120;
const ROWS = 80;

const fragment = `
uniform vec2 uSize, uPointer; uniform float uTime, uPicture, uBrush, uOver, uDpr; uniform vec3 uAccent;
uniform sampler2D uNoise, uShare, uA, uB, uC, uD;
out vec4 color;
${coverGlsl}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float soft(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 picture(vec2 uv, vec4 share, float blur) {
  vec2 at = cover(uv, uSize.x / uSize.y, uPicture);
  return (textureLod(uA, at, blur).rgb * share.x + textureLod(uB, at, blur).rgb * share.y
    + textureLod(uC, at, blur).rgb * share.z + textureLod(uD, at, blur).rgb * share.w) / max(dot(share, vec4(1.0)), 0.001);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 uv = px / uSize;
  // A ragged edge, so the brush looks like it bites into the picture.
  float ragged = (soft(px / uDpr / 16.0) - 0.5) * 0.05 + (soft(px / uDpr / 5.0) - 0.5) * 0.02;
  float n = texture(uNoise, uv + ragged).r;
  float tick = floor(uTime * 15.0);
  // Early steps are coarse and swim about. Later ones only sharpen.
  float block = exp2(floor(n * 3.4)) * uDpr;
  vec2 cell = floor(px / block);
  vec2 at = n > 0.01 ? (cell + 0.5) * block / uSize : uv;
  vec2 drift = (vec2(soft(at * 7.0 + tick * 0.21), soft(at * 7.0 - tick * 0.17 + 9.0)) - 0.5) * n * n * 0.16;
  vec3 c = picture(at + drift, texture(uShare, uv), n * n * 7.0);
  vec3 grain = vec3(hash(cell + tick * 7.1), hash(cell + tick * 3.7 + 41.0), hash(cell - tick * 5.3 + 83.0));
  grain = mix(grain, mix(uAccent, vec3(1.0), grain.r * 0.7) * (0.35 + grain.g * 0.75), 0.42);
  c = mix(c, c * 0.35 + grain * 0.85, smoothstep(0.02, 0.95, n));
  // A hot rim where the picture is being remade.
  float rim = smoothstep(0.0, 0.05, n) * smoothstep(0.24, 0.07, n);
  c += uAccent * rim * 0.32;
  // The brush.
  float far = length(px - uPointer) - uBrush;
  c = mix(c, vec3(1.0), uOver * smoothstep(1.6 * uDpr, 0.4 * uDpr, abs(far)));
  c = mix(c, vec3(0.0), uOver * 0.45 * smoothstep(1.6 * uDpr, 0.4 * uDpr, abs(far - 2.0 * uDpr)));
  color = vec4(c, 1.0);
}`;

function createDream(sources: string[], seconds: number, brush: number, tell: (progress: number) => void) {
  const noise = new Float32Array(COLS * ROWS).fill(1);
  /** How much of each picture shows in each cell, and which one it is turning into. */
  const share = new Float32Array(COLS * ROWS * 4);
  const next = new Uint8Array(COLS * ROWS);
  for (let i = 0; i < next.length; i++) share[i * 4] = 1;
  let chosen = Math.min(1, sources.length - 1);
  let touched = false;
  let redraw = () => {};

  /** Turns a round patch back into noise. x and y run from 0 to 1. */
  const smudge = (x: number, y: number, aspect: number, still: boolean) => {
    const r = brush / 2;
    for (let row = 0; row < ROWS; row++)
      for (let col = 0; col < COLS; col++) {
        const far = Math.hypot(((col + 0.5) / COLS - x) * aspect, (row + 0.5) / ROWS - y) / r;
        if (far > 1.12) continue;
        const i = row * COLS + col;
        next[i] = chosen;
        if (still) for (let k = 0; k < 4; k++) share[i * 4 + k] = k === chosen ? 1 : 0;
        else noise[i] = Math.max(noise[i], clamp((1.12 - far) * 4));
      }
  };

  const setup: SceneSetup = (canvas, root, again) => {
    const program = createProgram(canvas, fullScreenVertex, fragment);
    if (!program) return null;
    redraw = again;
    const { gl, set } = program;
    const pictures = loadTextures(gl, sources, () => again());
    const grid = [0, 1].map((unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE4 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, key, value);
      return { texture, bytes: new Uint8Array(COLS * ROWS * 4) };
    });
    ["uA", "uB", "uC", "uD", "uNoise", "uShare"].forEach((name, unit) => gl.uniform1i(gl.getUniformLocation(program.program, name), unit));

    let still = true;
    let last: [number, number] | null = null;
    let told = -1;
    let waited = 0;
    const events = new AbortController();
    const paint = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
      const aspect = box.width / box.height;
      const [fx, fy] = last ?? [x, y];
      // Fill in between, so quick strokes have no gaps.
      const count = Math.max(1, Math.ceil(Math.hypot((x - fx) * aspect, y - fy) / (brush * 0.2)));
      for (let k = 1; k <= count; k++) smudge(fx + ((x - fx) * k) / count, fy + ((y - fy) * k) / count, aspect, still);
      last = [x, y];
      again();
    };
    const listen = <K extends "pointerdown" | "pointermove" | "pointerup" | "pointercancel">(type: K, fn: (e: PointerEvent) => void) =>
      root.addEventListener(type, fn, { signal: events.signal });
    listen("pointerdown", (e) => {
      if (e.button !== 0 || (e.target as Element).closest("button")) return;
      touched = true;
      root.setPointerCapture(e.pointerId);
      last = null;
      paint(e);
    });
    listen("pointermove", (e) => last && paint(e));
    listen("pointerup", () => (last = null));
    listen("pointercancel", () => (last = null));

    return {
      draw(f) {
        still = f.still;
        const first = pictures[0];
        if (!first) return;
        const aspect = f.width / f.height;
        let most = 0;
        for (let i = 0; i < noise.length; i++) {
          noise[i] = f.still ? 0 : Math.max(0, noise[i] - f.dt / seconds);
          most = Math.max(most, noise[i]);
          // The swap happens while it is too noisy to see.
          if (noise[i] > 0.5 || f.still) for (let k = 0; k < 4; k++) share[i * 4 + k] = next[i] === k ? 1 : 0;
          grid[0].bytes[i * 4] = noise[i] * 255;
          for (let k = 0; k < 4; k++) grid[1].bytes[i * 4 + k] = share[i * 4 + k] * 255;
        }
        // Left alone, it shows once what the brush does.
        let ghost: [number, number] | null = null;
        if (!f.still && !touched && most < 0.75) {
          waited += f.dt;
          const u = (waited - 1.1) / 1.7;
          if (u > 0 && u < 1 && pictures[chosen]) {
            ghost = [0.1 + u * 0.8, 0.44 + Math.sin(u * 7.5) * 0.2];
            smudge(...ghost, aspect, false);
          }
          if (u >= 1) touched = true;
        }
        if (Math.round(most * 40) !== told) tell(1 - (told = Math.round(most * 40)) / 40);

        gl.viewport(0, 0, canvas.width, canvas.height);
        pictures.forEach((p, unit) => {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, (p ?? first).texture);
        });
        for (let unit = pictures.length; unit < 4; unit++) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, first.texture);
        }
        grid.forEach((g, unit) => {
          gl.activeTexture(gl.TEXTURE4 + unit);
          gl.bindTexture(gl.TEXTURE_2D, g.texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, g.bytes);
        });
        set("uSize", [canvas.width, canvas.height]);
        set("uPointer", ghost ? [ghost[0] * canvas.width, ghost[1] * canvas.height] : [f.pointer.x * f.dpr, f.pointer.y * f.dpr]);
        set("uBrush", (brush / 2) * canvas.height);
        set("uOver", ghost ? 1 : f.pointer.over);
        set("uTime", f.time % 600);
        set("uDpr", f.dpr);
        set("uPicture", first.aspect);
        set("uAccent", f.colors.accent.rgb);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose() {
        events.abort();
        program.dispose();
      },
    };
  };
  return {
    setup,
    pick(i: number) {
      chosen = i;
      touched = true;
    },
    /** Dreams the whole picture again as the chosen one. */
    all() {
      touched = true;
      noise.fill(1);
      next.fill(chosen);
      redraw();
    },
  };
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ImageDreamer({ pictures, alt, seconds = 2.8, steps = 24, brush = 0.34, className }: ImageDreamerProps) {
  const start = Math.min(1, pictures.length - 1);
  const [chosen, setChosen] = React.useState(start);
  const [progress, setProgress] = React.useState(1);
  const sources = pictures.map((p) => p.src).join("|");
  const dream = React.useMemo(() => createDream(sources.split("|"), seconds, brush, setProgress), [sources, seconds, brush]);
  const busy = progress < 1;

  return (
    <figure className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <Scene
        setup={dream.setup}
        maxDpr={1.5}
        label={`${alt}. Drag over it to repaint a part.`}
        className="aspect-[4/3] w-full cursor-crosshair touch-pan-y select-none @lg:aspect-[3/2]"
        // eslint-disable-next-line @next/next/no-img-element -- a plain img keeps this file portable
        fallback={<img src={pictures[0].src} alt="" className="size-full object-cover" />}
      >
        <p className="pointer-events-none absolute top-3 left-3 rounded-[calc(var(--radius)*0.7)] bg-surface px-2.5 py-1 text-xs font-medium tabular-nums shadow-ui">
          {busy ? `Step ${Math.max(1, Math.ceil(progress * steps))} of ${steps}` : "Drag to repaint a part"}
        </p>
      </Scene>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Paint with" className="flex flex-wrap gap-2">
          {pictures.map((p, i) => (
            <label
              key={p.src}
              className={cn(
                "relative flex h-10 cursor-pointer items-center gap-2 rounded-control border bg-surface py-1 pr-3.5 pl-1.5 text-sm font-medium transition-colors motion-reduce:transition-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
                chosen === i ? "border-accent" : "border-border text-muted hover:text-foreground",
              )}
            >
              <input
                type="radio"
                name={`dream-${sources}`}
                checked={chosen === i}
                onChange={() => {
                  setChosen(i);
                  dream.pick(i);
                }}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
              {/* eslint-disable-next-line @next/next/no-img-element -- a plain img keeps this file portable */}
              <img src={p.src} alt="" className="size-7 rounded-[calc(var(--control-radius)*0.8)] object-cover" />
              {p.name}
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={dream.all}
          className={cn("inline-flex h-10 cursor-pointer items-center gap-2 rounded-control bg-primary px-4 text-sm font-medium whitespace-nowrap text-primary-foreground transition-opacity motion-reduce:transition-none hover:opacity-90", ring)}
        >
          <Sparkles aria-hidden className="size-4" />
          Dream it all
        </button>
      </figcaption>
    </figure>
  );
}
