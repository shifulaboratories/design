"use client";
/**
 * ContourMap: a topographic map cut from layers of paper. The elevation lines shift slowly, the
 * cursor raises a hill and a click sends a ridge outwards.
 *
 * Use when: a hero or section about places, exploration, data or strategy needs a quiet, detailed backdrop.
 *
 * Usage:
 * ```tsx
 * <ContourMap levels={14} className="min-h-[560px]">
 *   <h1 className="display text-6xl">Know the terrain</h1>
 * </ContourMap>
 * ```
 */
import * as React from "react";
import { ShaderScene, shader } from "@/lib/shader";

export type ContourMapProps = {
  /** Number of elevation layers. */
  levels?: number;
  /** Size of the hills, 1 is normal. */
  scale?: number;
  /** Depth of the paper layers' shadows, 0 to 1. 0 leaves only the lines. */
  relief?: number;
  /** 1 is a slow shift, 0 holds still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const fragment = `
uniform float uLevels, uScale, uRelief, uSpeed;
float land(vec2 at) {
  float t = uTime * uSpeed;
  vec2 p = at / (300.0 * uScale);
  p += (vec2(noise(p * 0.7 + t * 0.02), noise(p * 0.7 + 31.0 - t * 0.017)) - 0.5) * 1.1;
  float h = noise(p * 0.9 + t * 0.022) * 0.62 + noise(p * 2.0 - t * 0.03 + 9.0) * 0.27 + noise(p * 4.1 + t * 0.02 + 40.0) * 0.08;
  vec2 d = at - uPointer;
  h += uOver * 0.3 * exp(-dot(d, d) / 21000.0);
  float ring = length(at - uPressAt) - uPress * 330.0;
  h += 0.11 * exp(-ring * ring / 2600.0) * exp(-uPress * 1.1);
  return clamp(h * 1.12 - 0.04, 0.0, 1.1);
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  float quiet = calm(at);
  float h = land(at) * uLevels, level = floor(h);

  // Look towards the light: any higher layer on the way casts its shadow here.
  float shade = 0.0;
  vec2 sun = normalize(vec2(-0.6, 0.8));
  for (float i = 1.0; i <= 7.0; i++) {
    float up = floor(land(at + sun * i * 2.4) * uLevels) - level;
    shade += step(0.5, up) * (1.0 - i / 8.0);
  }
  shade = shade / 3.5 * uRelief * (1.0 - quiet * 0.85);
  float lip = step(0.5, level - floor(land(at + sun * 1.6) * uLevels)) * uRelief;

  float high = level / uLevels;
  // Lines keep the same width on steep and gentle ground. Every fifth is heavier, as on a printed map.
  float wide = max(fwidth(h), 1e-4), gap = min(fract(h), 1.0 - fract(h)) / wide * (1.0 / uDpr);
  float nearest = floor(h + 0.5), major = step(abs(mod(nearest, 5.0)), 0.1);
  float line = smoothstep(mix(1.0, 1.6, major), mix(0.2, 0.7, major), gap) * smoothstep(0.75, 0.3, wide);

  vec3 low = mix(uBackground, uAccent, uDark > 0.5 ? 0.05 : 0.04);
  vec3 mid = mix(uBackground, hue(uAccent, -0.4), uDark > 0.5 ? 0.24 : 0.26);
  vec3 top = mix(uBackground, uAccent, uDark > 0.5 ? 0.85 : 0.88);
  vec3 c = mix(low, mid, smoothstep(0.18, 0.55, high));
  c = mix(c, top, smoothstep(0.5, 0.88, high));
  c *= 1.0 - shade * (uDark > 0.5 ? 0.62 : 0.34);
  c = mix(c, vec3(1.0), lip * (uDark > 0.5 ? 0.12 : 0.5) * (1.0 - quiet));
  vec3 ink = mix(uForeground, uAccent, uDark > 0.5 ? 0.35 : 0.2);
  c = mix(c, ink, line * mix(0.26, 0.62, major) * (1.0 - quiet * 0.9));
  paint(c);
}`;

export function ContourMap({ levels = 13, scale = 1, relief = 1, speed = 1, children, className }: ContourMapProps) {
  const setup = React.useMemo(
    () => shader(fragment, () => ({ uLevels: levels, uScale: scale, uRelief: relief, uSpeed: speed })),
    [levels, scale, relief, speed],
  );
  return (
    <ShaderScene setup={setup} maxDpr={1.5} stillTime={5} className={className}>
      {children}
    </ShaderScene>
  );
}
