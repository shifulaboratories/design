"use client";
/**
 * Ferrofluid: a pool of black magnetic liquid. The cursor is the magnet: the surface swells towards it
 * and breaks into glossy spikes that follow it around, then melts flat again.
 *
 * Use when: an AI, audio, hardware or science product wants one dark, expensive image that reacts to people.
 *
 * Usage:
 * ```tsx
 * <Ferrofluid className="min-h-[560px]">
 *   <h1 className="display text-6xl">Feel the field</h1>
 * </Ferrofluid>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, liveValue, type LiveValue, type SceneSetup } from "@/lib/scene";
import { createPass } from "@/lib/shader";

export type FerrofluidProps = {
  /** Strength of the magnet, 0 to 1. Feed it a sound level or a live number to make the liquid react. */
  strength?: number;
  /** Tightness of the spikes, 1 is normal. Higher makes more, finer spikes. */
  detail?: number;
  /** Colour of the light it reflects: the theme's accent, or plain white. */
  light?: "accent" | "white";
  /** Shown above the pool. */
  children?: React.ReactNode;
  className?: string;
};

/** Points along each side of the surface. */
const GRID = 260;

/** The height of the liquid. Shared, so the lighting can feel the slope of the same surface it draws. */
const surface = `
uniform vec2 uMagnet, uLag; uniform float uPull, uBeat, uTime, uDetail, uRing;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/** Distance to the nearest spike, which sit in a honeycomb around the magnet. x is distance, yz the spike's place. */
vec3 comb(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(0.5, 0.8660254)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
  return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec3(length(h.xy), c.xy * s) : vec3(length(h.zw), (c.zw + 0.5) * s);
}
float edge(vec2 p) {
  float a = atan(p.y, p.x);
  return length(p) - 1.32 - 0.05 * sin(a * 3.0 + uTime * 0.25) - 0.035 * sin(a * 5.0 - uTime * 0.31 + 1.0) - 0.02 * sin(a * 9.0 + uTime * 0.4);
}
float height(vec2 p) {
  vec2 m = p - uMagnet;
  float near = dot(m, m);
  float size = 0.205 / uDetail;
  // The outer spikes trail behind when the magnet moves.
  vec2 q = p - mix(uMagnet, uLag, smoothstep(0.0, 0.5, near));
  float field = uPull * exp(-near * 1.7);
  // Spikes further out stand further apart.
  float r = length(q);
  q *= 1.0 / (1.0 + r * 0.3);
  vec3 spike = comb(q / size);
  float wobble = 1.0 + 0.1 * sin(uTime * 3.1 + hash(spike.yz) * 40.0) + uBeat * 0.35;
  float there = exp(-dot(spike.yz, spike.yz) * size * size * 3.6) * uPull;
  // The surface only breaks where the field is strong enough.
  float up = smoothstep(0.13, 0.5, there) * there * wobble;
  float d = spike.x / 0.5;
  // Sharp at the tip, and level with its neighbours at the foot.
  float foot = max(1.0 - d, 0.0);
  float cone = foot * foot * (0.55 + 0.45 * foot * foot);
  float h = field * 0.34 + up * cone * 0.62;
  h += 0.012 * sin(p.x * 3.0 + uTime * 0.7) * sin(p.y * 2.6 - uTime * 0.6);
  // A press sends one ring across the pool.
  float ring = sqrt(near) - uRing * 1.6;
  h += 0.07 * exp(-ring * ring * 60.0) * exp(-uRing * 2.0) * step(uRing, 3.0);
  // Held up by its own skin at the rim.
  float rim = clamp(-edge(p) / 0.3, 0.0, 1.0);
  return (h + 0.13) * (1.0 - (1.0 - rim) * (1.0 - rim) * (1.0 - rim));
}`;

const vertex = `${surface}
uniform vec2 uView; uniform float uTilt, uTurn, uZoom, uRise;
out vec2 vAt; out vec3 vWorld;
void main() {
  int cell = gl_VertexID / 6, k = gl_VertexID % 6;
  vec2 corner = k == 0 ? vec2(0, 0) : k == 1 || k == 3 ? vec2(1, 0) : k == 2 || k == 5 ? vec2(0, 1) : vec2(1, 1);
  vec2 p = (vec2(float(cell % ${GRID}), float(cell / ${GRID})) + corner) / ${GRID}.0 * 2.0 - 1.0;
  // More points in the middle, where the spikes are.
  p = p * (0.62 + 0.38 * p * p) * 1.68;
  vAt = p;
  vec3 w = vec3(p, height(p));
  vWorld = w;
  float c = cos(uTurn), s = sin(uTurn);
  w.xy = mat2(c, s, -s, c) * w.xy;
  float ct = cos(uTilt), st = sin(uTilt);
  vec3 v = vec3(w.x, w.y * st + w.z * ct, w.y * ct - w.z * st);
  float far = 4.6 + v.z;
  gl_Position = vec4(vec2(v.x, v.y + uRise * far * 0.2) * uZoom / uView * 2.0, (far - 2.0) / 6.0 * far, far);
}`;

const fragment = `${surface}
uniform vec3 uAccent, uBackground; uniform float uTilt, uTurn, uDark;
in vec2 vAt; in vec3 vWorld; out vec4 color;
/** A dark studio with softboxes, one of them coloured. */
vec3 studio(vec3 r) {
  vec3 c = vec3(0.012, 0.013, 0.017) + vec3(0.02, 0.023, 0.03) * smoothstep(-0.1, 1.0, r.z);
  float top = smoothstep(0.1, 0.0, abs(r.x * 0.9 + 0.32) - 0.2) * smoothstep(0.12, 0.0, abs(r.y + 0.02) - 0.3) * smoothstep(-0.75, -0.4, r.z);
  c += vec3(1.0, 0.99, 0.97) * 1.5 * top;
  float strip = smoothstep(0.05, 0.0, abs(r.x - 0.66) - 0.07) * smoothstep(0.2, 0.0, abs(r.y - 0.05) - 0.5) * smoothstep(-0.8, -0.45, r.z);
  c += uAccent * 2.1 * strip;
  float back = smoothstep(0.6, 0.95, r.y) * smoothstep(-0.3, 0.0, r.z) * smoothstep(0.42, 0.12, r.z);
  c += mix(uAccent, vec3(1.0), 0.25) * 0.75 * back;
  float left = smoothstep(0.06, 0.0, abs(r.x + 0.84) - 0.05) * smoothstep(-0.7, -0.3, r.z);
  c += vec3(0.6, 0.7, 0.9) * 0.6 * left;
  return c;
}
void main() {
  float e = 0.004, d = edge(vAt);
  float aa = fwidth(d);
  float a = smoothstep(aa, -aa, d);
  if (a <= 0.0) {
    // The pool's shadow on the table.
    float s = smoothstep(0.17, -0.02, d) * mix(0.3, 0.55, uDark);
    color = vec4(0.0, 0.0, 0.0, s);
    return;
  }
  float h = height(vAt);
  vec3 n = normalize(vec3(height(vAt - vec2(e, 0)) - height(vAt + vec2(e, 0)), height(vAt - vec2(0, e)) - height(vAt + vec2(0, e)), 2.0 * e));
  // The camera, in the pool's own space.
  float c = cos(uTurn), s = sin(uTurn);
  vec3 eye = vec3(0.0, -cos(uTilt), sin(uTilt)) * 4.6;
  eye.xy = mat2(c, -s, s, c) * eye.xy;
  vec3 view = normalize(eye - vWorld), r = reflect(-view, n);
  // Lights stay with the camera, so turning makes them slide.
  r.xy = mat2(c, s, -s, c) * r.xy;
  float fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(n, view), 0.0), 4.0);
  vec3 light = studio(r);
  // Valleys between spikes hardly see the room.
  float pit = clamp(0.4 + (h - 0.05) * 4.0 + n.z * 0.5, 0.0, 1.0);
  vec3 l = vec3(0.004, 0.0045, 0.006) + light * (0.5 + fresnel) * pit;
  l += uAccent * 0.05 * fresnel;
  l = l / (1.0 + l * 0.35);
  color = vec4(pow(l, vec3(1.0 / 2.0)) * a, a);
}`;

const pool =
  (strength: LiveValue<number>, detail: number, light: string): SceneSetup =>
  (canvas) => {
    const pass = createPass(canvas, fragment, vertex);
    if (!pass) return null;
    const { gl } = pass;
    const at = { x: 0, y: 0 };
    const lag = { x: 0, y: 0 };
    let pull = 0.5;
    let beat = 0;
    let pressed = -9;
    let kick = false;
    return {
      press: () => void (kick = true),
      draw(f) {
        if (kick) [kick, pressed, beat] = [false, f.time, 1];
        const zoom = Math.min(f.width / 0.72, f.height * 1.55);
        const tilt = 0.7;
        const rise = f.height > f.width * 0.55 ? -0.3 : -0.38;
        // Where the pointer meets the table.
        const x = (f.pointer.x - f.width / 2) / zoom;
        const y = (f.height / 2 - f.pointer.y) / zoom - rise * 0.2;
        const far = 4.6 / Math.max(0.2, 1 - (y * Math.cos(tilt)) / Math.sin(tilt));
        const [mx, my] = [x * far, (y * far) / Math.sin(tilt)];
        const out = Math.max(1, Math.hypot(mx, my) / 0.78);
        // Nobody there: the magnet wanders under the pool.
        const t = f.still ? 1.2 : f.time;
        const free = { x: 0.4 * Math.sin(t * 0.47 - 0.5), y: -0.12 + 0.26 * Math.sin(t * 0.71 + 0.6) };
        const over = f.still ? 0 : f.pointer.over;
        const goal = { x: free.x + (mx / out - free.x) * over, y: free.y + (my / out - free.y) * over };
        const ease = f.still ? 1 : 1 - Math.exp(-f.dt * 7);
        const slow = f.still ? 1 : 1 - Math.exp(-f.dt * 3.2);
        at.x += (goal.x - at.x) * ease;
        at.y += (goal.y - at.y) * ease;
        lag.x += (goal.x - lag.x) * slow;
        lag.y += (goal.y - lag.y) * slow;
        beat *= Math.exp(-f.dt * 3.4);
        const want = strength.get() * (0.88 + 0.12 * Math.sin(t * 1.1)) * (1 + over * 0.12);
        pull = f.still ? want : pull + (want - pull) * (1 - Math.exp(-f.dt * 6));
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const [ink, paper] = [f.colors.foreground.rgb, f.colors.background.rgb].map((c) => c[0] + c[1] + c[2]);
        pass.use(null, {
          uView: [f.width, f.height],
          uMagnet: [at.x, at.y],
          uLag: [lag.x, lag.y],
          uPull: pull,
          uBeat: beat,
          uTime: t,
          uDetail: detail,
          uRing: Math.min(9, f.time - pressed),
          uTilt: tilt,
          uTurn: 0,
          uZoom: zoom,
          uRise: rise,
          uAccent: light === "accent" ? f.colors.accent.rgb : [0.95, 0.96, 1],
          uDark: ink > paper ? 1 : 0,
        });
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, GRID * GRID * 6);
      },
      dispose: pass.dispose,
    };
  };

export function Ferrofluid({ strength = 0.85, detail = 1, light = "accent", children, className }: FerrofluidProps) {
  const [pull] = React.useState(() => liveValue(strength));
  React.useEffect(() => pull.set(Math.max(0, Math.min(1.2, strength))), [pull, strength]);
  const setup = React.useMemo(() => pool(pull, detail, light), [pull, detail, light]);
  return (
    <Scene
      setup={setup}
      fallback={<div className="absolute inset-x-[20%] bottom-[18%] h-1/3 rounded-[50%] bg-neutral-950" />}
      className={cn("@container flex min-h-[34rem] w-full flex-col items-center bg-background p-8 text-foreground", className)}
    >
      {children}
    </Scene>
  );
}
