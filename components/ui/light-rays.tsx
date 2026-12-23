"use client";
/**
 * LightRays: beams of light that fall through haze, with dust drifting in them. The light follows the cursor.
 *
 * Use when: a headline or product should look like it is standing in a spotlight.
 *
 * Usage:
 * ```tsx
 * <LightRays from={0.2} className="min-h-[560px]">
 *   <h1 className="display text-6xl">Now showing</h1>
 * </LightRays>
 * ```
 */
import * as React from "react";
import { ShaderScene, shader } from "@/lib/shader";

export type LightRaysProps = {
  /** Where the light comes in along the top edge, 0 (left) to 1 (right). */
  from?: number;
  /** How far the beams fan out, 1 is normal. */
  spread?: number;
  /** How thick the haze is, 0 to 1. */
  haze?: number;
  /** Specks of dust that sparkle in the beams. */
  dust?: boolean;
  /** 1 is a slow sweep, 0 holds still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const fragment = `
uniform float uFrom, uSpread, uHaze, uDust, uSpeed;
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  float t = uTime * uSpeed, unit = max(uSize.y, 360.0);
  vec2 lamp = vec2(uSize.x * uFrom, uSize.y + unit * 0.16);
  vec2 aim = mix(vec2(uSize.x * (0.5 + 0.1 * sin(t * 0.17)), uSize.y * 0.2), uPointer, uOver * 0.75) - lamp;
  vec2 to = at - lamp;
  float far = length(to) / unit;
  // Angle from the middle of the beam.
  float swing = atan(to.x, -to.y) - atan(aim.x, -aim.y);
  float fan = swing / (0.62 * uSpread);

  // Gaps between the beams, at three widths, each sweeping at its own pace.
  float beams = smoothstep(0.42, 0.72, noise(vec2(swing * 9.0 + t * 0.10, t * 0.07)));
  beams += 0.7 * smoothstep(0.45, 0.78, noise(vec2(swing * 21.0 - t * 0.16, 4.0 + t * 0.11)));
  beams += 0.35 * smoothstep(0.4, 0.8, noise(vec2(swing * 58.0 + t * 0.21, 9.0 + t * 0.15)));
  float cone = exp(-fan * fan * 1.5);
  // Haze rolls through the light. The two layers move apart, which gives it depth.
  vec2 q = at / unit;
  float mist = fbm(q * 2.3 + vec2(t * 0.045, -t * 0.02)) * 0.6 + fbm(q * 4.9 - vec2(t * 0.07, t * 0.03) + 8.0) * 0.4;
  float thick = mix(1.0, smoothstep(0.22, 0.78, mist) * 1.5, uHaze);
  float reach = exp(-far * 1.05) * 1.55 + 0.05;
  float light = cone * (0.16 + beams * 0.78) * reach * thick;
  light += exp(-far * 5.5) * 1.1;
  // Where the beam lands.
  vec2 floor_ = vec2(to.x - aim.x * (to.y / min(aim.y, -1.0)), at.y) / unit;
  light += exp(-floor_.x * floor_.x * 6.0) * exp(-floor_.y * 7.0) * 0.22 * thick;

  float specks = 0.0;
  if (uDust > 0.5) for (float k = 0.0; k < 3.0; k++) {
    float grid = 46.0 + k * 34.0;
    vec2 g = (at + vec2(sin(t * 0.2 + k * 2.0) * 22.0, t * (5.0 + k * 3.5)) + k * 97.0) / grid, cell = floor(g);
    vec2 spot = 0.2 + 0.6 * hash2(cell + k * 13.0);
    float blink = 0.5 + 0.5 * sin(t * (0.7 + hash(cell) * 1.8) + hash(cell + 5.0) * 6.28);
    specks += smoothstep(2.1 / grid * (0.55 + k * 0.42), 0.0, length(fract(g) - spot)) * blink * step(0.45, hash(cell + 9.0));
  }

  vec3 c;
  if (uDark > 0.5) {
    vec3 cool = mix(uAccent, vec3(1.0), 0.18), warm = mix(uAccent, vec3(1.0, 0.98, 0.95), 0.72);
    c = uBackground * (0.72 + 0.28 * reach);
    c += mix(hue(uAccent, -0.35) * 0.85, mix(cool, warm, smoothstep(0.25, 1.0, light)), smoothstep(0.0, 0.4, light)) * light * 0.92;
    c += mix(warm, vec3(1.0), 0.5) * specks * light * 1.8;
  } else {
    // A light page has no darkness to cut through, so shade the room in the accent and let the beams lift it.
    vec3 room = mix(uBackground, hue(uAccent, -0.25), 0.4 + 0.22 * smoothstep(0.1, 1.3, far));
    vec3 sun = mix(vec3(1.0), uAccent, 0.05);
    c = mix(room, sun, 1.0 - exp(-light * 2.1));
    c = mix(c, uAccent, clamp(specks * light * 1.3, 0.0, 0.85));
  }
  paint(c);
}`;

export function LightRays({ from = 0.22, spread = 1, haze = 0.7, dust = true, speed = 1, children, className }: LightRaysProps) {
  const setup = React.useMemo(
    () => shader(fragment, () => ({ uFrom: from, uSpread: spread, uHaze: haze, uDust: dust ? 1 : 0, uSpeed: speed })),
    [from, spread, haze, dust, speed],
  );
  return (
    <ShaderScene setup={setup} maxDpr={1.25} stillTime={12} className={className}>
      {children}
    </ShaderScene>
  );
}
