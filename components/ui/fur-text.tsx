"use client";
/**
 * FurText: a headline covered in soft fur. Wind runs through it, the cursor combs it, and the strands
 * slowly stand back up.
 *
 * Use when: a playful brand wants one word people can't help touching, like a hero, a 404 or a toy shop.
 *
 * Usage:
 * ```tsx
 * <FurText text="Pet me" />
 * ```
 */
import * as React from "react";
import { createFitter, distances, fieldTexture, LetteringScene, maskOf, sampler, smooth, type LetteringSceneProps, type Layout } from "@/lib/lettering";
import { seeded, type SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";

export type FurTextProps = {
  /** One to four short words. */
  text: string;
  coat?: "accent" | "foreground" | "calico";
  /** Strand length, 1 is normal. */
  length?: number;
  /** Strength of the wind, 0 for still air. */
  wind?: number;
  /** Most strands to draw. Fewer is lighter on phones. */
  maxStrands?: number;
  /** Heading level, or a paragraph when it isn't a heading. */
  as?: LetteringSceneProps["as"];
  className?: string;
};

const JOINTS = 6;
/** Cells of the comb field, which remembers which way the fur was stroked. */
const COLS = 96, ROWS = 40;

const vertex = `
layout(location = 0) in vec4 aRoot;
layout(location = 1) in vec4 aLook;
uniform vec2 uSize; uniform float uTime, uLong, uWide, uWind; uniform sampler2D uComb;
out vec3 vLook; out float vUp, vSide, vLit;
void main() {
  float t = float(gl_VertexID >> 1) / ${JOINTS - 1}.0, side = float(gl_VertexID & 1) * 2.0 - 1.0;
  vec2 root = aRoot.xy, lie = aRoot.zw;
  float seed = aLook.x;
  vec2 comb = texture(uComb, root / uSize).xy;
  // Gusts cross from left to right.
  float gust = sin(root.x * 0.012 - uTime * 1.7 + sin(root.y * 0.02 + uTime * 0.6)) * 0.5 + 0.5;
  gust = gust * gust * 0.75 + 0.18 * sin(uTime * 3.1 + seed * 40.0);
  vec2 dir = lie + vec2(gust * 0.62, -gust * 0.12) * uWind + comb * 2.6;
  dir += (vec2(fract(seed * 91.7), fract(seed * 47.3)) - 0.5) * 0.5;
  // Pressed flat when stroked: the strand turns, it doesn't stretch.
  float strong = length(dir);
  dir = dir / max(strong, 0.001) * min(strong, 1.12);
  float len = uLong * aLook.y;
  vec2 curl = vec2(-dir.y, dir.x) * (fract(seed * 13.1) - 0.5) * 0.5;
  // Rises from the skin, then falls over in the direction it lies.
  vec2 at = root + (vec2(0.0, -0.3) * t * (1.0 - t) + dir * (0.35 * t + 0.65 * t * t) + curl * t * t) * len;
  vec2 along = vec2(0.0, -0.3) * (1.0 - 2.0 * t) + dir * (0.35 + 1.3 * t) + curl * 2.0 * t;
  vec2 across = normalize(vec2(-along.y, along.x) + 1e-4);
  at += across * side * uWide * (1.0 - t * 0.86) * 0.5;
  vLook = aLook.xzw; vUp = t; vSide = side;
  // Hair shines where it runs across the light.
  vLit = 1.0 - abs(dot(normalize(along), normalize(vec2(0.35, -1.0))));
  gl_Position = vec4(at.x / uSize.x * 2.0 - 1.0, 1.0 - at.y / uSize.y * 2.0, 0.0, 1.0);
}`;

const fragment = `
in vec3 vLook; in float vUp, vSide, vLit;
uniform vec3 uCoat; uniform float uCalico;
void main() {
  vec3 coat = uCoat;
  if (uCalico > 0.5) coat = vLook.z < 0.4 ? vec3(0.96, 0.92, 0.86) : vLook.z < 0.72 ? mix(uAccent, vec3(0.95, 0.6, 0.3), 0.35) : vec3(0.2, 0.15, 0.13);
  float grey = dot(coat, vec3(0.3, 0.59, 0.11));
  vec3 root = coat * mix(0.5, 0.62, grey), tip = mix(coat, vec3(1.0, 0.97, 0.92), 0.42);
  vec3 c = mix(root, coat, smoothstep(0.0, 0.5, vUp));
  c = mix(c, tip, smoothstep(0.55, 1.0, vUp) * (0.45 + 0.55 * fract(vLook.x * 7.7)));
  c += (coat * 0.4 + 0.2) * pow(vLit, 3.0) * smoothstep(0.2, 0.6, vUp) * (1.0 - vUp) * 1.6;
  // vLook.y is how close the root is to the edge of the letter: rounder there.
  c *= (0.86 + 0.24 * fract(vLook.x * 31.0)) * (0.8 + 0.2 * vLook.y);
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

/** The skin under the fur, so no background shows between strands. */
const skin = `
uniform sampler2D uSkin; uniform vec3 uCoat; uniform float uCalico, uEm;
void main() {
  vec2 uv = gl_FragCoord.xy / uDpr / uSize;
  float d = texture(uSkin, vec2(uv.x, 1.0 - uv.y)).r;
  float a = smoothstep(0.5, -uEm * 0.012, d);
  vec3 c = mix(uCoat, vec3(0.45, 0.34, 0.27), uCalico);
  color = vec4(c * 0.62 * a, a);
}`;

const coatOf =
  (text: string, coat: string, length: number, wind: number, most: number): SceneSetup =>
  (canvas, root) => {
    const pass = createPass(canvas, shaderInputs + fragment, vertex);
    if (!pass) return null;
    const under = createPass(canvas, shaderInputs + skin)!;
    const { gl } = pass;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let skinTexture: WebGLTexture | null = null;
    const fit = createFitter(root, { weight: 800, tracking: 0.05, fill: [0.84, 0.66], leading: 1.04 });
    const strands = gl.createBuffer();
    const layoutOf = gl.createVertexArray();
    gl.bindVertexArray(layoutOf);
    gl.bindBuffer(gl.ARRAY_BUFFER, strands);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    const combTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, combTexture);
    smooth(gl);
    const comb = new Float32Array(COLS * ROWS * 2);
    const last = { x: 0, y: 0, on: false };
    let layout: Layout | null = null;
    let count = 0;
    let step = 3;

    const grow = (next: Layout, width: number, height: number) => {
      const random = seeded(11);
      const mask = maskOf(next, { x: 0, y: 0, width, height }, 1);
      const field = distances(mask);
      gl.deleteTexture(skinTexture);
      skinTexture = fieldTexture(gl, mask.width, mask.height, field);
      const depth = sampler(field, mask);
      const ink = field.reduce((n, d) => n + (d < 0 ? 1 : 0), 0);
      step = Math.max(1.1, Math.sqrt(ink / most));
      const rows: number[][] = [];
      for (let y = height - step / 2; y > 0; y -= step)
        for (let x = step / 2; x < width; x += step) {
          const px = x + (random() - 0.5) * step, py = y + (random() - 0.5) * step;
          const d = depth(px, py);
          if (d > -0.5) continue;
          // Strands near an edge lean out over it, and everything hangs a little.
          const e = 1.5;
          const nx = depth(px + e, py) - depth(px - e, py), ny = depth(px, py + e) - depth(px, py - e);
          const lean = Math.exp(d / (next.size * 0.035));
          const seed = random();
          const patch = Math.sin(px * 0.021 + 1.3) + Math.sin(py * 0.034 + px * 0.011) + Math.sin((px - py) * 0.017 + 4);
          rows.push([
            px, py, (nx / (2 * e)) * lean * 0.62 + 0.1, (ny / (2 * e)) * lean * 0.55 + 0.42,
            seed, (0.72 + random() * 0.5) * (0.62 + 0.38 * (1 - lean)), 1 - lean, patch / 6 + 0.5,
          ]);
        }
      // Lowest first, so each row of fur falls over the one below, like shingles.
      rows.sort((a, b) => b[1] + b[4] * 6 - a[1] - a[4] * 6);
      count = rows.length;
      gl.bindBuffer(gl.ARRAY_BUFFER, strands);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rows.flat()), gl.STATIC_DRAW);
    };

    /** Drags the comb from the last place to this one. */
    const stroke = (x: number, y: number, width: number, height: number, reach: number) => {
      const dx = x - last.x, dy = y - last.y, far = Math.hypot(dx, dy);
      if (!last.on || far < 0.2 || far > width / 2) return;
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          const px = ((c + 0.5) / COLS) * width, py = ((r + 0.5) / ROWS) * height;
          const t = Math.max(0, Math.min(1, ((px - last.x) * dx + (py - last.y) * dy) / (far * far)));
          const off = Math.hypot(px - last.x - dx * t, py - last.y - dy * t) / reach;
          if (off > 1.6) continue;
          const k = Math.exp(-off * off * 2.2) * Math.min(1, far / (reach * 0.25)), i = (r * COLS + c) * 2;
          comb[i] += (dx / far - comb[i]) * k;
          comb[i + 1] += (dy / far - comb[i + 1]) * k;
        }
    };

    return {
      draw(f) {
        const next = fit(text, f.width, f.height);
        if (next !== layout) grow((layout = next), f.width, f.height);
        if (f.pointer.inside && !f.still) stroke(f.pointer.x, f.pointer.y, f.width, f.height, layout.size * 0.24);
        Object.assign(last, { x: f.pointer.x, y: f.pointer.y, on: f.pointer.inside });
        const settle = Math.exp(-f.dt * 0.42);
        for (let i = 0; i < comb.length; i++) comb[i] *= settle;
        gl.bindTexture(gl.TEXTURE_2D, combTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, COLS, ROWS, 0, gl.RG, gl.FLOAT, comb);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const { accent, foreground } = f.colors;
        const shared = { uSize: [f.width, f.height], uDpr: f.dpr, uCoat: (coat === "foreground" ? foreground : accent).rgb, uCalico: coat === "calico" ? 1 : 0 };
        gl.bindVertexArray(null);
        under.use(null, { ...shared, uEm: layout.size }, { uSkin: skinTexture! });
        under.fill();
        gl.bindVertexArray(layoutOf);
        pass.use(null, { ...shared, uTime: f.time, uAccent: accent.rgb, uLong: layout.size * 0.15 * length, uWide: Math.max(step * 1.25, 1.5), uWind: wind }, { uComb: combTexture });
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, JOINTS * 2, count);
      },
      dispose: pass.dispose,
    };
  };

export function FurText({ text, coat = "accent", length = 1, wind = 1, maxStrands = 22000, as, className }: FurTextProps) {
  const setup = React.useMemo(() => coatOf(text, coat, length, wind, maxStrands), [text, coat, length, wind, maxStrands]);
  return <LetteringScene text={text} as={as} setup={setup} className={className} />;
}
