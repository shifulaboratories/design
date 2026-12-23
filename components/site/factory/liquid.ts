import { createProgram, fullScreenVertex, type SceneFrame } from "@/lib/scene";
import { compose, spin, type Vec3 } from "@/lib/solids";
import type { Camera } from "./camera";

/** One mould's worth of liquid: its middle, half sizes and corner radius. */
export type Pool = { at: Vec3; half: Vec3; round: number };

export type Liquid = {
  /** 0 is the logo, 1 is the liquid sitting in the tank. */
  melt: number;
  mark: Vec3;
  size: number;
  turn: { yaw: number; pitch: number; roll: number };
  tank: Pool;
  /** The falling stream, from its top to its bottom. Nothing falls when they meet. */
  stream: [top: number, bottom: number];
  pools: [Pool | null, Pool | null];
  /** Seconds since the last splash. */
  splash: number;
  /** A loose drop: its place and size. */
  drop: [number, number, number, number];
};

/**
 * All the liquid in the factory, ray-marched as one shape so the logo, the tank, the stream and the moulds
 * melt into each other. It writes depth, so it sits properly among the solid machines drawn before it.
 */
const fragment = `
uniform mat4 uView; uniform mat3 uSpin;
uniform vec3 uEye, uRight, uUp, uToward, uLow, uHigh, uColor;
uniform vec2 uSize, uMiddle; uniform float uFocal, uPixel, uTime, uMelt, uUnit, uRing;
uniform vec3 uMark, uTank, uTankHalf; uniform vec2 uStream;
uniform vec4 uPoolA, uPoolB, uDrop; uniform vec3 uHalfA, uHalfB;
out vec4 color;

float blend(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float box(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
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
float map(vec3 p) {
  vec3 q = p - uMark;
  float ball = smoothstep(0.0, 0.45, uMelt), set = smoothstep(0.55, 1.0, uMelt), d = 1e3;
  if (ball < 1.0) d = mark(q * uSpin / uUnit) * uUnit;
  if (ball > 0.0 && set < 1.0) {
    // Falling, it stretches into a drop.
    float fall = sin(clamp((uMelt - 0.35) / 0.4, 0.0, 1.0) * 3.14159);
    vec3 e = q; e.y -= max(e.y, 0.0) * 0.45 * fall; e.xz *= 1.0 + 0.25 * fall * smoothstep(-0.4, 1.4, q.y);
    d = mix(d, length(e) - uUnit * 0.52, ball);
  }
  if (set > 0.0) d = mix(d, box(p - uTank, uTankHalf, min(0.2, uTankHalf.y)), set);
  float calm = 1.0 - set * 0.75;
  d += calm * uUnit * (sin(q.x * 2.9 + uTime * 1.3) * sin(q.y * 2.6 - uTime * 1.6) * 0.03 + sin(q.x * 5.0 - uTime * 2.1 + q.z * 3.4) * sin(q.y * 4.2 + uTime * 1.7) * 0.01);
  if (uRing < 3.0) { float far = length(q) / uUnit, at = far - uRing * 1.5; d += (1.0 - ball) * uUnit * 0.06 * sin(at * 15.0) * exp(-at * at * 9.0 - uRing * 1.6); }
  if (uDrop.w > 0.0) d = blend(d, length(p - uDrop.xyz) - uDrop.w, 0.22);
  float pour = 1e3;
  if (uHalfA.y > 0.0) {
    vec3 s = p - uPoolA.xyz;
    float far = length(p.xz);
    // Rings run out from where the stream lands.
    float ripple = uStream.x > uStream.y ? 0.022 * sin(far * 13.0 - uTime * 11.0) * exp(-far * 1.5) * step(0.0, s.y) : 0.0;
    pour = box(s, uHalfA, uPoolA.w) + ripple;
  }
  if (uStream.x > uStream.y + 0.02) {
    float t = clamp((uStream.x - p.y) / max(uStream.x - uStream.y, 0.01), 0.0, 1.0);
    float y = p.y - clamp(p.y, uStream.y + 0.1, uStream.x);
    vec2 way = 0.025 * vec2(sin(p.y * 4.0 + uTime * 6.0), cos(p.y * 3.3 + uTime * 5.0)) * t;
    float r = 0.17 - 0.06 * t + 0.014 * sin(p.y * 9.0 + uTime * 14.0);
    pour = blend(pour, (length(vec3(p.x - way.x, y, p.z - way.y)) - r) * 0.85, 0.34);
  }
  if (uHalfB.y > 0.0) pour = min(pour, box(p - uPoolB.xyz, uHalfB, uPoolB.w));
  return min(d, pour);
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.012;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
/** The room it reflects: a tall window, a long strip light and a soft ceiling. */
float room(vec3 r) {
  float window = smoothstep(0.34, 0.27, abs(r.x + 0.5)) * smoothstep(0.36, 0.29, abs(r.y - 0.42));
  window *= 1.0 - 0.75 * smoothstep(0.025, 0.012, abs(r.x + 0.5));
  float strip = smoothstep(0.09, 0.05, abs(r.x - 0.74)) * smoothstep(-0.75, -0.6, r.y) * smoothstep(0.75, 0.6, r.y);
  return window * 2.2 + strip * 1.5 + smoothstep(0.72, 0.95, r.y) * 1.1 + 0.16 + 0.2 * smoothstep(-0.3, 0.9, r.y);
}
void main() {
  vec2 ndc = gl_FragCoord.xy / uSize * 2.0 - 1.0 - uMiddle;
  vec3 dir = normalize(uRight * ndc.x * uSize.x / uSize.y / uFocal + uUp * ndc.y / uFocal - uToward);
  vec3 a = (uLow - uEye) / dir, b = (uHigh - uEye) / dir, lo = min(a, b), hi = max(a, b);
  float t = max(max(lo.x, lo.y), lo.z), end = min(min(hi.x, hi.y), hi.z), near = 1e3, best = t;
  if (t > end) discard;
  for (int i = 0; i < 80 && t < end; i++) {
    float d = map(uEye + dir * t);
    if (d / t < near) { near = d / t; best = t; }
    if (d < 0.002) break;
    t += max(d * 0.8, 0.004);
  }
  float cover = 1.0 - smoothstep(0.0003, 0.0003 + uPixel * 1.5, near);
  if (cover <= 0.01) discard;
  vec3 p = uEye + dir * best, n = normalAt(p), r = reflect(dir, n);
  // Seen from the front, so the reflections stay put while the camera moves.
  vec3 s = vec3(dot(r, uRight), dot(r, uUp), dot(r, uToward));
  float fresnel = pow(1.0 - max(dot(n, -dir), 0.0), 4.0);
  float lit = dot(n, normalize(vec3(-0.36, 1.0, 0.42))) * 0.5 + 0.5;
  float open = clamp(0.35 + map(p + n * 0.3) / 0.3 * 0.65, 0.0, 1.0);
  vec3 deep = uColor * uColor * vec3(0.62, 0.5, 0.5);
  vec3 c = mix(deep, uColor, smoothstep(0.1, 0.85, lit * open)) + uColor * fresnel * 0.35;
  c += room(s) * (0.13 + fresnel * 0.55) * mix(0.5, 1.0, open);
  c = c / (1.0 + max(c - 0.85, 0.0) * 0.7);
  color = vec4(clamp(c, 0.0, 1.0) * cover, cover);
  vec4 clip = uView * vec4(p, 1.0);
  gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0.0, 1.0);
}`;

/** Shares the canvas with the solids: call `draw` right after theirs. */
export function createLiquid(canvas: HTMLCanvasElement) {
  const made = createProgram(canvas, fullScreenVertex, fragment);
  if (!made) return null;
  const { gl, program, set } = made;
  const empty = gl.createVertexArray();
  const mat = (name: string) => gl.getUniformLocation(program, name);
  const at = { view: mat("uView"), spin: mat("uSpin") };

  return (f: SceneFrame, camera: Camera, l: Liquid) => {
    const low: Vec3 = [1e3, 1e3, 1e3], high: Vec3 = [-1e3, -1e3, -1e3];
    const cover = (p: Vec3, half: Vec3) => p.forEach((v, i) => {
      low[i] = Math.min(low[i], v - half[i] - 0.12);
      high[i] = Math.max(high[i], v + half[i] + 0.12);
    });
    const ball = l.size * 1.12;
    if (l.melt < 1) cover(l.mark, [ball, ball * (l.melt > 0.3 ? 1.25 : 1), ball]);
    if (l.melt > 0.5) cover(l.tank.at, l.tank.half);
    if (l.drop[3]) cover(l.drop.slice(0, 3) as Vec3, [0.3, 0.3, 0.3]);
    const [top, bottom] = l.stream;
    if (top > bottom) cover([0, (top + bottom) / 2, 0], [0.4, (top - bottom) / 2 + 0.2, 0.4]);
    for (const pool of l.pools) if (pool) cover(pool.at, pool.half);

    // Only touch the pixels the liquid can be on.
    const scale = canvas.width / f.width;
    const spots = Array.from({ length: 8 }, (_, i) => camera.project([i & 1 ? high[0] : low[0], i & 2 ? high[1] : low[1], i & 4 ? high[2] : low[2]]));
    const xs = spots.map((s) => s[0]), ys = spots.map((s) => s[1]);
    const x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(f.width, Math.max(...xs));
    const y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(f.height, Math.max(...ys));
    if (x1 <= x0 || y1 <= y0) return;

    gl.useProgram(program);
    gl.bindVertexArray(empty);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.floor(x0 * scale), Math.floor((f.height - y1) * scale), Math.ceil((x1 - x0) * scale) + 1, Math.ceil((y1 - y0) * scale) + 1);
    gl.uniformMatrix4fv(at.view, false, camera.matrix);
    const { yaw, pitch, roll } = l.turn;
    gl.uniformMatrix3fv(at.spin, false, compose(compose(spin([1, 0, 0], pitch), spin([0, 1, 0], yaw)), spin([0, 0, 1], roll)).flat());
    set("uEye", camera.eye);
    set("uRight", camera.right);
    set("uUp", camera.up);
    set("uToward", camera.toward);
    set("uLow", low);
    set("uHigh", high);
    set("uColor", f.colors.accent.rgb);
    set("uSize", [canvas.width, canvas.height]);
    set("uMiddle", camera.middle);
    set("uFocal", camera.focal);
    set("uPixel", 2 / (camera.focal * canvas.height));
    set("uTime", f.time);
    set("uMelt", l.melt);
    set("uUnit", l.size);
    set("uRing", l.splash);
    set("uMark", l.mark);
    set("uTank", l.tank.at);
    set("uTankHalf", l.tank.half);
    set("uStream", l.stream);
    set("uDrop", l.drop);
    l.pools.forEach((pool, i) => {
      set(`uPool${"AB"[i]}`, pool ? [...pool.at, pool.round] : [0, 0, 0, 0]);
      set(`uHalf${"AB"[i]}`, pool ? pool.half : [0, 0, 0]);
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  };
}
