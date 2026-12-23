"use client";
/**
 * FoggyWindow: your picture seen through a cold, steamed-up window. Wipe the glass with a finger to see
 * out, watch water gather and run down, and leave a message drawn in the fog.
 *
 * Use when: a hero, invitation or travel page should make people wipe the screen to see the picture.
 *
 * Usage:
 * ```tsx
 * <FoggyWindow src="/photos/harbour.jpg" alt="Harbour at dusk" message="Stay in" rain={0.6}>
 *   <a href="/book">Book a cabin</a>
 * </FoggyWindow>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, seeded, type SceneSetup } from "@/lib/scene";
import { canDrawFloat, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";
import { drawOutline, sketch } from "@/lib/shapes";
import { coverGlsl, imageTexture, loadImage } from "@/lib/textures";

export type FoggyWindowProps = {
  src: string;
  alt: string;
  /** Written in the fog, as if with a finger. One or two short words. */
  message?: string;
  /** How hard it rains, 0 to 1. */
  rain?: number;
  /** How thick the fog is, 0 to 1. */
  fog?: number;
  /** Seconds until a wiped patch has steamed up again. */
  refog?: number;
  /** Content along the bottom of the window. The fog keeps the picture behind it calm. */
  children?: React.ReactNode;
  className?: string;
};

/** The most drops at once. */
const MOST = 420;

const blur = `
uniform sampler2D uA; uniform vec2 uStride; uniform float uShape, uFirst;
${coverGlsl}
void main() {
  vec2 uv = gl_FragCoord.xy * uSize;
  if (uFirst > 0.5) uv = cover(vec2(uv.x, 1.0 - uv.y), uDpr, uShape);
  vec3 sum = vec3(0.0); float all = 0.0;
  for (float i = -6.0; i <= 6.0; i++) { float w = exp(-i * i / 14.0); sum += texture(uA, uv + uStride * i).rgb * w; all += w; }
  color = vec4(sum / all, 1.0);
}`;

/** Clear glass is 1 and fog is 0. Wiping adds, time takes away. */
const wipe = `
uniform sampler2D uA, uWritten; uniform vec4 uLine; uniform float uWide, uFade, uWrite;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize, k = vec2(uDpr, 1.0);
  float clear = max(0.0, texture(uA, uv).r - uFade);
  vec2 p = (uv - uLine.xy) * k, d = (uLine.zw - uLine.xy) * k;
  p -= d * clamp(dot(p, d) / max(dot(d, d), 1e-8), 0.0, 1.0);
  // A fingertip leaves a streaky edge.
  float streak = noise(uv * k * vec2(60.0, 90.0)) * 0.25;
  clear = max(clear, smoothstep(uWide, uWide * 0.62, length(p) * (0.9 + streak)));
  float written = texture(uWritten, vec2(uv.x, 1.0 - uv.y)).a * uWrite;
  color = vec4(max(clear, written * 0.94), 0.0, 0.0, 1.0);
}`;

const dropVertex = `
layout(location = 0) in vec4 aDrop; // x, y, radius, stretch; in heights
uniform float uAspect, uGrow;
out vec2 vAt; out float vSize;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vAt = corner; vSize = aDrop.z;
  vec2 at = aDrop.xy + corner * vec2(aDrop.z, aDrop.z * aDrop.w) * uGrow;
  at.y += (aDrop.w - 1.0) * aDrop.z * 0.7;
  gl_Position = vec4(at / vec2(uAspect, 1.0) * 2.0 - 1.0, 0.0, 1.0);
}`;
/** Each drop writes how it bends light, and its thickness. */
const dropLens = `
in vec2 vAt; in float vSize; out vec4 color;
void main() {
  // Heavier at the bottom, like a drop held up by the glass.
  vec2 p = vAt * vec2(1.0 + 0.22 * vAt.y, 1.0);
  float r = length(p);
  if (r > 1.0) discard;
  float h = sqrt(1.0 - r * r);
  color = vec4(p * 0.5 + 0.5, h, smoothstep(1.0, 0.86, r));
}`;
const dropWipe = `
in vec2 vAt; in float vSize; out vec4 color;
void main() { color = vec4(smoothstep(1.0, 0.7, length(vAt)) * smoothstep(0.003, 0.008, vSize), 0.0, 0.0, 1.0); }`;

const glass = `
uniform sampler2D uPicture, uSoft, uClear, uDrops; uniform float uShape, uFog;
${coverGlsl}
vec3 view(vec2 uv) { return texture(uPicture, cover(vec2(uv.x, 1.0 - uv.y), uSize.x / uSize.y, uShape)).rgb; }
/** The tiny beads that fog is made of, and the larger ones left on wiped glass. */
vec3 beads(vec2 at, float cell, float chance) {
  vec2 id = floor(at / cell), f = fract(at / cell) - 0.5;
  vec2 r = hash2(id + cell);
  if (hash(id * 1.7 + cell) > chance) return vec3(0.0);
  vec2 p = f - (r - 0.5) * 0.5;
  p *= 1.0 + 0.25 * vec2(sin(p.y * 9.0 + r.x * 20.0), cos(p.x * 9.0));
  float size = 0.12 + 0.2 * r.y, d = length(p) / size;
  return d < 1.0 ? vec3(p / size, sqrt(1.0 - d * d)) : vec3(0.0);
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, uv = at / uSize;
  float clear = texture(uClear, uv).r;
  float fine = noise(at * 0.9) * 0.5 + noise(at * 2.3) * 0.5;
  float open = smoothstep(0.12, 0.62, clear + (fine - 0.5) * 0.16);
  vec3 sharp = view(uv), soft = texture(uSoft, uv).rgb;
  // Fog scatters light: paler, flatter, and brighter where the scene behind it is bright.
  float lum = dot(soft, vec3(0.3, 0.59, 0.11));
  float patchy = fbm(at * 0.006 + 2.0);
  vec3 steam = mix(soft, mix(vec3(lum), vec3(0.86, 0.9, 0.94), 0.55), 0.24 + uFog * 0.2 + patchy * 0.1);
  steam *= 0.985 + fine * 0.05;
  steam = mix(mix(sharp, soft, 0.5 + uFog * 0.5), steam, 0.35 + uFog * 0.65);
  vec3 c = mix(steam, sharp * 0.94, open);
  // Water pushed aside by the finger sits along the edge of the stroke.
  float rim = smoothstep(0.1, 0.35, clear) * smoothstep(0.75, 0.45, clear);
  c = mix(c, c * 1.12 + 0.03, rim * 0.6);
  vec3 bead = beads(at, 5.0, 0.55 * (1.0 - open) * uFog);
  if (bead.z == 0.0) bead = beads(at + 7.0, 13.0, 0.18 + 0.25 * rim + 0.1 * open);
  vec4 drop = texture(uDrops, uv);
  vec3 lens = bead;
  float solid = bead.z > 0.0 ? 0.8 * smoothstep(0.0, 0.3, bead.z) : 0.0, large = 0.0;
  if (drop.a > 0.02) { lens = vec3((drop.xy / drop.a - 0.5) * 2.0, drop.z / drop.a); solid = smoothstep(0.02, 0.5, drop.a); large = 1.0; }
  if (solid > 0.0) {
    // A drop is a tiny wide-angle lens, so it shows the whole view upside down.
    vec2 through = uv - lens.xy * mix(0.05, 0.3, large) * (1.25 - lens.z * 0.5);
    vec3 seen = mix(view(clamp(through, 0.01, 0.99)), texture(uSoft, clamp(through, 0.01, 0.99)).rgb, 0.35);
    float edge = 1.0 - lens.z;
    seen *= 1.0 - 0.6 * pow(edge, 3.0) - 0.22 * smoothstep(0.0, 0.9, lens.y);
    seen += 0.22 * smoothstep(0.1, 0.9, -lens.y) * edge;
    // The window behind you, caught in the top corner of the drop.
    vec2 g = lens.xy - vec2(-0.36, 0.42);
    seen += (0.85 * smoothstep(0.24, 0.1, length(g * vec2(1.0, 1.4)))) * mix(0.35, 1.0, large);
    c = mix(c, seen, solid);
  }
  // Cooler and darker towards the frame.
  vec2 v = uv - 0.5;
  c *= 1.0 - dot(v, v) * 0.42;
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

type Drop = { x: number; y: number; size: number; long: number; speed: number; hold: number; trail: number };

const pane =
  (src: string, message: string, rain: number, fog: number, refog: number): SceneSetup =>
  (canvas, root, redraw) => {
    const soften = createPass(canvas, shaderInputs + blur);
    const wiper = createPass(canvas, shaderInputs + wipe);
    const lens = createPass(canvas, dropLens, dropVertex);
    const trail = createPass(canvas, dropWipe, dropVertex);
    const show = createPass(canvas, shaderInputs + glass);
    if (!soften || !wiper || !lens || !trail || !show || !canDrawFloat(show.gl)) return null;
    const { gl } = show;
    const written = gl.createTexture();
    const data = new Float32Array(MOST * 4);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);

    let picture: WebGLTexture | null = null;
    /** Seconds of fog still to be added. */
    let misted = 0;
    let shape = 1;
    let soft: Target[] = [];
    let clear: Target[] = [];
    let water: Target | null = null;
    let built = "";
    let random = seeded(11);
    let drops: Drop[] = [];
    let hand: number[] | null = null;
    let wrote = 0;
    let down = false;
    loadImage(src).then((image) => {
      if (gl.isContextLost()) return;
      picture = imageTexture(gl, image);
      shape = image.naturalWidth / image.naturalHeight;
      built = "";
      root.dataset.painted = "";
      redraw();
    }, () => {});

    const add = (x: number, y: number, size: number) => {
      if (drops.length < MOST) drops.push({ x, y, size, long: 1 + random() * 0.15, speed: 0, hold: random() * 5, trail: 0 });
    };

    const build = (width: number, height: number, font: string) => {
      [...soft, ...clear, ...(water ? [water] : [])].forEach((t) => freeTarget(gl, t));
      const aspect = width / height;
      const make = (tall: number) => createTarget(gl, Math.max(1, Math.round(tall * aspect)), tall);
      soft = [make(150), make(150)];
      clear = [make(Math.min(480, Math.round(height))), make(Math.min(480, Math.round(height)))];
      water = make(Math.round(Math.min(height * 1.5, 900)));
      gl.disable(gl.BLEND);
      const cell = 1 / 150;
      for (let i = 0; i < 6; i++) {
        soften.use(
          soft[1],
          { uSize: [1 / soft[0].width, cell], uDpr: aspect, uShape: shape, uFirst: i ? 0 : 1, uStride: i % 2 ? [0, cell * (1 + i * 0.25)] : [(cell / aspect) * (1 + i * 0.25), 0] },
          { uA: i ? soft[0].texture : picture! },
        );
        soften.fill();
        soft.reverse();
      }
      // The message, thickened to the width of a fingertip.
      const ctx = sketch(clear[0].width, clear[0].height);
      if (message) drawOutline(ctx, { text: message }, font, aspect > 1.4 ? 0.58 : 0.76, 500);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, written);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      wrote = 0;
      random = seeded(11);
      drops = [];
      for (let i = 0; i < (30 + 150 * rain) * Math.min(1.4, aspect); i++) add(random() * aspect, random(), 0.003 + random() ** 4 * 0.017);
    };

    const move = (dt: number, aspect: number) => {
      if (random() < dt * 22 * rain) add(random() * aspect, random() * 1.05, 0.003 + random() ** 3 * 0.015);
      for (const d of drops) {
        // Small drops cling. Big ones give way, slip, catch and slip again.
        if (d.size > 0.0142 || d.speed > 0) {
          d.hold -= dt;
          if (d.hold < 0) {
            d.hold = d.speed > 0.02 && random() < 0.4 ? 0.3 + random() * 1.5 : 0.2 + random() * 0.6;
            d.speed = d.hold > 0.8 ? 0 : 0.05 + random() * 0.3 * (d.size / 0.016);
          }
        }
        if (d.speed > 0) {
          d.y -= d.speed * dt;
          d.x += Math.sin(d.y * 46 + d.size * 4000) * d.speed * dt * 0.09;
          d.trail += d.speed * dt;
          d.size -= d.speed * dt * 0.0045;
          if (d.trail > 0.035 && random() < 0.3) {
            d.trail = 0;
            add(d.x + (random() - 0.5) * 0.004, d.y + d.size * 2.4, 0.0022 + random() * 0.0034);
          }
          if (d.size < 0.006) d.speed = 0;
        }
        d.long += (1 + Math.min(1.1, d.speed * 4.5) - d.long) * Math.min(1, dt * 7);
      }
      // A running drop swallows the ones it meets.
      for (const d of drops)
        if (d.speed > 0)
          for (const o of drops)
            if (o !== d && o.size > 0 && o.size <= d.size && Math.abs(o.x - d.x) < d.size + o.size * 0.4 && d.y - o.y < d.size * 1.5 && d.y - o.y > -d.size * 0.6) {
              d.size = Math.min(0.026, Math.cbrt(d.size ** 3 + o.size ** 3));
              o.size = 0;
            }
      drops = drops.filter((d) => d.size > 0 && d.y > -0.05);
    };

    const drawDrops = (pass: NonNullable<typeof lens>, into: Target, aspect: number, grow: number) => {
      pass.use(into, { uAspect: aspect, uGrow: grow });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, drops.length);
    };

    const events = new AbortController();
    root.addEventListener("pointerdown", () => void (down = true), { signal: events.signal });
    window.addEventListener("pointerup", () => void (down = false), { signal: events.signal });

    return {
      draw(f) {
        if (!picture) return;
        const aspect = f.width / f.height;
        const next = `${Math.round(f.width / 16)}x${Math.round(f.height / 16)} ${f.font} ${document.fonts?.status}`;
        const fresh = next !== built;
        if (fresh) {
          built = next;
          build(f.width, f.height, f.font);
        }
        const step = (dt: number, line: number[], wide: number, fogs = true) => {
          move(dt, aspect);
          gl.disable(gl.BLEND);
          wrote += dt;
          misted += dt;
          if (fogs) {
            wiper.use(
              clear[1],
              { uSize: [clear[1].width, clear[1].height], uDpr: aspect, uLine: line, uWide: wide, uFade: misted / refog, uWrite: Math.min(1, wrote * 0.8) },
              { uA: clear[0].texture, uWritten: written },
            );
            wiper.fill();
            clear.reverse();
            misted = 0;
          }
          drops.forEach((d, i) => data.set([d.x, d.y, d.size, d.long], i * 4));
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, drops.length * 4);
          gl.enable(gl.BLEND);
          gl.blendEquation(gl.MAX);
          drawDrops(trail, clear[0], aspect, 0.72);
          gl.blendEquation(gl.FUNC_ADD);
        };
        const nobody = [-9, -9, -9, -9];
        // Let some water run before anyone looks. The fog creeps back slowly, so it only needs a few of the steps.
        if (fresh) for (let i = 0; i < 130; i++) step(1 / 24, nobody, 0.001, i % 13 === 12);
        if (f.dt) {
          const at = [f.pointer.x / f.width, 1 - f.pointer.y / f.height];
          const on = f.pointer.inside && (hand !== null || f.pointer.over > 0.02);
          const from = hand ?? at;
          const far = Math.hypot((at[0] - from[0]) * aspect, at[1] - from[1]);
          step(f.dt, on && far > 0.0004 ? [...from, ...at] : nobody, down ? 0.085 : 0.06);
          // Wiped water collects under the hand, then runs.
          if (on && random() < far * 9) add(at[0] * aspect + (random() - 0.5) * 0.05, at[1] - 0.035, 0.008 + random() * 0.011);
          hand = f.pointer.inside ? at : null;
        }
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindFramebuffer(gl.FRAMEBUFFER, water!.frame);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        drawDrops(lens, water!, aspect, 1);
        gl.disable(gl.BLEND);
        show.use(null, { uSize: [f.width, f.height], uDpr: f.dpr, uShape: shape, uFog: fog }, { uPicture: picture, uSoft: soft[0].texture, uClear: clear[0].texture, uDrops: water!.texture });
        show.fill();
      },
      dispose() {
        events.abort();
        delete root.dataset.painted;
        show.dispose();
      },
    };
  };

export function FoggyWindow({ src, alt, message = "", rain = 0.6, fog = 0.7, refog = 14, children, className }: FoggyWindowProps) {
  const setup = React.useMemo(() => pane(src, message, rain, fog, refog), [src, message, rain, fog, refog]);
  return (
    <Scene setup={setup} maxDpr={1.75} className={cn("grid min-h-[30rem] w-full touch-pan-y bg-surface-2", className)}>
      <style href="sd-foggy-window" precedence="default">{`[data-painted] > .sd-foggy-picture { opacity: 0; }`}</style>
      {/* The real picture, for screen readers and browsers without WebGL. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={message ? `${alt}. Written in the fog on the glass: ${message}` : alt} crossOrigin="anonymous" draggable={false} className="sd-foggy-picture pointer-events-none absolute inset-0 size-full object-cover" />
      {children && <div className="pointer-events-none relative self-end p-5 *:pointer-events-auto">{children}</div>}
    </Scene>
  );
}
