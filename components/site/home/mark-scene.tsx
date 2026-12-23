"use client";

/**
 * The Shifu mark as liquid. It wobbles, a drop of it follows the pointer and a click splashes it. Scrolling
 * gathers it into a ball that drops, splats and sets as the keyboard that comes next, at the exact size and
 * place that keyboard is drawn.
 *
 * One shape is ray-marched in a single shader, so every stage flows into the next.
 */
import * as React from "react";
import { keyboardKeys } from "@/components/ui/keyboard-3d";
import { clamp, lerp } from "@/lib/motion";
import { createProgram, fullScreenVertex, mix, Scene, seeded, type SceneSetup } from "@/lib/scene";
import { apply, compose, isDark, spin, type Turn, type Vec3 } from "@/lib/solids";

const ramp = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** The keyboard's camera, from components/ui/keyboard-3d.tsx. */
const YAW = -0.2;
const PITCH = 0.92;
const ZOOM = 3.4;
const LIFT = 0.06;
/** The keyboard seen from above: how much of it the texture covers, in key widths. */
const PLAN = [13.2, 5.2] as const;
const DROPS = 10;

const fragment = `
uniform vec2 uMiddle; uniform float uScale, uDpr, uFar, uUnit, uTime, uBound;
uniform mat3 uSpin, uWorld;
uniform float uBall, uHigh, uSplat, uForm, uCool, uWobble, uRing, uCount;
uniform vec4 uDrops[${DROPS}];
uniform vec3 uColor, uKey, uMod, uCase;
uniform sampler2D uKeys;
out vec4 color;

float blend(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
/** Eight round arms, folded into one by symmetry and melted together where they meet. */
float mark(vec3 p) {
  float slice = 0.7853982, a = atan(p.y, p.x), far = length(p.xy);
  a = abs(a - slice * floor(a / slice + 0.5));
  vec2 q = far * vec2(cos(a), sin(a));
  vec2 next = vec2(q.x + q.y, q.x - q.y) * 0.7071068;
  float one = length(vec3(q.x - clamp(q.x, 0.0, 0.83), q.y, p.z));
  float two = length(vec3(next.x - clamp(next.x, 0.0, 0.83), next.y, p.z));
  return blend(one, two, 0.13) - 0.165;
}
float splat(vec3 p) {
  p.y += 0.5;
  vec2 e = p.xz / vec2(5.5, 2.5);
  float a = atan(e.y, e.x);
  float edge = 1.0 + 0.15 * sin(a * 5.0 + 1.0) + 0.1 * sin(a * 8.0 + 2.4) + 0.05 * sin(a * 13.0);
  float d = (length(e) - edge) * 2.1;
  return length(vec2(max(d + 0.45, 0.0), p.y)) - 0.45;
}
vec2 plan(vec2 at) { return texture(uKeys, at / vec2(${PLAN.map((v) => v.toFixed(1)).join(", ")}) + 0.5).rg; }
float board(vec3 p) {
  vec3 c = abs(p - vec3(0.0, -0.49, 0.0)) - vec3(6.35, 0.49, 2.36) + 0.16;
  float body = length(max(c, 0.0)) + min(max(c.x, max(c.y, c.z)), 0.0) - 0.16;
  vec2 inside = clamp(p.xz, vec2(${(-PLAN[0] / 2).toFixed(2)}, ${(-PLAN[1] / 2).toFixed(2)}), vec2(${(PLAN[0] / 2).toFixed(2)}, ${(PLAN[1] / 2).toFixed(2)}));
  float tall = 0.66 * uForm;
  vec2 k = vec2(plan(inside).r + length(p.xz - inside) + max(p.y, 0.0) * 0.12, abs(p.y - tall * 0.5) - tall * 0.5) + 0.09;
  float caps = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - 0.09;
  return blend(body, caps, mix(0.7, 0.03, uForm));
}
float map(vec3 c) {
  vec3 w = c * uWorld;
  float d = 1e3;
  if (uBall < 1.0) d = mark(c * uSpin / uUnit) * uUnit;
  if (uBall != 0.0 && uSplat < 1.0) {
    vec3 b = w - vec3(0.0, uHigh, 0.0);
    d = mix(d, length(b) - uUnit * 0.46, uBall);
  }
  if (uSplat > 0.0 && uForm < 1.0) d = mix(d, splat(w), uSplat);
  if (uForm > 0.0) d = mix(d, board(w), uForm);
  for (int i = 0; i < ${DROPS}; i++) {
    if (float(i) >= uCount) break;
    d = blend(d, length(c - uDrops[i].xyz) - uDrops[i].w, 0.16 * uUnit);
  }
  vec3 q = c / uUnit;
  float t = uTime;
  d += uWobble * uUnit * (sin(q.x * 4.1 + t * 1.3) * sin(q.y * 3.7 - t * 1.6) * 0.03 + sin(q.x * 7.3 - t * 2.1 + q.z * 5.0) * sin(q.y * 6.1 + t * 1.7) * 0.01);
  if (uRing < 3.0) { float far = length(q), at = far - uRing * 1.5; d += uUnit * 0.06 * sin(at * 15.0) * exp(-at * at * 9.0 - uRing * 1.6); }
  return d;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.012 * mix(uUnit, 1.0, uForm);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
/** The room it reflects: a tall window, a long strip light and a soft ceiling. */
float room(vec3 r) {
  float window = smoothstep(0.34, 0.27, abs(r.x + 0.5)) * smoothstep(0.36, 0.29, abs(r.y - 0.42));
  window *= 1.0 - 0.75 * smoothstep(0.025, 0.012, abs(r.x + 0.5));
  float strip = smoothstep(0.09, 0.05, abs(r.x - 0.74)) * smoothstep(-0.75, -0.6, r.y) * smoothstep(0.75, 0.6, r.y);
  float ceiling = smoothstep(0.72, 0.95, r.y);
  return window * 2.2 + strip * 1.5 + ceiling * 1.1 + 0.16 + 0.2 * smoothstep(-0.3, 0.9, r.y);
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr - uMiddle;
  vec3 from = vec3(0.0, 0.0, uFar), dir = normalize(vec3(at / uScale, -1.0));
  color = vec4(0.0);
  float b = dot(from, dir), h = b * b - uFar * uFar + uBound * uBound;
  if (h < 0.0) return;
  h = sqrt(h);
  float t = max(-b - h, 0.5), end = -b + h, near = 1e3, best = t, pixel = 1.0 / (uScale * uDpr);
  for (int i = 0; i < 72 && t < end; i++) {
    float d = map(from + dir * t);
    if (d / t < near) { near = d / t; best = t; }
    if (d < 0.002) break;
    t += max(d * 0.8, 0.004);
  }
  float cover = 1.0 - smoothstep(0.0005, 0.0005 + pixel * 1.5, near);
  if (cover <= 0.0) return;
  vec3 p = from + dir * best, n = normalAt(p), r = reflect(dir, n), w = p * uWorld;

  // Each part cools to its own colour, from the middle outwards.
  vec2 key = plan(w.xz);
  vec3 cold = key.x < 0.03 && w.y > 0.03 ? (key.y > 0.75 ? uColor : key.y > 0.25 ? uMod : uKey) : uCase;
  float cool = clamp(uCool * 2.4 - length(w.xz / vec2(6.35, 2.36)), 0.0, 1.0);

  float facing = max(dot(n, -dir), 0.0), fresnel = pow(1.0 - facing, 4.0);
  float lit = dot(n, normalize(vec3(-0.45, 0.75, 0.6))) * 0.5 + 0.5;
  float open = clamp(0.35 + map(p + n * 0.22 * uUnit) / (0.22 * uUnit) * 0.65, 0.0, 1.0);
  // Light passes through where it is thin, so the edges glow a little.
  vec3 deep = uColor * uColor * vec3(0.62, 0.5, 0.5), liquid = mix(deep, uColor, smoothstep(0.1, 0.85, lit * open)) + uColor * fresnel * 0.35;
  liquid += room(r) * (0.13 + fresnel * 0.55) * mix(0.5, 1.0, open);
  vec3 solid = cold * (0.35 + lit * 0.75) + pow(max(dot(r, normalize(vec3(-0.3, 0.8, 0.6))), 0.0), 40.0) * 0.12;
  vec3 c = mix(liquid, solid, cool);
  c = c / (1.0 + max(c - 0.85, 0.0) * 0.7);
  color = vec4(clamp(c, 0.0, 1.0) * cover, cover);
}`;

/** The keys from above: distance to the nearest one's edge, and which of the three colours it has. */
function drawPlan() {
  const w = 396, h = 156;
  const data = new Float32Array(w * h * 2);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) / w - 0.5) * PLAN[0], z = ((j + 0.5) / h - 0.5) * PLAN[1];
      let near = 9, tone = 0;
      for (const k of keyboardKeys) {
        const a = Math.abs(x - k.x) - (k.w / 2 - 0.045) + 0.12, b = Math.abs(z - k.z) - 0.455 + 0.12;
        const d = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.12;
        if (d < near) [near, tone] = [d, k.tone];
      }
      data.set([near, tone / 2], (j * w + i) * 2);
    }
  return { data, w, h };
}

/** Drops thrown by a click and by the splat. */
const thrown = (() => {
  const random = seeded(5);
  return Array.from({ length: DROPS }, (_, i) => ({ angle: ((i + random() * 0.6) / DROPS) * Math.PI * 2, far: 0.7 + random() * 0.6, size: 0.045 + random() * 0.05, up: random() }));
})();

const mark =
  (flight: React.RefObject<number>, logo: React.RefObject<HTMLElement | null>, keyboard: React.RefObject<HTMLElement | null>): SceneSetup =>
  (canvas, root) => {
    const made = createProgram(canvas, fullScreenVertex, fragment);
    if (!made) return null;
    const { gl, set, program, dispose } = made;
    const { data, w, h } = drawPlan();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, w, h, 0, gl.RG, gl.FLOAT, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const turn = (name: string, t: Turn) => gl.uniformMatrix3fv(gl.getUniformLocation(program, name), false, t.flat());

    const world = compose(spin([1, 0, 0], PITCH), spin([0, 1, 0], YAW));
    let clock = 0;
    let splash = 9;
    let gone = 0;

    const spot = (el: HTMLElement | null | undefined) => {
      const a = root.getBoundingClientRect(), b = el?.getBoundingClientRect() ?? a;
      return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, width: b.width, height: b.height };
    };

    return {
      draw(f) {
        const p = f.still ? 0 : flight.current;
        clock += f.dt;
        splash += f.dt;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        // Once the real keyboard has taken over there is nothing left to draw.
        gone = p >= 1 ? gone + f.dt : 0;
        if (gone > 0.6) return;

        // The camera looks through the middle of the mark, then through the middle of the keyboard.
        const a = spot(logo.current), b = spot(keyboard.current?.querySelector<HTMLElement>("[role=group]"));
        const move = ramp(0, 0.5, p);
        const far = Math.max(15, (24.5 * b.height) / b.width);
        const middle = [lerp(a.x, b.x, move), lerp(a.y, b.y - (LIFT * b.height) / 2, move)];
        const scale = (b.height * ZOOM) / 2;
        const size = Math.min(a.width, a.height) / 2;
        const unit = (size * far) / scale;

        // It opens as one drop that springs into the mark.
        const born = f.still ? 1 : clock / 1.5;
        const spring = born >= 1 ? 0 : Math.exp(-born * 5) * Math.cos(born * 9);
        const ball = ramp(0.02, 0.34, p);
        const splat = ramp(0.4, 0.58, p);
        const form = ramp(0.58, 0.88, p);

        const over = f.still ? 0 : f.pointer.over * (1 - ball);
        const yaw = f.yaw + Math.sin(f.time * 0.5) * 0.3 + (f.pointer.x / f.width - 0.5) * 0.6 * over;
        const pitch = f.pitch + Math.sin(f.time * 0.37) * 0.12 + (f.pointer.y / f.height - 0.5) * 0.4 * over;
        turn("uSpin", compose(compose(spin([1, 0, 0], pitch), spin([0, 1, 0], yaw)), spin([0, 0, 1], Math.sin(f.time * 0.23) * 0.12 + p * 2)));
        turn("uWorld", world);

        const drops: number[][] = [];
        // One drop chases the pointer, pulling the liquid along.
        if (over > 0.02) drops.push([(f.pointer.x - a.x) / size, -(f.pointer.y - a.y) / size, 0.2, 0.13 * over]);
        // One circles it, close enough for the tips to reach for it.
        if (!f.still && ball < 1) drops.push([Math.cos(f.time * 0.6) * 1.2, Math.sin(f.time * 0.6) * 1.2, Math.sin(f.time * 0.9) * 0.3, 0.075 * (1 - ball) * clamp(born - 0.6)]);
        const life = splash / 1.5;
        thrown.slice(0, DROPS - 2).forEach((d, i) => {
          if (life < 1) {
            const out = 0.3 + Math.sin(life * Math.PI) * d.far * 1.3;
            drops.push([Math.cos(d.angle) * out, Math.sin(d.angle) * out, 0.3 * d.up, d.size * 1.5 * Math.min(1, (1 - life) * 4)]);
          } else if (splat > 0 && form < 1) {
            // The splat throws them along the ground, and they sink as the keys rise.
            const out = ramp(0.4, 0.72, p) * (1 + d.far * 0.45);
            const y = Math.sin(ramp(0.4, 0.72, p) * Math.PI) * (0.8 + d.up * 1.6) - 0.5;
            const at = apply(world, [Math.cos(d.angle + i) * out * 5.6, y, Math.sin(d.angle + i) * out * 2.7] as Vec3);
            drops.push([...at.map((v) => v / unit), d.size * 1.4 * Math.min(1, splat * 3) * (1 - form)]);
          }
        });
        drops.forEach((drop, i) => set(`uDrops[${i}]`, drop.map((v) => v * unit)));
        set("uCount", drops.length);

        const { accent, foreground, surface, background } = f.colors;
        const dark = isDark(f);
        const cap = dark ? mix(surface, foreground, 0.13) : mix(surface, { css: "", rgb: [1, 1, 1] }, 0.6);
        set("uColor", accent.rgb);
        set("uKey", cap.rgb);
        set("uMod", (dark ? mix(surface, foreground, 0.05) : mix(cap, foreground, 0.16)).rgb);
        set("uCase", dark ? mix(background, foreground, 0.1).rgb : mix(foreground, surface, 0.12).rgb);
        set("uMiddle", [middle[0], f.height - middle[1]]);
        set("uScale", scale);
        set("uDpr", canvas.width / f.width);
        set("uFar", far);
        set("uUnit", unit);
        set("uTime", f.time);
        const furthest = drops.reduce((most, [x, y, z, r]) => Math.max(most, Math.hypot(x, y, z) + r), 1.12);
        set("uBound", Math.max(furthest * unit, splat > 0 ? 7.4 : 0, 0.55 * unit + 2.2 * ball));
        set("uBall", p > 0 ? Math.max(ball, spring) : spring);
        set("uHigh", Math.sin(clamp(p / 0.5) * Math.PI) * 1.7);
        set("uSplat", splat);
        set("uForm", form);
        set("uCool", ramp(0.76, 1, p));
        set("uWobble", (1 + 1.6 * Math.sin(clamp(p / 0.6) * Math.PI)) * (1 - form));
        set("uRing", splash);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      press() {
        splash = 0;
      },
      dispose,
    };
  };

/** `flight` runs from 0, the mark, to 1, the keyboard. `logo` and `keyboard` mark where each one goes. */
export function MarkScene({ flight, logo, keyboard, className }: { flight: React.RefObject<number>; logo: React.RefObject<HTMLElement | null>; keyboard: React.RefObject<HTMLElement | null>; className?: string }) {
  const setup = React.useMemo(() => mark(flight, logo, keyboard), [flight, logo, keyboard]);
  return <Scene label="The Shifu logo in liquid. Click to splash it, drag to turn it." setup={setup} drag yaw={-0.3} pitch={0.1} maxPitch={0.8} maxDpr={1.5} className={className} />;
}
