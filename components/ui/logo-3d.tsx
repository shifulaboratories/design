"use client";
/**
 * Logo3d: any one-path SVG logo turned into a solid, bevelled, lit object that slowly turns.
 *
 * Use when: a hero, launch page or loading moment should make the brand mark the star.
 *
 * Usage:
 * ```tsx
 * <Logo3d path="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z" viewBox="0 0 24 24" finish="metal" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, fullScreenVertex, type SceneSetup } from "@/lib/scene";

export type Logo3dProps = {
  /** The `d` of the logo's SVG path. Join several paths into one string. */
  path: string;
  /** The SVG's viewBox. */
  viewBox?: string;
  fillRule?: "nonzero" | "evenodd";
  /** Colour from the theme. */
  tone?: "accent" | "primary" | "foreground";
  finish?: "satin" | "metal";
  /** Thickness, as a share of the logo's size. */
  depth?: number;
  /** Rounding of the edges, 0 to 1. */
  bevel?: number;
  /** Turn speed, in radians per second. */
  spin?: number;
  /** What it shows, for screen readers. */
  label?: string;
  className?: string;
};

const N = 256;
/** The field covers -SPAN/2 to SPAN/2; the logo fits -1 to 1. */
const SPAN = 2.5;

/** Squared distance transform of one row or column (Felzenszwalb and Huttenlocher). */
function transform(grid: Float64Array, offset: number, stride: number) {
  const f = new Float64Array(N);
  const v = new Uint16Array(N);
  const z = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) f[i] = grid[offset + i * stride];
  let k = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < N; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < N; q++) {
    while (z[k + 1] < q) k++;
    grid[offset + q * stride] = f[v[k]] + (q - v[k]) ** 2;
  }
}

/** Signed distance to the logo's outline, negative inside, in logo units. */
function distanceField(path: string, viewBox: string, rule: CanvasFillRule) {
  const ctx = Object.assign(document.createElement("canvas"), { width: N, height: N }).getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const [x, y, w, h] = viewBox.split(/[\s,]+/).map(Number);
  const scale = (N * 2) / SPAN / Math.max(w, h);
  ctx.setTransform(scale, 0, 0, scale, N / 2 - (x + w / 2) * scale, N / 2 - (y + h / 2) * scale);
  ctx.fill(new Path2D(path), rule);
  const pixels = ctx.getImageData(0, 0, N, N).data;
  const outside = new Float64Array(N * N);
  const inside = new Float64Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const a = pixels[i * 4 + 3] / 255;
    outside[i] = a === 1 ? 0 : a === 0 ? 1e20 : Math.max(0, 0.5 - a) ** 2;
    inside[i] = a === 1 ? 1e20 : a === 0 ? 0 : Math.max(0, a - 0.5) ** 2;
  }
  for (const grid of [outside, inside]) {
    for (let i = 0; i < N; i++) transform(grid, i, N);
    for (let i = 0; i < N; i++) transform(grid, i * N, 1);
  }
  let field = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) field[i] = ((Math.sqrt(outside[i]) - Math.sqrt(inside[i])) * SPAN) / N;
  // A light blur hides the pixel grid in the reflections.
  for (let pass = 0; pass < 2; pass++) {
    const next = field.slice();
    for (let j = 1; j < N - 1; j++)
      for (let i = 1; i < N - 1; i++) {
        const c = j * N + i;
        next[c] = (field[c] * 4 + (field[c - 1] + field[c + 1] + field[c - N] + field[c + N]) * 2 + field[c - N - 1] + field[c - N + 1] + field[c + N - 1] + field[c + N + 1]) / 16;
      }
    field = next;
  }
  return field;
}

const fragment = `
uniform vec2 uView; uniform float uDpr, uYaw, uPitch, uDepth, uBevel, uMetal, uDark;
uniform vec3 uColor; uniform sampler2D uField;
out vec4 color;

vec3 toLogo(vec3 v) {
  float cp = cos(uPitch), sp = sin(uPitch), cy = cos(uYaw), sy = sin(uYaw);
  v = vec3(v.x, v.y * cp + v.z * sp, v.z * cp - v.y * sp);
  return vec3(v.x * cy - v.z * sy, v.y, v.z * cy + v.x * sy);
}
vec3 toWorld(vec3 v) {
  float cp = cos(uPitch), sp = sin(uPitch), cy = cos(uYaw), sy = sin(uYaw);
  v = vec3(v.x * cy + v.z * sy, v.y, v.z * cy - v.x * sy);
  return vec3(v.x, v.y * cp - v.z * sp, v.y * sp + v.z * cp);
}
float map(vec3 p) {
  vec2 q = clamp(p.xy, -1.2, 1.2);
  float d = texture(uField, vec2(q.x, -q.y) / ${SPAN.toFixed(1)} + 0.5).r + length(p.xy - q);
  vec2 w = vec2(d, abs(p.z) - uDepth) + uBevel;
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - uBevel;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.011, -0.011);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
/** A small studio: a big soft light above, a strip on each side and a dim floor. */
float studio(vec3 r) {
  float top = smoothstep(0.25, 0.95, r.y);
  float left = smoothstep(0.24, 0.0, abs(r.x + 0.72)) * smoothstep(-0.5, 0.3, r.y + r.z * 0.4);
  float right = smoothstep(0.1, 0.0, abs(r.x - 0.82)) * smoothstep(-0.7, 0.2, r.y);
  return 0.3 + smoothstep(-0.6, 0.8, r.y - r.x * 0.4) * 0.22 + top * 0.75 + left * 0.8 + right * 0.6 + smoothstep(-0.2, -1.0, r.y) * 0.12;
}
void main() {
  vec2 uv = (gl_FragCoord.xy / uDpr - uView * 0.5) / min(uView.x, uView.y) * 2.0;
  vec3 from = vec3(0.0, 0.0, 5.0);
  vec3 dir = normalize(vec3(uv * 1.45, -5.0));
  vec3 ro = toLogo(from), rd = toLogo(dir);

  // Soft shadow on the ground below.
  float wide = mix(uDepth + 0.25, 1.0, abs(cos(uYaw)));
  vec2 g = (uv - vec2(0.0, -0.87)) / vec2(wide * 0.52, 0.06);
  float shadow = exp(-dot(g, g) * 1.6) * mix(0.2, 0.55, uDark);

  // Only march inside the logo's box.
  vec3 box = vec3(1.1, 1.1, uDepth + 0.05), inv = 1.0 / rd;
  vec3 a = (-box - ro) * inv, b = (box - ro) * inv, lo = min(a, b), hi = max(a, b);
  float t = max(max(lo.x, lo.y), lo.z), end = min(min(hi.x, hi.y), hi.z);
  float pixel = 2.0 * 1.45 / (min(uView.x, uView.y) * uDpr);
  float nearest = 1e3, at = t;
  if (t < end) for (int i = 0; i < 90 && t < end; i++) {
    float d = map(ro + rd * t);
    if (d < nearest) { nearest = d; at = t; }
    if (d < 0.0008) break;
    t += d * 0.85;
  }
  float cover = 1.0 - smoothstep(0.0008, pixel * 1.4, nearest);
  vec4 ground = vec4(vec3(0.0), shadow);
  if (cover <= 0.0) { color = ground; return; }

  vec3 p = ro + rd * at;
  vec3 n = toWorld(normalAt(p));
  vec3 r = reflect(dir, n);
  float facing = max(dot(n, -dir), 0.0), fresnel = pow(1.0 - facing, 4.0);
  vec3 light = normalize(vec3(-0.5, 0.8, 0.7));
  float diffuse = max(dot(n, light), 0.0), fill = max(dot(n, normalize(vec3(0.8, -0.1, 0.5))), 0.0);
  float shine = pow(max(dot(r, light), 0.0), 42.0);
  float wash = 0.86 + 0.3 * smoothstep(-1.1, 1.1, toWorld(p).y - toWorld(p).x * 0.35);
  vec3 satin = uColor * (0.4 + diffuse * 0.72 + fill * 0.2) * wash + studio(r) * (0.1 + fresnel * 0.5) + shine * 0.4;
  vec3 metal = mix(uColor, vec3(1.0), 0.12) * (studio(r) * 1.25 + diffuse * 0.18) + fresnel * studio(r) * 0.5 + shine * 0.6;
  vec3 c = mix(satin, metal, uMetal);
  c = c / (1.0 + max(c - 0.8, 0.0) * 0.6);
  c = clamp(c, 0.0, 1.0);
  color = vec4(c * cover, cover) + ground * (1.0 - cover);
}`;

const logo =
  (path: string, viewBox: string, rule: CanvasFillRule, tone: "accent" | "primary" | "foreground", metal: boolean, depth: number, bevel: number): SceneSetup =>
  (canvas) => {
    const p = createProgram(canvas, fullScreenVertex, fragment);
    const field = p && distanceField(path, viewBox, rule);
    if (!field) return null;
    const { gl, set } = p;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N, N, 0, gl.RED, gl.FLOAT, field);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return {
      draw(f) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        set("uView", [f.width, f.height]);
        set("uDpr", canvas.width / f.width);
        set("uYaw", f.yaw);
        set("uPitch", f.pitch);
        set("uDepth", depth);
        set("uBevel", Math.min(depth, 0.02 + bevel * 0.1));
        set("uMetal", metal ? 1 : 0);
        const [r, g, b] = f.colors.background.rgb;
        set("uDark", r + g + b < 1.2 ? 1 : 0);
        set("uColor", f.colors[tone].rgb);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose: p.dispose,
    };
  };

export function Logo3d({
  path,
  viewBox = "0 0 100 100",
  fillRule = "nonzero",
  tone = "accent",
  finish = "satin",
  depth = 0.22,
  bevel = 0.4,
  spin = 0.5,
  label = "Logo in 3D. Drag or use the arrow keys to turn it.",
  className,
}: Logo3dProps) {
  const setup = React.useMemo(
    () => logo(path, viewBox, fillRule, tone, finish === "metal", depth, bevel),
    [path, viewBox, fillRule, tone, finish, depth, bevel],
  );
  return (
    <Scene
      label={label}
      setup={setup}
      drag
      spin={spin}
      yaw={-0.6}
      pitch={0.18}
      maxPitch={0.9}
      maxDpr={1.5}
      fallback={
        <svg viewBox={viewBox} className={cn("absolute inset-[22%] size-[56%]", { accent: "text-accent", primary: "text-primary", foreground: "text-foreground" }[tone])}>
          <path d={path} fillRule={fillRule} fill="currentColor" />
        </svg>
      }
      className={cn("aspect-square w-full max-w-md", className)}
    />
  );
}
