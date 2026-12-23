"use client";
/**
 * FlowField: thousands of particles carried by invisible currents, leaving fine trails. The cursor
 * stirs them into a whirlpool and a click pushes them away.
 *
 * Use when: a hero about data, AI, climate or movement needs a backdrop that is alive but fine-grained.
 *
 * Usage:
 * ```tsx
 * <FlowField count={12000} className="min-h-[560px]">
 *   <h1 className="display text-6xl">Go with the flow</h1>
 * </FlowField>
 * ```
 */
import * as React from "react";
import type { SceneSetup } from "@/lib/scene";
import { ShaderScene, canDrawFloat, createInputs, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";

export type FlowFieldProps = {
  /** How many particles. */
  count?: number;
  /** Size of the currents, 1 is normal. */
  scale?: number;
  /** Speed of the particles, 1 is normal. */
  speed?: number;
  /** How long trails last, in seconds. */
  trail?: number;
  children?: React.ReactNode;
  className?: string;
};

/** Moves one particle and sizes its dot. The GPU keeps the result for the next frame. */
const move = `
layout(location = 0) in vec4 aDot; // x, y, age, seed
uniform vec2 uSize, uPointer, uPressAt; uniform float uDpr, uTime, uOver, uPress, uStep, uScale, uSpeed;
out vec4 vDot; out float vTone, vAlpha;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** Currents follow the level lines of this, so they never bunch up or run dry. */
float stream(vec2 p) {
  return noise(p + vec2(uTime * 0.03, 0.0)) + 0.42 * noise(p * 2.3 - vec2(0.0, uTime * 0.045) + 17.0);
}
void main() {
  vec2 at = aDot.xy;
  float age = aDot.z + uStep, seed = aDot.w, life = 3.0 + 6.0 * hash(vec2(seed, 1.0));
  bool lost = at.x < -30.0 || at.y < -30.0 || at.x > uSize.x + 30.0 || at.y > uSize.y + 30.0;
  if (age > life || lost) {
    float n = floor(uTime * 60.0);
    at = vec2(hash(vec2(seed, n)), hash(vec2(n * 0.37, seed + 3.0))) * (uSize + 40.0) - 20.0;
    age = 0.0;
  }
  vec2 p = at / (330.0 * uScale);
  const float e = 0.03;
  vec2 v = vec2(stream(p + vec2(0, e)) - stream(p - vec2(0, e)), stream(p - vec2(e, 0)) - stream(p + vec2(e, 0))) / (2.0 * e);
  v = v * 62.0 + vec2(16.0, 5.0);
  float depth = hash(vec2(seed, 7.0));
  v *= mix(0.55, 1.35, depth);
  vec2 d = at - uPointer;
  float near = exp(-dot(d, d) / 24000.0) * uOver;
  v = mix(v, vec2(-d.y, d.x) * 2.1 - d * 0.55, near * 0.85);
  vec2 k = at - uPressAt;
  float ring = length(k) - uPress * 520.0;
  v += normalize(k + 0.01) * 620.0 * exp(-ring * ring / 3000.0) * exp(-uPress * 1.6);
  at += v * uStep * uSpeed;
  vDot = vec4(at, age, seed);
  vTone = clamp(length(v) / 130.0 + (hash(vec2(seed, 4.0)) - 0.5) * 0.5, 0.0, 1.0);
  vAlpha = smoothstep(0.0, 0.7, age) * smoothstep(life, life - 0.9, age) * mix(0.3, 1.0, depth);
  gl_Position = vec4(at / uSize * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = mix(1.0, 2.1, depth * depth) * uDpr;
}`;

const dot_ = `
in float vTone, vAlpha; out vec4 color;
void main() {
  float a = smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5)) * vAlpha;
  color = vec4(a * vTone, 0.0, 0.0, a);
}`;

const fade = `uniform sampler2D uLast; uniform float uKeep; out vec4 color;
void main() { color = texelFetch(uLast, ivec2(gl_FragCoord.xy), 0) * uKeep; }`;

const show = `
uniform sampler2D uTrails;
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  vec4 t = texture(uTrails, at / uSize);
  float tone = t.r / max(t.a, 1e-4), much = 1.0 - exp(-t.a * 1.15);
  vec3 slow = mix(uBackground, hue(uAccent, -0.75), 0.85), fast = uDark > 0.5 ? mix(uAccent, vec3(1.0), 0.35) : uAccent;
  vec3 ink = mix(slow, uAccent, smoothstep(0.15, 0.5, tone));
  ink = mix(ink, fast, smoothstep(0.5, 0.9, tone));
  // A faint glow gathers where the currents are strong.
  float glow = smoothstep(0.35, 0.85, fbm(at / 260.0 + uTime * 0.015));
  vec3 c = mix(uBackground, uAccent, glow * (uDark > 0.5 ? 0.1 : 0.07));
  c = mix(c, ink, much * (1.0 - calm(at) * 0.86));
  paint(c);
}`;

const field =
  (count: number, scale: number, speed: number, trail: number): SceneSetup =>
  (canvas, root) => {
    const mover = createPass(canvas, dot_, move);
    const fader = createPass(canvas, fade);
    const screen = createPass(canvas, shaderInputs + show);
    if (!mover || !fader || !screen || !canDrawFloat(mover.gl)) return null;
    const { gl } = mover;
    // Particle positions never leave the GPU, so the count hardly matters to the page.
    gl.transformFeedbackVaryings(mover.program, ["vDot"], gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(mover.program);
    const start = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) start.set([-999, -999, 0, i % 4096 + i / count], i * 4);
    const buffers = [0, 1].map(() => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, start, gl.DYNAMIC_COPY);
      return b;
    });
    const inputs = createInputs(root);
    let trails: [Target, Target] | null = null;
    let shape = "";
    let sharp = 1;
    let warm = 0;

    /** Moves every particle by `dt`. `faded` is how much time the trails fade by; 0 leaves them alone. */
    const step = (values: ReturnType<typeof inputs.read>, dt: number, faded = dt) => {
      gl.disable(gl.BLEND);
      if (faded) {
        fader.use(trails![1], { uKeep: Math.exp(-faded / trail) }, { uLast: trails![0].texture });
        fader.fill();
        trails!.reverse();
      }
      mover.use(trails![0], { ...values, uDpr: sharp, uStep: dt, uScale: scale, uSpeed: speed });
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buffers[1]);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.endTransformFeedback();
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      gl.disableVertexAttribArray(0);
      gl.disable(gl.BLEND);
      buffers.reverse();
    };

    return {
      press: inputs.press,
      draw(f) {
        const values = inputs.read(f);
        // Trails keep their own resolution, so they survive when the scene drops to fewer pixels.
        const next = `${f.width}x${Math.round(f.height / 60)}`;
        if (next !== shape) {
          shape = next;
          sharp = f.dpr;
          trails?.forEach((t) => freeTarget(gl, t));
          trails = [0, 1].map(() => createTarget(gl, canvas.width, canvas.height)) as [Target, Target];
          // Open on finished trails instead of an empty page.
          warm = 110;
          for (const b of buffers) {
            gl.bindBuffer(gl.ARRAY_BUFFER, b);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, start);
          }
        }
        // Fading covers the whole canvas, so do it once every ten steps here: without a graphics card, more freezes the page.
        for (; warm > 0; warm--) step({ ...values, uOver: 0, uPress: 100, uTime: Math.max(0, f.time - warm / 60) }, 1 / 60, warm % 10 ? 0 : 10 / 60);
        // Several small steps on a slow frame, so trails stay lines instead of dots.
        const steps = Math.min(3, Math.round(f.dt * 60)) || (f.dt ? 1 : 0);
        for (let i = 0; i < steps; i++) step(values, f.dt / steps);
        screen.use(null, values, { uTrails: trails![0].texture });
        screen.fill();
      },
      dispose() {
        inputs.dispose();
        screen.dispose();
      },
    };
  };

export function FlowField({ count = 9000, scale = 1, speed = 1, trail = 1.1, children, className }: FlowFieldProps) {
  const setup = React.useMemo(() => field(count, scale, speed, trail), [count, scale, speed, trail]);
  return (
    <ShaderScene setup={setup} maxDpr={1.5} stillTime={6} className={className}>
      {children}
    </ShaderScene>
  );
}
