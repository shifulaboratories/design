"use client";
/**
 * LiquidMetal: your logo as a pool of liquid chrome. Drops circle it, melt into it and pull away again,
 * and one follows the cursor.
 *
 * Use when: a hero, launch page or loading moment should make the brand mark feel alive and expensive.
 *
 * Usage:
 * ```tsx
 * <LiquidMetal path="M12 2l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z" viewBox="0 0 24 24" label="Acme" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, fullScreenVertex, type SceneSetup } from "@/lib/scene";
import { createInputs, createPass, shaderInputs } from "@/lib/shader";

export type LiquidMetalProps = {
  /** The `d` of the logo's SVG path. Join several paths into one string. Leave it out for drops alone. */
  path?: string;
  /** The SVG's viewBox. */
  viewBox?: string;
  fillRule?: "nonzero" | "evenodd";
  /** Chrome is neutral. Tinted takes the accent colour, like anodised metal. */
  finish?: "chrome" | "tinted";
  /** How many drops circle the logo, 0 to 7. */
  drops?: number;
  /** Speed of the liquid, 1 is normal. */
  speed?: number;
  /** What it shows, for screen readers. */
  label?: string;
  className?: string;
};

const N = 256;
/** The field covers -SPAN/2 to SPAN/2, and the logo fits -1 to 1. */
const SPAN = 3;

/** Distance to the edge of the logo at each point: negative inside, positive outside. */
function distanceField(path: string, viewBox: string, fillRule: CanvasFillRule) {
  const ctx = Object.assign(document.createElement("canvas"), { width: N, height: N }).getContext("2d", { willReadFrequently: true });
  const field = new Float32Array(N * N).fill(SPAN);
  if (!ctx || !path) return field;
  const [x, y, w, h] = viewBox.split(/[\s,]+/).map(Number);
  const scale = (N * 2) / SPAN / Math.max(w, h);
  ctx.setTransform(scale, 0, 0, scale, N / 2 - (x + w / 2) * scale, N / 2 - (y + h / 2) * scale);
  ctx.fill(new Path2D(path), fillRule);
  const { data } = ctx.getImageData(0, 0, N, N);
  const inside = (i: number) => data[i * 4 + 3] > 127;

  // Two sweeps that hand each point its neighbour's nearest edge.
  const toEdge = (filled: boolean) => {
    const dx = new Int16Array(N * N), dy = new Int16Array(N * N);
    for (let i = 0; i < N * N; i++) if (inside(i) !== filled) dx[i] = dy[i] = 9999;
    const look = (i: number, col: number, row: number, ox: number, oy: number) => {
      if (col + ox < 0 || col + ox >= N || row + oy < 0 || row + oy >= N) return;
      const j = i + ox + oy * N;
      const nx = dx[j] + ox, ny = dy[j] + oy;
      if (nx * nx + ny * ny < dx[i] * dx[i] + dy[i] * dy[i]) [dx[i], dy[i]] = [nx, ny];
    };
    for (const s of [-1, 1])
      for (let r = 0; r < N; r++) {
        const row = s < 0 ? r : N - 1 - r;
        for (let c = 0; c < N; c++) {
          const col = s < 0 ? c : N - 1 - c, i = row * N + col;
          for (const [ox, oy] of [[s, 0], [0, s], [s, s], [-s, s]]) look(i, col, row, ox, oy);
        }
        for (let c = N - 1; c >= 0; c--) {
          const col = s < 0 ? c : N - 1 - c;
          look(row * N + col, col, row, -s, 0);
        }
      }
    return (i: number) => Math.hypot(dx[i], dy[i]);
  };
  const out = toEdge(true), into = toEdge(false);
  for (let i = 0; i < N * N; i++) field[i] = ((inside(i) ? 0.5 - into(i) : out(i) - 0.5) * SPAN) / N;

  // Soften the creases along the middle of each stroke, so light rolls over them like liquid.
  const row = new Float32Array(N);
  for (let pass = 0; pass < 5; pass++)
    for (const [step, line] of [[1, N], [N, 1]])
      for (let k = 0; k < N; k++) {
        for (let i = 0; i < N; i++) row[i] = field[k * line + i * step];
        for (let i = 0; i < N; i++) {
          let sum = 0;
          for (let o = -2; o <= 2; o++) sum += row[Math.max(0, Math.min(N - 1, i + o))];
          field[k * line + i * step] = sum / 5;
        }
      }
  return field;
}

const fragment = `
uniform sampler2D uLogo; uniform float uDrops, uSpeed, uTint, uHas;
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }

/** Distance to the surface of the liquid: the logo and every drop, melted together. */
float pool(vec2 p, float t) {
  // The logo's own edge breathes a little.
  vec2 q = p + vec2(sin(p.y * 4.0 + t * 0.9), cos(p.x * 3.6 - t * 0.8)) * 0.016;
  float d = 9.0;
  if (uHas > 0.5) {
    vec2 uv = q / ${SPAN.toFixed(1)} + 0.5, in_ = clamp(uv, 0.004, 0.996);
    d = texture(uLogo, vec2(in_.x, 1.0 - in_.y)).r + length(uv - in_) * ${SPAN.toFixed(1)};
  }
  for (float i = 0.0; i < uDrops; i++) {
    float a = t * (0.23 + 0.05 * hash(vec2(i, 2.0))) * (mod(i, 2.0) * 2.0 - 1.0) + i * 2.4;
    float r = 0.98 + 0.34 * sin(t * 0.41 + i * 1.9);
    if (uHas < 0.5) r *= 0.55;
    vec2 at = vec2(cos(a), sin(a * 1.0 + 0.5 * sin(t * 0.3 + i))) * r;
    float size = (0.085 + 0.075 * hash(vec2(i, 5.0))) * (uHas < 0.5 ? 2.6 : 1.0);
    d = melt(d, length(p - at) - size, 0.3);
  }
  float unit = min(uSize.x, uSize.y) * 0.335;
  if (uOver > 0.01) d = melt(d, length(p - (uPointer - uSize * 0.5) / unit) - 0.15 * uOver, 0.34);
  // A click rings through the metal.
  float far = length(p - (uPressAt - uSize * 0.5) / unit);
  return d + sin(far * 16.0 - uPress * 13.0) * 0.022 * exp(-uPress * 2.2) * exp(-far * 0.8);
}
/** The room the metal reflects: a bright ceiling, a dark horizon and strip lights that slide across. */
float room(vec3 r, float t, float shift) {
  float y = r.y + shift + (noise(r.xy * 1.6 + t * 0.12) - 0.5) * 0.5;
  float v = mix(0.16, 0.72, smoothstep(-1.0, -0.12, y));
  v = mix(v, 0.03, smoothstep(-0.2, -0.02, y));
  v = mix(v, 0.5, smoothstep(0.04, 0.3, y));
  v = mix(v, 1.0, smoothstep(0.28, 0.62, y));
  v -= 0.42 * smoothstep(0.09, 0.0, abs(y - 0.72));
  v += 0.55 * smoothstep(0.13, 0.0, abs(r.x * 0.8 + y * 0.35 - 0.5 - 0.16 * sin(t * 0.3)));
  return v;
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  float unit = min(uSize.x, uSize.y) * 0.335, t = uTime * uSpeed;
  vec2 p = (at - uSize * 0.5) / unit;
  const float e = 0.008;
  float d = pool(p, t);
  float shadow = 0.0;
  if (d > -0.03) shadow = smoothstep(0.24, -0.16, pool(p + vec2(-0.04, 0.1), t));
  float alpha = smoothstep(0.75, -0.75, d * unit * uDpr);
  vec3 c = vec3(0.0);
  if (alpha > 0.0) {
    vec2 slope = vec2(pool(p + vec2(e, 0), t) - pool(p - vec2(e, 0), t), pool(p + vec2(0, e), t) - pool(p - vec2(0, e), t)) / (2.0 * e);
    // Round the edge over like the lip of a drop, then flatten out towards the middle.
    const float lip = 0.23;
    float in_ = clamp(-d / lip, 0.02, 1.0), rise = 1.0 - in_;
    vec3 n = normalize(vec3(slope * rise / sqrt(max(1.0 - rise * rise, 0.03)), 1.0));
    vec2 ripple = vec2(noise(p * 2.6 + vec2(t * 0.22, 0.0)) - noise(p * 2.6 + vec2(t * 0.22 + 0.35, 0.0)),
                       noise(p * 2.6 + vec2(4.0, -t * 0.2)) - noise(p * 2.6 + vec2(4.0, 0.35 - t * 0.2)));
    n = normalize(n + vec3(ripple * 0.85, 0.0));
    vec3 view = normalize(vec3(-p * 0.22, 1.0)), r = reflect(-view, n);
    r.xy += (uPointer / uSize - 0.5) * 0.35 * uOver;
    float fresnel = pow(1.0 - max(dot(n, view), 0.0), 3.0);
    // Each colour reflects a slightly different part of the room, which leaves thin rainbows at the bands.
    float split = 0.018 + fresnel * 0.05;
    c = vec3(room(r, t, split), room(r, t, 0.0), room(r, t, -split));
    vec3 steel = mix(vec3(0.93, 0.95, 1.0), vec3(1.0), c);
    vec3 dyed = mix(uAccent * uAccent * 0.5, mix(uAccent, vec3(1.0), 0.55), smoothstep(0.1, 1.05, c.g));
    c = mix(c * steel + uAccent * 0.16 * smoothstep(0.25, -0.7, r.y), dyed * (0.35 + c * 0.8), uTint);
    c = mix(c, vec3(1.0), fresnel * 0.22);
    c *= 0.72 + 0.28 * smoothstep(0.0, 0.05, -d);
  }
  vec2 rim = smoothstep(vec2(0.0), vec2(24.0), min(at, uSize - at));
  float under = shadow * (uDark > 0.5 ? 0.5 : 0.2) * rim.x * rim.y;
  // Transparent around the liquid, so it sits on any surface.
  color = vec4(c * alpha, alpha + under * (1.0 - alpha));
}`;

const metal =
  (path: string, viewBox: string, fillRule: CanvasFillRule, finish: string, drops: number, speed: number): SceneSetup =>
  (canvas, root) => {
    const pass = createPass(canvas, shaderInputs + fragment, fullScreenVertex);
    if (!pass) return null;
    const { gl } = pass;
    const logo = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, logo);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N, N, 0, gl.RED, gl.FLOAT, distanceField(path, viewBox, fillRule));
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    const inputs = createInputs(root);
    const own = { uDrops: Math.max(0, Math.min(7, drops)), uSpeed: speed, uTint: finish === "tinted" ? 1 : 0, uHas: path ? 1 : 0 };
    return {
      press: inputs.press,
      draw(f) {
        pass.use(null, { ...inputs.read(f), ...own }, { uLogo: logo });
        pass.fill();
      },
      dispose() {
        inputs.dispose();
        pass.dispose();
      },
    };
  };

export function LiquidMetal({
  path = "",
  viewBox = "0 0 24 24",
  fillRule = "nonzero",
  finish = "chrome",
  drops = 5,
  speed = 1,
  label,
  className,
}: LiquidMetalProps) {
  const setup = React.useMemo(() => metal(path, viewBox, fillRule, finish, drops, speed), [path, viewBox, fillRule, finish, drops, speed]);
  return (
    <Scene
      label={label}
      setup={setup}
      maxDpr={1.75}
      stillTime={7}
      fallback={
        <svg viewBox={viewBox} className="absolute inset-[14%] size-[72%] text-foreground">
          <path d={path} fillRule={fillRule} fill="currentColor" />
        </svg>
      }
      className={cn("aspect-square w-full max-w-lg", className)}
    />
  );
}
