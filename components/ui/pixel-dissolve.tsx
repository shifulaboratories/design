"use client";
/**
 * PixelDissolve: a picture bursts into hundreds of 3D blocks that turn over in the air and land as the next picture.
 *
 * Use when: showing a before and after, a product in several versions, or a short set of pictures where each change should be an event.
 *
 * Usage:
 * ```tsx
 * <PixelDissolve
 *   label="Rebrand"
 *   images={[
 *     { src: "/before.jpg", alt: "The old shop front", title: "Before" },
 *     { src: "/after.jpg", alt: "The new shop front", title: "After" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, type SceneSetup } from "@/lib/scene";
import { coverGlsl, loadTextures } from "@/lib/textures";

export type PixelDissolveImage = {
  src: string;
  /** What the picture shows. */
  alt: string;
  /** Short name under the picture. */
  title?: string;
};

export type PixelDissolveProps = {
  /** Name of the set for screen readers. */
  label: string;
  images: PixelDissolveImage[];
  /** Size of a block, in pixels. */
  block?: number;
  /** Seconds a change takes. */
  duration?: number;
  /** Seconds between changes by itself. 0 waits for a click. */
  interval?: number;
  /** Width divided by height of the picture. */
  ratio?: number;
  className?: string;
};

/** Room around the picture for blocks to fly in, as a share of its size. */
const ROOM = 0.17;

const vertex = `
uniform vec2 uView, uSize, uGrid, uOrigin; uniform float uT, uDepth;
out vec2 vUv; out float vLight; flat out float vSide;
vec3 hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
vec3 turnX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
vec3 turnY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
void main() {
  int face = gl_VertexID / 6, corner = gl_VertexID % 6;
  vec2 q = vec2(corner == 1 || corner == 2 || corner == 4, corner == 2 || corner == 4 || corner == 5) * 2.0 - 1.0;
  vec3 p, n;
  if (face == 0) { p = vec3(q, 1.0); n = vec3(0.0, 0.0, 1.0); }
  else if (face == 1) { p = vec3(-q.x, q.y, -1.0); n = vec3(0.0, 0.0, -1.0); }
  else if (face == 2) { p = vec3(1.0, q.y, -q.x); n = vec3(1.0, 0.0, 0.0); }
  else if (face == 3) { p = vec3(-1.0, q.y, q.x); n = vec3(-1.0, 0.0, 0.0); }
  else if (face == 4) { p = vec3(q.x, 1.0, -q.y); n = vec3(0.0, 1.0, 0.0); }
  else { p = vec3(q.x, -1.0, q.y); n = vec3(0.0, -1.0, 0.0); }

  vec2 cell = vec2(gl_InstanceID % int(uGrid.x), gl_InstanceID / int(uGrid.x));
  vec2 middle = (cell + 0.5) / uGrid;
  vec3 random = hash(cell + 1.7);
  vec2 away = (middle - uOrigin) * vec2(uSize.x / uSize.y, 1.0);
  float order = mix(min(length(away) / 1.25, 1.0), random.x, 0.28);
  float t = clamp((uT - order * 0.52) / 0.48, 0.0, 1.0);
  float turn = t * t * (3.0 - 2.0 * t), up = sin(turn * 3.14159265);

  vec3 size = vec3(uSize / uGrid * 0.5, uDepth);
  // Blocks overlap by a hair as they settle, so no gaps show between them.
  if (uDepth > 0.0) size.xy += 0.4 * (1.0 - up);
  p *= size * (1.0 - 0.3 * up);
  float spin = turn * 3.14159265 * (random.y > 0.62 ? 3.0 : 1.0), tip = up * (random.z - 0.5) * 2.6;
  p = turnX(turnY(p, spin), tip);
  n = turnX(turnY(n, spin), tip);
  vec2 out2 = normalize(away + 0.0001) * 0.05 + (random.xy - 0.5) * 0.2;
  p.xy += (middle - 0.5) * vec2(1.0, -1.0) * uSize + vec2(out2.x, -out2.y) * up * uSize.y;
  p.z += up * (0.08 + random.z * 0.5) * uSize.y - size.z;

  float far = 2.2 * uSize.y, near = far / (far - p.z);
  gl_Position = vec4(p.xy * near * 2.0 / uView, clamp(-p.z / (uSize.y * 2.0), -0.99, 0.99), 1.0);
  vUv = middle + (face < 2 ? vec2(q.x, -q.y) * 0.5 / uGrid : vec2(0.0));
  vSide = face == 0 ? 0.0 : face == 1 ? 1.0 : t < 0.5 ? 0.0 : 1.0;
  float lit = 0.42 + 0.85 * max(dot(n, normalize(vec3(-0.5, 0.75, 0.6))), 0.0);
  vLight = face < 2 ? mix(1.0, lit, min(1.0, up * 2.0)) : lit * 0.8;
}`;

const fragment = `
uniform sampler2D uFrom, uTo; uniform vec2 uShape; uniform float uBox;
in vec2 vUv; in float vLight; flat in float vSide; out vec4 color;
${coverGlsl}
void main() {
  vec3 c = vSide < 0.5 ? texture(uFrom, cover(vUv, uBox, uShape.x)).rgb : texture(uTo, cover(vUv, uBox, uShape.y)).rgb;
  color = vec4(min(c * vLight, 1.0), 1.0);
}`;

function createBlocks(sources: string[], block: number, duration: number, ratio: number) {
  let target = 0;
  let stay = 0;
  let onDone = () => {};
  let redraw = () => {};
  /** Where the burst starts, from 0 to 1 across the picture. */
  let origin = [0.5, 0.5];

  /** The picture's box inside the canvas, in CSS pixels. */
  const fit = (width: number, height: number) => {
    const h = Math.min(height / (1 + ROOM * 2), width / (1 + ROOM * 2) / ratio);
    return [h * ratio, h];
  };

  const setup: SceneSetup = (canvas, root, again) => {
    const p = createProgram(canvas, vertex, fragment);
    if (!p) return null;
    const { gl, set } = p;
    redraw = again;
    let shown = target;
    let next = target;
    let t = 0;
    let age = 0;
    let drawn = "";
    const pictures = loadTextures(gl, sources, () => {
      if (pictures[shown]) root.dataset.painted = "";
      again();
    });
    gl.uniform1i(gl.getUniformLocation(p.program, "uTo"), 1);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);

    return {
      draw(f) {
        if (f.still) {
          if (pictures[target]) shown = next = target;
          t = age = 0;
        } else if (next !== shown) {
          t = Math.min(1, t + (f.dt / duration) * (next === target ? 1 : 3));
          if (t === 1) {
            shown = next;
            t = 0;
          }
        }
        if (next === shown && target !== shown && pictures[target]) {
          next = target;
          age = 0;
        }
        const from = pictures[shown];
        const to = pictures[next] ?? from;
        if (!from || !to) return;
        if (stay && next === shown) {
          age += f.dt;
          if (age >= stay) {
            age = 0;
            origin = [0.5, 0.5];
            onDone();
          }
        }
        const state = [shown, next, t, canvas.width, canvas.height].join();
        if (state === drawn) return;
        drawn = state;

        const [w, h] = fit(f.width, f.height);
        const resting = shown === next;
        const size = Math.max(block, Math.sqrt((w * h) / 5000));
        // At rest the whole picture is one flat block, so there are no seams.
        const grid = resting ? [1, 1] : [Math.max(1, Math.round(w / size)), Math.max(1, Math.round(h / size))];
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, from.texture);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, to.texture);
        set("uView", [f.width, f.height]);
        set("uSize", [w, h]);
        set("uGrid", grid);
        set("uOrigin", origin);
        set("uDepth", resting ? 0 : w / grid[0] / 2);
        set("uT", t);
        set("uShape", [from.aspect, to.aspect]);
        set("uBox", w / h);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, grid[0] * grid[1]);
      },
      dispose() {
        delete root.dataset.painted;
        p.dispose();
      },
    };
  };
  return {
    setup,
    show(index: number) {
      target = index;
      redraw();
    },
    /** Start the next burst from a point on the page. */
    from(x: number, y: number, box: DOMRect) {
      const [w, h] = fit(box.width, box.height);
      origin = [(x - box.left - (box.width - w) / 2) / w, (y - box.top - (box.height - h) / 2) / h];
    },
    centre() {
      origin = [0.5, 0.5];
    },
    autoplay(seconds: number, done: () => void) {
      stay = seconds;
      onDone = done;
    },
  };
}

export function PixelDissolve({ label, images, block = 20, duration = 1.7, interval = 0, ratio = 4 / 3, className }: PixelDissolveProps) {
  const [index, setIndex] = React.useState(0);
  const count = images.length;
  const sources = images.map((i) => i.src).join("\n");
  const blocks = React.useMemo(() => createBlocks(sources.split("\n"), block, duration, ratio), [sources, block, duration, ratio]);
  const image = images[Math.min(index, count - 1)];

  React.useEffect(() => blocks.show(index), [blocks, index]);
  React.useEffect(() => blocks.autoplay(interval, () => setIndex((i) => (i + 1) % count)), [blocks, interval, count]);

  if (!image) return null;
  const go = (step: number) => {
    blocks.centre();
    setIndex((index + step + count) % count);
  };
  const button =
    "grid size-9 cursor-pointer place-items-center rounded-control border border-border bg-surface text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";
  return (
    <section aria-label={label} className={cn("w-full", className)}>
      <style href="sd-pixel-dissolve" precedence="default">{`[data-painted] > .sd-dissolve-picture { opacity: 0; }`}</style>
      {/* The buttons below do the same for keyboards and screen readers. */}
      <div
        style={{ aspectRatio: ratio }}
        className="cursor-pointer"
        onClick={(e) => {
          if (e.target instanceof Element && e.target.closest("button")) return;
          blocks.from(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
          setIndex((index + 1) % count);
        }}
      >
        <Scene setup={blocks.setup} pauseButton={interval > 0} className="grid size-full place-items-center rounded-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.src}
            alt={image.alt}
            crossOrigin="anonymous"
            draggable={false}
            style={{ width: `${100 / (1 + ROOM * 2)}%`, height: `${100 / (1 + ROOM * 2)}%` }}
            className="sd-dissolve-picture object-cover"
          />
        </Scene>
      </div>
      <div className="flex items-center justify-center gap-4">
        <button type="button" onClick={() => go(-1)} aria-label="Previous picture" className={button}>
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path d="M10 3.5 5.5 8l4.5 4.5" />
          </svg>
        </button>
        <p aria-live={interval ? "off" : "polite"} className="min-w-32 text-center text-sm">
          {image.title} <span className="text-muted tabular-nums">{index + 1} of {count}</span>
        </p>
        <button type="button" onClick={() => go(1)} aria-label="Next picture" className={button}>
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>
        </button>
      </div>
    </section>
  );
}
