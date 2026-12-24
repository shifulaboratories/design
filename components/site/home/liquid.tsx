"use client";

/**
 * One blob of liquid that becomes everything on the home page: the Shifu mark, a keyboard, a chip, a
 * chart and a whole website. Each shape is the exact size and place of the real component under it, so the
 * liquid can pull back and leave the real one standing.
 *
 * The solid shapes are ray-marched. From the website on the liquid is a sheet over the screen, which is
 * drawn flat, as a height map, so it costs little to fill a phone with it.
 */
import * as React from "react";
import { keyboardKeys } from "@/components/ui/keyboard-3d";
import { clamp, lerp } from "@/lib/motion";
import { createProgram, follow, fullScreenVertex, Scene, seeded, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { apply, compose, spin, view, type Turn, type Vec3, type View } from "@/lib/solids";
import { keyboardLens, PITCH, spotIn, YAW, type Spot } from "./keyboard-case";
import { CHIP_LENS, chipCamera } from "./chip-camera";
import { at, part, type Span } from "./timeline";

const smooth = (t: number) => t * t * (3 - 2 * t);
/** How far through a span the story is, eased at both ends. */
const ease = (story: number, span: Span) => smooth(part(story, span));
/** A piece of a span, given as shares of it. */
const inside = ([a, b]: Span, from: number, to: number): Span => [lerp(a, b, from), lerp(a, b, to)];

/** The keyboard seen from above: how much of it the texture covers, in key widths. */
const PLAN = [13.2, 5.2] as const;
/** How far up, in pixels, a component waits while it isn't needed. Its scene is off the screen there, so it stops drawing. */
export const AWAY = 4000;
const DROPS = 10;
const BARS = 15;
const PARTS = 14;

const fragment = `
uniform vec2 uScreen, uMiddle; uniform float uScale, uDpr, uFar, uUnit, uTime, uBound, uEps;
uniform mat3 uWorld; uniform vec3 uTarget;
uniform int uShape; uniform bool uSheet;
uniform float uBall, uForm, uWobble, uRing, uCount, uRelief, uFlood;
uniform vec4 uOrb, uDrops[${DROPS}], uHole, uParts[${PARTS}];
uniform vec2 uGrid, uBand; uniform float uBars[${BARS}];
uniform vec3 uColor;
uniform sampler2D uKeys;
out vec4 color;

float blend(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float box(vec3 p, vec3 size, float round) {
  vec3 q = abs(p) - size + round;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - round;
}
float tile(vec2 p, vec2 size, float round) {
  vec2 q = abs(p) - size + round;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round;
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
float board(vec3 p) {
  float body = box(p - vec3(0.0, -0.49, 0.0), vec3(6.35, 0.49, 2.36), 0.16);
  vec2 size = vec2(${PLAN.map((v) => v.toFixed(1)).join(", ")}), in2 = clamp(p.xz, -size * 0.5, size * 0.5);
  float tall = 0.66 * uForm;
  vec2 k = vec2(texture(uKeys, in2 / size + 0.5).r + length(p.xz - in2) + max(p.y, 0.0) * 0.12, abs(p.y - tall * 0.5) - tall * 0.5) + 0.09;
  float caps = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - 0.09;
  return blend(body, caps, mix(0.7, 0.03, uForm));
}
/** Bars standing in a pool. Only the four nearest a point can matter to it. */
float chart(vec3 p) {
  vec2 half2 = uGrid * vec2(0.5, 0.575);
  float d = box(p - vec3(0.0, -0.06, 0.0), vec3(half2.x + 0.25, 0.05, half2.y + 0.25), 0.05);
  vec2 cell = vec2(p.x + half2.x, half2.y - p.z) / vec2(1.0, 1.15) - 0.5, low = floor(cell);
  for (int i = 0; i < 4; i++) {
    vec2 c = clamp(low + vec2(i & 1, i >> 1), vec2(0.0), uGrid - 1.0);
    float tall = uBars[int(c.x + c.y * uGrid.x + 0.5)];
    vec3 q = p - vec3(c.x - half2.x + 0.5, tall * 0.5 - 0.06, half2.y - (c.y + 0.5) * 1.15);
    d = blend(d, box(q, vec3(0.35, tall * 0.5 + 0.06, 0.35), 0.07), mix(0.5, 0.02, uForm));
  }
  return d;
}
/** ExplodedChip, closed: contacts, board, cores and a stepped lid with a cross on it. */
float chip(vec3 p) {
  float k = mix(0.4, 0.015, uForm);
  float d = box(p - vec3(0.0, -0.17, 0.0), vec3(1.8, 0.13, 1.8), 0.04);
  d = blend(d, box(p - vec3(0.0, -0.08, 0.0), vec3(1.95, 0.07, 1.95), 0.05), k);
  d = blend(d, box(p - vec3(0.0, 0.17, 0.0), vec3(1.33, 0.2, 0.9), 0.02), k);
  d = blend(d, box(p - vec3(0.0, 0.42, 0.0), vec3(1.45, 0.1, 1.45), 0.07), k);
  d = blend(d, box(p - vec3(0.0, 0.55, 0.0), vec3(1.175, 0.05, 1.175), 0.04), k);
  return min(d, min(box(p - vec3(0.0, 0.605, 0.0), vec3(0.37, 0.015, 0.05), 0.01), box(p - vec3(0.0, 0.605, 0.0), vec3(0.05, 0.015, 0.37), 0.01)));
}
float shape(vec3 c) {
  vec3 w = c * uWorld;
  if (uShape == 0) return mark(w / uUnit) * uUnit;
  if (uShape == 1) return uForm <= 0.0 ? splat(w) : uForm >= 1.0 ? board(w) : mix(splat(w), board(w), uForm);
  if (uShape == 2) return chip(w + uTarget);
  return chart(w + uTarget);
}
float map(vec3 c) {
  float d = 1e3;
  if (uBall < 1.0) d = shape(c);
  if (uBall != 0.0) d = mix(d, length(c - uOrb.xyz) - uOrb.w, uBall);
  for (int i = 0; i < ${DROPS}; i++) {
    if (float(i) >= uCount) break;
    d = blend(d, length(c - uDrops[i].xyz) - uDrops[i].w, 0.16 * uUnit);
  }
  vec3 q = c / uUnit;
  float t = uTime;
  if (uWobble > 0.0) d += uWobble * uUnit * (sin(q.x * 4.1 + t * 1.3) * sin(q.y * 3.7 - t * 1.6) * 0.03 + sin(q.x * 7.3 - t * 2.1 + q.z * 5.0) * sin(q.y * 6.1 + t * 1.7) * 0.01);
  if (uRing < 3.0) { float far = length(q), at = far - uRing * 1.5; d += uUnit * 0.06 * sin(at * 15.0) * exp(-at * at * 9.0 - uRing * 1.6); }
  return d;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * uEps;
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
/** Glossy liquid in the brand colour. Light passes through where it is thin, so the edges glow a little. */
vec3 liquid(vec3 dir, vec3 n, float open) {
  float edge = pow(1.0 - max(dot(n, -dir), 0.0), 4.0);
  float lit = dot(n, normalize(vec3(-0.45, 0.75, 0.6))) * 0.5 + 0.5;
  vec3 c = mix(uColor * uColor * vec3(0.62, 0.5, 0.5), uColor, smoothstep(0.1, 0.85, lit * open)) + uColor * edge * 0.35;
  c += room(reflect(dir, n)) * (0.13 + edge * 0.55) * mix(0.5, 1.0, open);
  return clamp(c / (1.0 + max(c - 0.85, 0.0) * 0.7), 0.0, 1.0);
}
/** How far a pixel is from the hole the liquid is pulling back from, with a slow wavy rim. Inside is below zero. */
float rim(vec2 at) {
  vec2 q = (at - uHole.xy) / uScreen.y;
  float wave = 0.03 * sin(q.x * 9.0 + uTime * 1.1) + 0.025 * sin(q.y * 11.0 - uTime * 1.4 + 1.0) + 0.018 * sin((q.x + q.y) * 17.0 + uTime);
  return length((at - uHole.xy) / vec2(1.0, uHole.w)) - uHole.z + wave * min(uHole.z * 3.0, uScreen.y);
}
float ripple(vec2 q) {
  float t = uTime * 0.7;
  q += 0.35 * vec2(sin(q.y * 2.3 + t), cos(q.x * 2.1 - t * 0.8));
  return sin(q.x * 3.1 + t) * sin(q.y * 2.7 - t * 0.7) + 0.4 * sin(q.x * 5.3 - q.y * 4.1 + t * 1.3);
}
/** How deep a pixel is under the edge of the sheet. */
float sheet(vec2 at) {
  vec2 q = at / uScreen.y;
  float wave = sin(q.x * 6.0 + uTime * 1.2) * 0.035 + sin(q.x * 11.0 - uTime * 1.7 + 2.0) * 0.018;
  if (uFlood > 0.0) return uFlood - length(at - uMiddle) + (wave + 0.03 * sin(q.y * 7.0 - uTime)) * min(uFlood, uScreen.y) * smoothstep(1.0, 2.2, uFlood / uOrb.w);
  float other = sin(q.x * 5.0 - uTime * 0.9 + 1.0) * 0.04 + sin(q.x * 13.0 + uTime * 1.5) * 0.014;
  return min(at.y - uBand.x - other * uScreen.y, uBand.y + wave * uScreen.y - at.y);
}
void main() {
  vec2 pixel2 = gl_FragCoord.xy / uDpr;
  color = vec4(0.0);
  float hole = uHole.z > 0.0 ? rim(pixel2) : 1e3;
  if (hole < 0.0) return;
  vec2 lip = vec2(0.0);
  if (hole < 16.0) lip = normalize(vec2(rim(pixel2 + vec2(1.0, 0.0)), rim(pixel2 + vec2(0.0, 1.0))) - hole + 1e-5) * pow(1.0 - hole / 16.0, 1.5) * 1.4;

  if (uSheet) {
    float deep = sheet(pixel2);
    if (deep < 0.0) return;
    vec2 slope = vec2(sheet(pixel2 + vec2(1.0, 0.0)), sheet(pixel2 + vec2(0.0, 1.0))) - deep;
    float lipSize = uFlood > 0.0 ? min(uFlood, uScreen.y * 0.22) : 60.0;
    vec2 tilt = -slope * clamp(1.0 - deep / lipSize, 0.0, 0.98);
    vec2 q = pixel2 / uScreen.y * 2.4;
    float here = ripple(q), calm = smoothstep(0.0, lipSize, deep);
    tilt -= vec2(ripple(q + vec2(0.01, 0.0)) - here, ripple(q + vec2(0.0, 0.01)) - here) * 100.0 * uWobble * 0.045 * calm;
    float open = 1.0;
    if (uRelief > 0.0) for (int i = 0; i < ${PARTS}; i++) {
      vec4 at = uParts[i];
      if (at.z <= 0.0) continue;
      vec2 p = pixel2 - at.xy;
      float round = min(min(at.z, at.w), 12.0), d = tile(p, at.zw, round);
      if (d > 26.0) continue;
      vec2 out2 = vec2(tile(p + vec2(1.0, 0.0), at.zw, round), tile(p + vec2(0.0, 1.0), at.zw, round)) - d;
      tilt = mix(tilt, tilt * 0.4, uRelief * smoothstep(0.0, -10.0, d)) + out2 * uRelief * exp(-pow((d + 5.0) / 6.0, 2.0)) * 0.95;
      open *= 1.0 - uRelief * 0.8 * smoothstep(26.0, 0.0, d) * step(0.0, d);
    }
    tilt += lip;
    vec3 n = normalize(vec3(tilt, sqrt(max(1.0 - dot(tilt, tilt), 0.12))));
    vec3 dir = normalize(vec3((pixel2 - uScreen * 0.5) / uScreen.y * 0.7, -1.0));
    float cover = smoothstep(0.0, 1.4, min(deep, hole));
    // Seen straight on there is little to shade, so slopes catch more light than they would.
    float more = uFlood > 0.0 ? 0.75 * smoothstep(1.0, 3.0, uFlood / uOrb.w) : 0.75;
    vec3 c = liquid(dir, n, open) * clamp(1.0 + dot(n.xy, vec2(-0.35, 0.75)) * more, 0.3, 1.5);
    color = vec4(min(c, 1.0) * cover, cover);
    return;
  }

  vec2 at = pixel2 - uMiddle;
  vec3 from = vec3(0.0, 0.0, uFar), dir = normalize(vec3(at / uScale, -1.0));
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
  float cover = (1.0 - smoothstep(0.0005, 0.0005 + pixel * 1.5, near)) * smoothstep(0.0, 1.4, hole);
  if (cover <= 0.0) return;
  vec3 p = from + dir * best, n = normalAt(p);
  n = normalize(n + vec3(lip, 0.0));
  float reach = 0.22 * uUnit, open = clamp(0.35 + map(p + n * reach) / reach * 0.65, 0.0, 1.0);
  color = vec4(liquid(dir, n, open) * cover, cover);
}`;

/** The keys from above, as the distance to the nearest one's edge. */
function drawPlan() {
  const w = 396, h = 156;
  const data = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) / w - 0.5) * PLAN[0], z = ((j + 0.5) / h - 0.5) * PLAN[1];
      let near = 9;
      for (const k of keyboardKeys) {
        const a = Math.abs(x - k.x) - (k.w / 2 - 0.045) + 0.12, b = Math.abs(z - k.z) - 0.455 + 0.12;
        near = Math.min(near, Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.12);
      }
      data[j * w + i] = near;
    }
  return { data, w, h };
}

/** Drops thrown by a click, by the splat and each time the liquid lets go of a shape. */
const thrown = (() => {
  const random = seeded(5);
  return Array.from({ length: DROPS }, (_, i) => ({ angle: ((i + random() * 0.6) / DROPS) * Math.PI * 2, far: 0.7 + random() * 0.6, size: 0.045 + random() * 0.05, up: random() }));
})();

/** How far a camera stands back, and its pixels per unit at a distance of 1. */
const lensOf = (camera: View, target: Vec3, lens: number, spot: Spot) => ({
  far: Math.hypot(...camera.eye.map((v, i) => v - target[i])),
  scale: spot.height / 2 / Math.tan((lens * Math.PI) / 360),
});

export type Bars = { columns: number; /** Each bar's height as a share of the tallest line, front row first. */ shares: number[][] };
/** BarChart3d's own camera, from components/ui/bar-chart-3d.tsx. */
function chartLens(spot: Spot, { columns, shares }: Bars) {
  const wide = columns / 2, deep = (shares.length * 1.15) / 2, tall = Math.max(2.4, columns * 0.42);
  const target: Vec3 = [0, tall * 0.3, 0];
  const camera = view({ width: spot.width, height: spot.height } as SceneFrame, {
    target,
    fit: [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [-0.55, tall + 0.1].map((y): Vec3 => [x * (wide + 0.55), y, z * (deep + 0.6)]))),
    lens: 24,
    yaw: -0.62,
    pitch: 0.42,
  });
  return { ...lensOf(camera, target, 24, spot), target, tall, world: compose(spin([1, 0, 0], 0.42), spin([0, 1, 0], -0.62)), bound: Math.hypot(wide, deep, tall * 0.7) + 0.6 };
}

type Ref = React.RefObject<HTMLElement | null>;
/** The elements that mark where each shape goes. `site` holds the website, whose `data-part` pieces rise out of the liquid. */
export type Places = { logo: Ref; keyboard: Ref; chip: Ref; chart: Ref; site: Ref };

const liquid =
  (story: React.RefObject<number>, places: Places, bars: Bars): SceneSetup =>
  (canvas, root, redraw) => {
    const made = createProgram(canvas, fullScreenVertex, fragment);
    if (!made) return null;
    const { gl, set, program, dispose } = made;
    const { data, w, h } = drawPlan();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const locate = (name: string) => gl.getUniformLocation(program, name);
    const turn = (t: Turn) => gl.uniformMatrix3fv(locate("uWorld"), false, t.flat());
    const whole = (name: string, v: number) => gl.uniform1i(locate(name), v);
    const following = follow(story, redraw);

    const keys = compose(spin([1, 0, 0], PITCH), spin([0, 1, 0], YAW));
    let clock = 0;
    let splash = 9;

    return {
      draw(f) {
        const now = story.current;
        clock += f.dt;
        splash += f.dt;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (f.still) following.still();
        else following.stop();

        // Which leg of the trip this is. In between, the real thing stands on its own and there is nothing to draw.
        const leg: "land" | "chip" | "chart" | "flood" | null = now < at.land[1] ? "land" : now >= at.chip[0] && now < at.chip[1] ? "chip" : now >= at.chart[0] && now < at.chart[1] ? "chart" : now >= at.flood[0] && now < at.flood[1] ? "flood" : null;
        const wave = at.waves.find((span) => now > span[0] && now < span[1]);
        if (!leg && !wave) return;

        const { width, height } = f;
        const up = (y: number) => height - y;
        set("uScreen", [width, height]);
        set("uDpr", canvas.width / width);
        set("uTime", f.time);
        set("uColor", f.colors.accent.rgb);
        set("uRing", splash);
        set("uHole", [0, 0, 0, 1]);
        set("uRelief", 0);
        const punch = ({ x, y, width: w, height: h }: Spot, open: number) => open > 0 && set("uHole", [x, up(y), open * (w / 2) * 1.75, Math.max(0.3, h / w)]);
        whole("uSheet", 0);

        if (wave) {
          // A wave of liquid climbs the page. The next theme is under it by the time it has passed.
          const p = part(now, wave);
          whole("uSheet", 1);
          set("uFlood", 0);
          set("uWobble", 1);
          set("uBand", [lerp(-0.9, 1.1, smooth(p)) * height, lerp(-0.1, 1.9, smooth(p)) * height]);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          return;
        }

        if (!leg) return;

        const [logo, board, chip, chart] = [places.logo, places.keyboard, places.chip, places.chart].map(({ current }) => {
          const spot = spotIn(root, current);
          return current?.closest("[data-away]") ? { ...spot, y: spot.y + AWAY } : spot;
        });
        const lens = keyboardLens(board);
        const size = Math.min(logo.width, logo.height) / 2;
        const drops: number[][] = [];
        const ball = Math.min(size * 0.46, 96);

        let { far, scale } = lens;
        let middle = [lens.x, lens.y];
        let shape = 0, balled = 0, form = 0, wobble = 0, high = 0, bound = 0, eps = 1.2;
        let world = keys;

        if (leg === "land") {
          const p = now / at.land[1];
          // The camera looks through the middle of the mark, then through the middle of the keyboard.
          const move = smooth(clamp(p / 0.45));
          middle = [lerp(logo.x, lens.x, move), lerp(logo.y, lens.y, move)];
          // It opens as one drop that springs into the mark.
          const born = f.still ? 1 : clock / 1.5;
          const spring = born >= 1 ? 0 : Math.exp(-born * 5) * Math.cos(born * 9);
          const gather = ease(p, [0.02, 0.3]), land = ease(p, [0.36, 0.52]);
          form = ease(p, [0.52, 0.8]);
          shape = land > 0 ? 1 : 0;
          balled = shape ? 1 - land : Math.max(gather, spring);
          high = Math.sin(clamp(p / 0.45) * Math.PI) * 1.7;
          wobble = (1 + 1.6 * Math.sin(clamp(p / 0.55) * Math.PI)) * (1 - form);
          eps = lerp(1.8, 0.7, form);
          if (!shape) {
            const over = f.still ? 0 : f.pointer.over * (1 - gather);
            const yaw = f.yaw + Math.sin(f.time * 0.5) * 0.3 + (f.pointer.x / width - 0.5) * 0.6 * over;
            const pitch = f.pitch + Math.sin(f.time * 0.37) * 0.12 + (f.pointer.y / height - 0.5) * 0.4 * over;
            world = compose(compose(spin([1, 0, 0], pitch), spin([0, 1, 0], yaw)), spin([0, 0, 1], Math.sin(f.time * 0.23) * 0.12 + p * 2));
            // One drop chases the pointer, pulling the liquid along.
            if (over > 0.02) drops.push([(f.pointer.x - logo.x) / size, -(f.pointer.y - logo.y) / size, 0.2, 0.13 * over]);
            // One circles it, close enough for the tips to reach for it.
            if (!f.still) drops.push([Math.cos(f.time * 0.6) * 1.2, Math.sin(f.time * 0.6) * 1.2, Math.sin(f.time * 0.9) * 0.3, 0.075 * (1 - gather) * clamp(born - 0.6)]);
          }
          const life = splash / 1.5;
          thrown.slice(0, DROPS - 2).forEach((d, i) => {
            if (life < 1) {
              const out = 0.3 + Math.sin(life * Math.PI) * d.far * 1.3;
              drops.push([Math.cos(d.angle) * out, Math.sin(d.angle) * out, 0.3 * d.up, d.size * 1.5 * Math.min(1, (1 - life) * 4)]);
            } else if (land > 0 && form < 1) {
              // The splat throws them along the ground, and they sink as the keys rise.
              const fly = ease(p, [0.36, 0.66]);
              const spot = apply(keys, [Math.cos(d.angle + i) * fly * (1 + d.far * 0.45) * 5.6, Math.sin(fly * Math.PI) * (0.8 + d.up * 1.6) - 0.5, Math.sin(d.angle + i) * fly * (1 + d.far * 0.45) * 2.7]);
              drops.push([...spot.map((v) => (v * scale) / far / size), d.size * 1.4 * Math.min(1, land * 3) * (1 - form)]);
            }
          });
          bound = shape ? 7.4 : 0;
          punch({ ...board, height: Math.min(board.height, board.width * 0.62) }, ease(p, [0.8, 1]));
        } else {
          // Liquid creeps back over the last shape, gathers into a ball, swings over and pours into the next one.
          const span = at[leg], p = part(now, span);
          const [a, b]: Spot[] = leg === "chip" ? [board, chip] : leg === "chart" ? [chip, chart] : [chart, { x: width / 2, y: height / 2, width, height }];
          const cover = ease(now, inside(span, 0, 0.2)), gather = ease(now, inside(span, 0.17, 0.4)), pour = ease(now, inside(span, 0.48, 0.68));
          const swing = ease(now, inside(span, 0.24, 0.6));
          const later = p >= 0.44;
          form = later ? ease(now, inside(span, 0.55, 0.8)) : 1 - gather;
          balled = later ? 1 - pour : gather;
          shape = { chip: later ? 2 : 1, chart: later ? 3 : 2, flood: 3 }[leg];
          wobble = (1 + 1.2 * Math.sin(p * Math.PI)) * balled;
          middle = [lerp(shape === 1 ? lens.x : a.x, b.x, swing), lerp(shape === 1 ? lens.y : a.y, b.y, swing)];
          high = Math.sin(swing * Math.PI) * 0.9;
          if (shape === 1) [bound, eps] = [7.4, lerp(1.8, 0.7, 1 - balled)];
          if (shape === 2) {
            const c = chipCamera({ width: chip.width, height: chip.height, yaw: 0, pitch: 0, pointer: { x: 0, y: 0, over: 0, inside: false } } as SceneFrame, 0);
            ({ far, scale } = lensOf(c.camera, c.target, CHIP_LENS, chip));
            set("uTarget", c.target);
            // It spins as it pours, and is still when it sets.
            const left = later ? 1 - ease(now, inside(span, 0.44, 0.82)) : -ease(now, inside(span, 0.17, 0.44));
            world = compose(spin([1, 0, 0], c.pitch), spin([0, 1, 0], c.yaw + left * 3.2));
            bound = 3;
          }
          if (shape === 3) {
            const c = chartLens(chart, bars);
            [far, scale, world, bound] = [c.far, c.scale, c.world, c.bound + 0.3];
            set("uTarget", c.target);
            set("uGrid", [bars.columns, bars.shares.length]);
            const count = bars.columns * bars.shares.length;
            bars.shares.flat().forEach((share, i) => {
              // The bars climb one after another, and shoot a little past their height.
              const t = later ? clamp((part(now, inside(span, 0.55, 0.8)) - ((i % bars.columns) / bars.columns) * 0.35) / 0.65) : 1 - gather;
              const over = later ? 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2 : t;
              if (i < Math.min(count, BARS)) set(`uBars[${i}]`, Math.max(0.03, share * c.tall * over));
            });
          }
          if (balled > 0.02) thrown.slice(0, 6).forEach((d, i) => {
            const go = Math.sin(clamp((p - 0.2) / 0.5) * Math.PI);
            const turnBy = d.angle + p * 5 * (i % 2 ? 1 : -1);
            drops.push([Math.cos(turnBy) * go * d.far * 0.85, Math.sin(turnBy) * go * d.far * 0.85 + high / 4, 0.2, d.size * 1.3 * go]);
          });
          const board2 = { ...board, height: Math.min(board.height, board.width * 0.62) };
          const from = leg === "chip" ? board2 : a;
          if (p < 0.21) punch(from, 1 - cover);
          else if (leg !== "flood") punch(b, ease(now, inside(span, 0.82, 1)));
        }

        const px = far / scale;
        const unit = size * px;
        // The website: the ball swells until it floods the screen, the page's parts rise out of it, and it drains away.
        if (leg === "flood" && part(now, at.flood) > 0.44) {
          const p = part(now, at.flood), [cx, cy] = [middle[0], middle[1] - high * 34];
          whole("uSheet", 1);
          set("uMiddle", [cx, up(cy)]);
          set("uOrb", [0, 0, 0, ball]);
          set("uFlood", lerp(ball, Math.hypot(width, height) * 0.72 + height * 0.1, part(p, [0.44, 0.66]) ** 2.2));
          const relief = ease(p, [0.6, 0.76]);
          set("uWobble", lerp(1, 0.35, relief) * ease(p, [0.44, 0.56]));
          set("uRelief", relief);
          if (relief > 0) {
            const pieces = [...(places.site.current?.firstElementChild?.querySelectorAll<HTMLElement>("[data-part]") ?? [])].filter((el) => el.offsetHeight > 4);
            for (let i = 0; i < PARTS; i++) {
              const s = pieces[i] && spotIn(places.site.current!, pieces[i]);
              set(`uParts[${i}]`, s ? [s.x, up(s.y), s.width / 2, s.height / 2] : [0, 0, 0, 0]);
            }
          }
          punch({ x: width / 2, y: height / 2, width: Math.max(width, height * 0.75), height }, ease(p, [0.8, 1]));
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          return;
        }

        drops.length = Math.min(drops.length, DROPS);
        drops.forEach((drop, i) => set(`uDrops[${i}]`, drop.map((v) => v * unit)));
        set("uCount", drops.length);
        turn(world);
        whole("uShape", shape);
        set("uMiddle", [middle[0], up(middle[1])]);
        set("uScale", scale);
        set("uFar", far);
        set("uUnit", unit);
        // Measured against the keyboard's units, so the ball is as high in every scene.
        const rise = high * 34 * px;
        set("uOrb", [0, leg === "land" ? high : rise, 0, ball * px]);
        const furthest = drops.reduce((most, [x, y, z, r]) => Math.max(most, Math.hypot(x, y, z) + r), shape ? 0 : 1.12);
        set("uBound", Math.max(furthest * unit, bound, ball * px + Math.max(rise, high * (leg === "land" ? 1 : 0)) + 0.1) + 0.05 * unit * wobble);
        set("uBall", balled);
        set("uForm", form);
        set("uEps", eps * px);
        set("uWobble", wobble);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      press() {
        splash = 0;
      },
      dispose() {
        following.stop();
        dispose();
      },
    };
  };

/** `story` is how many screens have been scrolled; timeline.ts says what happens when. */
export function Liquid({ story, logo, keyboard, chip, chart, site, bars, className }: Places & { story: React.RefObject<number>; bars: Bars; className?: string }) {
  const setup = React.useMemo(() => liquid(story, { logo, keyboard, chip, chart, site }, bars), [story, logo, keyboard, chip, chart, site, bars]);
  return <Scene label="The Shifu logo in liquid. Click to splash it, drag to turn it." setup={setup} drag yaw={-0.3} pitch={0.1} maxPitch={0.8} maxDpr={1.5} className={className} />;
}
