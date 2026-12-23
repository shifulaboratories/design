"use client";
/**
 * DitherWave: a sun over a rolling sea, drawn in chunky dithered pixels like an old computer screen.
 *
 * Use when: a product with a retro, gaming or developer feel wants a hero with movement and few colours.
 *
 * Usage:
 * ```tsx
 * <DitherWave pixel={4} className="min-h-[560px]">
 *   <h1 className="display text-6xl">Press start</h1>
 * </DitherWave>
 * ```
 */
import * as React from "react";
import type { SceneSetup } from "@/lib/scene";
import { ShaderScene, canDrawFloat, createInputs, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";

export type DitherWaveProps = {
  /** Size of one pixel. */
  pixel?: number;
  /** Height of the waves, 1 is normal. */
  height?: number;
  /** Where the sun sits, from 0 to 1 across. */
  sun?: number;
  /** Speed of the sea, 1 is normal. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

/** First pass, one pixel per chunky pixel: the scene in smooth greys. Red is ink, green is accent. */
const scene = `
uniform float uPixel, uHeight, uSun, uSpeed;
float sea(vec2 p, float t) {
  p += vec2(sin(p.y * 0.35 + t * 0.2), cos(p.x * 0.3)) * 0.6;
  float h = sin(p.x * 0.55 + p.y * 0.8 + t * 1.1) * 0.5 + sin(p.x * -0.75 + p.y * 0.45 + t * 0.8 + 1.0) * 0.36;
  h += sin(p.x * 1.3 + p.y * 1.7 + t * 1.7) * 0.15 + sin(p.x * -2.3 + p.y * 1.1 + t * 1.4) * 0.09;
  return h * uHeight;
}
void main() {
  vec2 at = gl_FragCoord.xy * uPixel;
  float tall = max(uSize.y, 1.0), wide = uSize.x / tall, t = uTime * uSpeed;
  vec2 v = vec2((at.x / uSize.x - 0.5) * wide, at.y / tall - 0.44);
  vec2 sun = vec2((uSun - 0.5) * wide, 0.13 + sin(t * 0.13) * 0.02);
  float ink = 0.0, glow = 0.0;

  // Sky: the disc, its glow, and thin bands of cloud across it.
  float r = length(v - sun);
  float cloud = smoothstep(0.55, 0.85, fbm(vec2(v.x * 1.5 - t * 0.02, v.y * 9.0) + 3.0));
  glow = smoothstep(0.205, 0.198, r) * (0.62 + 0.55 * smoothstep(-0.2, 0.2, v.y - sun.y));
  glow += exp(-max(r - 0.2, 0.0) * 5.0) * 0.3 * step(0.2, r);
  glow *= 1.0 - cloud * 0.75;
  ink = cloud * 0.16 * smoothstep(0.62, 0.1, v.y);

  // Sea: walk each line of sight down until it meets the water.
  vec3 eye = vec3(0.0, 1.9, 0.0), ray = normalize(vec3(v.x, v.y, 0.9));
  vec2 swim = vec2(0.0, t * 0.7);
  float far = 0.0, stride = 0.0;
  bool hit = false;
  if (v.y < 0.16) for (int i = 0; i < 60; i++) {
    vec3 p = eye + ray * far;
    float gap = p.y - sea(p.xz + swim, t);
    if (gap < 0.01 + far * 0.002) { hit = true; break; }
    if (far > 60.0) break;
    far += stride = max(0.02, gap * 0.55);
  }
  if (hit) {
    vec3 p = eye + ray * far;
    float e = 0.03 + far * 0.012, h = sea(p.xz + swim, t);
    vec3 n = normalize(vec3(h - sea(p.xz + swim + vec2(e, 0), t), e, h - sea(p.xz + swim + vec2(0, e), t)));
    // The cursor and clicks trouble the water.
    vec2 d = at - uPointer;
    float ring = length(at - uPressAt) - uPress * 300.0;
    float stir = sin(length(d) * 0.13 - uTime * 8.0) * exp(-dot(d, d) / 9000.0) * uOver;
    stir += sin(ring * 0.1) * exp(-ring * ring / 3000.0) * exp(-uPress * 1.2) * 1.4;
    n = normalize(n + vec3(stir * 0.5, 0.0, stir * 0.25));
    vec3 light = normalize(vec3(sun.x, 0.3, 1.0)), back = reflect(ray, n);
    float face = pow(1.0 - max(dot(n, -ray), 0.0), 2.0), mist = exp(-far * 0.04);
    ink = mix(0.28, 0.06 + 0.86 * smoothstep(0.1, 0.75, dot(n, normalize(vec3(-0.5, 0.72, -0.45)))), mist);
    ink = mix(ink, 1.0, smoothstep(0.62, 1.0, h / max(uHeight, 0.1)) * 0.5 * mist);
    glow = pow(max(dot(back, light), 0.0), 14.0) * (0.55 + face) * 1.3;
    ink *= 1.0 - min(glow, 1.0) * 0.7;
  }
  color = vec4(ink, glow, 0.0, 1.0);
}`;

/** Second pass: each grey becomes a pattern of full pixels, by an 8 by 8 ordered matrix. */
const dither = `
uniform sampler2D uScene; uniform float uPixel;
float order(ivec2 p) {
  int v = 0, x = p.x ^ p.y;
  for (int i = 0; i < 3; i++) v |= (((x >> i) & 1) << (5 - 2 * i)) | (((p.y >> i) & 1) << (4 - 2 * i));
  return (float(v) + 0.5) / 64.0;
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  ivec2 id = ivec2(floor(at / uPixel));
  vec2 s = texelFetch(uScene, min(id, textureSize(uScene, 0) - 1), 0).rg;
  float quiet = calm((vec2(id) + 0.5) * uPixel), need = order(id);
  s *= 1.0 - quiet * 0.82;
  vec3 c = uBackground;
  vec3 shade = mix(uBackground, uForeground, uDark > 0.5 ? 0.42 : 0.5), full = mix(uBackground, uForeground, 0.92);
  // Two tones of ink, then the accent in front.
  if (s.r * 1.7 > need) c = shade;
  if (s.r * 1.7 - 0.85 > need) c = full;
  if (s.g * 1.25 > need) c = uAccent;
  if (s.g * 1.25 - 0.95 > need) c = mix(uAccent, uDark > 0.5 ? vec3(1.0) : uBackground, 0.55);
  paint(c);
}`;

const wave =
  (pixel: number, height: number, sun: number, speed: number): SceneSetup =>
  (canvas, root) => {
    const first = createPass(canvas, shaderInputs + scene);
    const second = createPass(canvas, shaderInputs + dither);
    if (!first || !second || !canDrawFloat(first.gl)) return null;
    const { gl } = first;
    const inputs = createInputs(root);
    let small: Target | null = null;
    return {
      press: inputs.press,
      draw(f) {
        const cols = Math.ceil(f.width / pixel), rows = Math.ceil(f.height / pixel);
        if (small?.width !== cols || small.height !== rows) {
          if (small) freeTarget(gl, small);
          small = createTarget(gl, cols, rows, "nearest");
        }
        const shared = { ...inputs.read(f), uPixel: pixel };
        first.use(small, { ...shared, uHeight: height, uSun: sun, uSpeed: speed });
        first.fill();
        second.use(null, shared, { uScene: small.texture });
        second.fill();
      },
      dispose() {
        inputs.dispose();
        first.dispose();
      },
    };
  };

export function DitherWave({ pixel = 4, height = 1, sun = 0.7, speed = 1, children, className }: DitherWaveProps) {
  const setup = React.useMemo(() => wave(pixel, height, sun, speed), [pixel, height, sun, speed]);
  return (
    <ShaderScene setup={setup} stillTime={8} className={className}>
      {children}
    </ShaderScene>
  );
}
