"use client";
/**
 * SmokeWord: a word or logo made of real, curling smoke. The cursor blows it away, and it gathers back
 * into shape when you stop. A click is a hard puff.
 *
 * Use when: a launch, a 404, a coming-soon page or an after-dark brand wants one word people will play with.
 *
 * Usage:
 * ```tsx
 * <SmokeWord text="Midnight" className="min-h-[420px]" />
 * ```
 */
import * as React from "react";
import { seeded, type SceneSetup } from "@/lib/scene";
import { canDrawFloat, createInputs, createPass, createTarget, freeTarget, shaderInputs, ShaderScene, type Target } from "@/lib/shader";
import { drawOutline, sketch } from "@/lib/shapes";

export type SmokeWordProps = {
  /** One short word reads best. Read out by screen readers. */
  text: string;
  /** The `d` of an SVG path to draw instead of the word. */
  path?: string;
  viewBox?: string;
  /** Neutral smoke, or smoke lit in the theme's accent. */
  tint?: "neutral" | "accent";
  /** How much smoke drifts off the letters, 0 to 1. */
  drift?: number;
  /** Heading level the text is given, or a plain paragraph. */
  as?: "h1" | "h2" | "h3" | "p";
  /** Content under the word. */
  children?: React.ReactNode;
  className?: string;
};

/** Moves one speck of smoke and sizes its dot. The GPU keeps the result for the next frame. */
const moveShader = `
layout(location = 0) in vec4 aSpeck; // x, y, age, seed; lengths are in heights
layout(location = 1) in vec2 aHome;
uniform sampler2D uWind; uniform vec2 uSize; uniform float uClock, uDrift, uStep, uDot;
out vec4 vSpeck; out float vThick;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** The curl of a noise field never bunches up, so the smoke swirls instead of clumping. */
vec2 eddy(vec2 p) {
  const float e = 0.02;
  return vec2(noise(p + vec2(0, e)) - noise(p - vec2(0, e)), noise(p - vec2(e, 0)) - noise(p + vec2(e, 0))) / (2.0 * e);
}
void main() {
  vec2 at = aSpeck.xy;
  float seed = aSpeck.w, age = aSpeck.z + uStep, kind = hash(vec2(seed, 3.0));
  // Most specks stay to hold the letters. A few live long and trail away.
  float life = mix(1.3, 6.0, kind * kind) * (0.45 + uDrift);
  if (age > life) { at = aHome; age = 0.0; }
  vec2 wind = texture(uWind, at / vec2(uSize.x / uSize.y, 1.0)).xy;
  float loose = smoothstep(0.0, 2.2, age);
  vec2 v = eddy(at * 3.4 + vec2(0.0, -uClock * 0.25)) * 0.05 + eddy(at * 9.0 + vec2(5.0, -uClock * 0.45)) * 0.03 + eddy(at * 24.0 + vec2(9.0, -uClock * 0.6)) * 0.008;
  v += vec2(0.02 * sin(uClock * 0.4), 0.075);
  // A gust is never even: some specks are carried far, others hardly move.
  float push = length(wind);
  wind = wind * (0.25 + 1.3 * noise(at * 7.0 + seed * 0.0001 + uClock)) + eddy(at * 6.0 + uClock * 0.7) * push * 0.5 + (vec2(hash(vec2(seed, 5.0)), hash(vec2(seed, 6.0))) - 0.5) * push * 0.7;
  at += (v * (0.1 + loose * 1.5) + wind) * uStep;
  vSpeck = vec4(at, age, seed);
  float gone = age / life;
  vThick = smoothstep(0.0, 0.12, gone) * (1.0 - gone) * (1.0 - gone * 0.5) / (1.0 + length(wind) * 1.5);
  gl_Position = vec4(at / vec2(uSize.x / uSize.y, 1.0) * 2.0 - 1.0, 0.0, 1.0);
  // Smoke spreads as it ages.
  gl_PointSize = uDot * (1.0 + loose * 2.4) * (0.8 + 0.5 * hash(vec2(seed, 8.0)));
  vThick /= (1.0 + loose * 2.4) * (1.0 + loose * 2.4);
}`;

const speckShader = `
in float vThick; uniform float uEach; out vec4 color;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float a = max(0.0, exp(-dot(p, p) * 14.0) - 0.03);
  color = vec4(a * vThick * uEach, 0.0, 0.0, 1.0);
}`;

const windShader = `
uniform sampler2D uA; uniform vec2 uCell; uniform vec4 uLine; uniform float uBlow;
void main() {
  vec2 uv = gl_FragCoord.xy * uCell, k = vec2(uSize.x / uSize.y, 1.0);
  vec2 v = texture(uA, uv - texture(uA, uv).xy / k * 0.01667).xy;
  // Spread a little, so a gust widens as it slows.
  v = mix(v, (texture(uA, uv + vec2(uCell.x, 0)).xy + texture(uA, uv - vec2(uCell.x, 0)).xy + texture(uA, uv + vec2(0, uCell.y)).xy + texture(uA, uv - vec2(0, uCell.y)).xy) * 0.25, 0.35) * 0.965;
  vec2 p = (uv - uLine.xy) * k, d = (uLine.zw - uLine.xy) * k;
  vec2 near = p - d * clamp(dot(p, d) / max(dot(d, d), 1e-8), 0.0, 1.0);
  v += (d * 26.0 + near * length(d) * 90.0) * exp(-dot(near, near) / 0.0042);
  vec2 out_ = (uv - uPressAt / uSize) * k;
  v += normalize(out_ + 1e-5) * uBlow * exp(-dot(out_, out_) / 0.03);
  color = vec4(clamp(v, -1.6, 1.6), 0.0, 1.0);
}`;

const showShader = `
uniform sampler2D uA; uniform vec2 uCell; uniform float uTint;
float thick(vec2 uv) { return texture(uA, uv).r; }
void main() {
  vec2 at = gl_FragCoord.xy / uDpr, uv = at / uSize;
  float d = thick(uv);
  vec2 slope = vec2(thick(uv + vec2(uCell.x * 2.0, 0)) - thick(uv - vec2(uCell.x * 2.0, 0)), thick(uv + vec2(0, uCell.y * 2.0)) - thick(uv - vec2(0, uCell.y * 2.0)));
  // Light from the top left has to get through the smoke in front of it.
  vec2 light = uPointer / uSize - uv;
  vec2 dir = mix(normalize(vec2(-0.5, 0.85)), normalize(light + 1e-4), uOver * 0.6);
  float shade = 0.0;
  for (float i = 1.0; i < 6.0; i++) shade += thick(uv + dir * vec2(uSize.y / uSize.x, 1.0) * i * 0.012);
  float lit = exp(-shade * 0.42) + 0.35 * clamp(-dot(slope, dir) * 0.9, -0.35, 0.7);
  float body = 1.0 - exp(-d * 2.1);
  vec3 c;
  if (uDark > 0.5) {
    vec3 cool = mix(uForeground, uAccent, 0.05), deep = mix(mix(uBackground, uForeground, 0.22), uAccent, 0.12);
    vec3 warm = mix(uAccent, vec3(1.0), 0.45);
    vec3 pale = mix(mix(deep, cool, clamp(0.25 + lit, 0.0, 1.0)), mix(uAccent * 0.45, warm, clamp(lit, 0.0, 1.2)), uTint);
    c = mix(uBackground, pale, body);
    c += uAccent * 0.05 * exp(-length(light * vec2(uSize.x / uSize.y, 1.0)) * 5.0) * uOver;
  } else {
    vec3 soot = mix(uForeground, uAccent * 0.55, 0.12 + uTint * 0.88);
    c = mix(uBackground, mix(soot, mix(soot, uBackground, 0.45), clamp(lit * 0.75, 0.0, 1.0)), body);
  }
  paint(c);
}`;

/** Specks of smoke. They never leave the GPU, so the count costs the page nothing. */
const COUNT = 42000;

const smoke =
  (text: string, path: string | undefined, viewBox: string | undefined, tint: string, drift: number): SceneSetup =>
  (canvas, root) => {
    const wind = createPass(canvas, shaderInputs + windShader);
    const move = createPass(canvas, speckShader, moveShader);
    const show = createPass(canvas, shaderInputs + showShader);
    if (!wind || !move || !show || !canDrawFloat(show.gl)) return null;
    const { gl } = show;
    gl.transformFeedbackVaryings(move.program, ["vSpeck"], gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(move.program);
    const input = createInputs(root);
    const home = gl.createBuffer();
    const specks = [gl.createBuffer(), gl.createBuffer()];
    let air: Target[] = [];
    let cloud: Target | null = null;
    let shape = "";
    let share = 1;
    let clock = 0;
    let hand = [0, 0];

    const build = (width: number, height: number, font: string) => {
      air.forEach((t) => freeTarget(gl, t));
      if (cloud) freeTarget(gl, cloud);
      const aspect = width / height;
      air = [0, 1].map(() => createTarget(gl, Math.round(72 * aspect), 72));
      // The smoke is soft, so it doesn't need every pixel of a sharp screen.
      const tall = Math.round(Math.min(height, 380, 800 / aspect));
      cloud = createTarget(gl, Math.round(tall * aspect), tall);
      const ctx = sketch(Math.round(300 * aspect), 300);
      drawOutline(ctx, { path, viewBox, text }, font, aspect > 1.4 ? 0.8 : 0.86, 700);
      const { data, width: w, height: h } = ctx.getImageData(0, 0, ctx.canvas.width, 300);
      const inside: number[] = [];
      for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] > 127) inside.push(i);
      share = inside.length / (w * h);
      const random = seeded(5);
      const homes = new Float32Array(COUNT * 2);
      const start = new Float32Array(COUNT * 4);
      for (let i = 0; i < COUNT; i++) {
        const cell = inside[Math.floor(random() * inside.length)] ?? 0;
        const x = ((cell % w) + random()) / h;
        const y = 1 - (Math.floor(cell / w) + random()) / h;
        homes.set([x, y], i * 2);
        start.set([x, y, random() * 5, (i % 4096) + i / COUNT], i * 4);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, home);
      gl.bufferData(gl.ARRAY_BUFFER, homes, gl.STATIC_DRAW);
      for (const b of specks) {
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, start, gl.DYNAMIC_COPY);
      }
    };

    return {
      press: input.press,
      draw(f) {
        const values = input.read(f);
        const next = `${Math.round(f.width / 24)}x${Math.round(f.height / 24)} ${f.font} ${document.fonts?.status}`;
        const step = (dt: number, line: number[], blow = 0, seen = true) => {
          clock += dt;
          gl.disable(gl.BLEND);
          wind.use(air[1], { ...values, uCell: [1 / air[1].width, 1 / air[1].height], uLine: line, uBlow: blow }, { uA: air[0].texture });
          wind.fill();
          air.reverse();
          const dot = cloud!.height / 40;
          move.use(
            cloud,
            { uSize: values.uSize, uClock: clock, uDrift: drift, uStep: dt, uDot: dot, uEach: (share * cloud!.width * cloud!.height * 13) / (COUNT * dot * dot) },
            { uWind: air[0].texture },
          );
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          for (const [slot, size, b] of [[0, 4, specks[0]], [1, 2, home]] as const) {
            gl.bindBuffer(gl.ARRAY_BUFFER, b);
            gl.enableVertexAttribArray(slot);
            gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0);
          }
          gl.bindBuffer(gl.ARRAY_BUFFER, null);
          gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, specks[1]);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          // Specks can be moved without being drawn, which is far quicker.
          if (!seen) gl.enable(gl.RASTERIZER_DISCARD);
          gl.beginTransformFeedback(gl.POINTS);
          gl.drawArrays(gl.POINTS, 0, COUNT);
          gl.endTransformFeedback();
          gl.disable(gl.RASTERIZER_DISCARD);
          gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
          gl.disableVertexAttribArray(0);
          gl.disableVertexAttribArray(1);
          gl.disable(gl.BLEND);
          specks.reverse();
        };
        const at = [f.pointer.x / f.width, 1 - f.pointer.y / f.height];
        if (next !== shape) {
          shape = next;
          build(f.width, f.height, f.font);
          // Start with the smoke already hanging in the air.
          for (let i = 1; i <= 36; i++) step(1 / 12, [0, 0, 0, 0], 0, i === 36);
          hand = at;
        }
        if (f.dt) {
          const near = f.pointer.inside && Math.hypot(at[0] - hand[0], at[1] - hand[1]) < 0.5;
          step(f.dt, near ? [...hand, ...at] : [0, 0, 0, 0], (values.uPress as number) < 0.09 ? 30 * f.dt : 0);
          hand = at;
        }
        show.use(null, { ...values, uCell: [1 / cloud!.width, 1 / cloud!.height], uTint: tint === "accent" ? 1 : 0 }, { uA: cloud!.texture });
        show.fill();
      },
      dispose() {
        input.dispose();
        show.dispose();
      },
    };
  };

export function SmokeWord({ text, path, viewBox, tint = "neutral", drift = 0.6, as: Tag = "h2", children, className }: SmokeWordProps) {
  const setup = React.useMemo(() => smoke(text, path, viewBox, tint, drift), [text, path, viewBox, tint, drift]);
  return (
    <div className="relative w-full">
      <Tag className="sr-only">{text}</Tag>
      <ShaderScene setup={setup} maxDpr={1.5} stillTime={3} className={className} />
      {children && <div className="pointer-events-none absolute inset-x-0 bottom-0 grid justify-items-center p-6 text-foreground *:pointer-events-auto">{children}</div>}
    </div>
  );
}
