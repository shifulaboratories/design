"use client";
/**
 * SilkGradient: folds of satin that drift slowly behind your content, lit from above and dented by the cursor.
 *
 * Use when: a hero, sign-in page or call to action should feel rich and calm, in the brand colour.
 *
 * Usage:
 * ```tsx
 * <SilkGradient className="min-h-[560px]" folds={1.2}>
 *   <h1 className="display text-6xl">Made with care</h1>
 * </SilkGradient>
 * ```
 */
import * as React from "react";
import { ShaderScene, shader } from "@/lib/shader";

export type SilkGradientProps = {
  /** How many folds fit across, 1 is normal. */
  folds?: number;
  /** How far the colours wander from the accent, 0 to 1. */
  drift?: number;
  /** 1 is a slow drift, 0 holds still. */
  speed?: number;
  /** Content on top. The cloth softens behind it so `text-foreground` stays readable. */
  children?: React.ReactNode;
  className?: string;
};

const fragment = `
uniform float uFolds, uDrift, uSpeed;

/** Height of the cloth. Each layer of folds bends the next, which is what makes them hang like fabric. */
float cloth(vec2 p, float t) {
  p = turn(0.62) * p;
  p += vec2(sin(p.y * 1.3 + t * 0.31), sin(p.x * 1.1 - t * 0.23)) * 0.42;
  p += vec2(sin(p.y * 2.7 - t * 0.37 + 1.0), cos(p.x * 2.3 + t * 0.29)) * 0.17;
  float wide = sin(p.x * 3.1 + sin(p.y * 1.4 + t * 0.2) * 1.5);
  float h = (1.0 - pow(abs(wide), 1.35)) * 0.62;
  h += sin(p.x * 7.3 + p.y * 1.7 - t * 0.33 + wide * 1.4) * 0.13;
  h += sin(p.x * 15.0 - p.y * 3.1 + h * 5.0 + t * 0.25) * 0.028;
  return h;
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  float unit = max(420.0, min(uSize.y, uSize.x * 1.1));
  float t = uTime * uSpeed;
  vec2 p = (at - uSize * 0.5) / unit * uFolds;

  // The cursor presses a soft dent and drags the threads with it.
  vec2 away = (at - uPointer) / unit;
  float press = uOver * exp(-dot(away, away) * 16.0);
  float ring = length(at - uPressAt) / unit - uPress * 0.75;
  float wave = exp(-ring * ring * 90.0) * exp(-uPress * 1.6);
  p -= away * press * 0.55;

  const float e = 0.012;
  float h = cloth(p, t);
  vec2 slope = vec2(cloth(p + vec2(e, 0), t) - h, cloth(p + vec2(0, e), t) - h) / e;
  slope += away * press * 5.0 + normalize(at - uPressAt + 0.01) * wave * 0.9;
  vec3 n = normalize(vec3(-slope * 0.36, 1.0));

  vec3 light = normalize(vec3(-0.45, 0.7, 0.62)), halfway = normalize(light + vec3(0, 0, 1));
  float lit = dot(n, light) * 0.5 + 0.5;
  // Satin shines along its threads, so highlights stretch into bands instead of dots.
  vec3 thread = normalize(vec3(0.58, 0.81, slope.x * 0.2 + slope.y * 0.29));
  float along = dot(thread, halfway);
  float sheen = pow(sqrt(max(0.0, 1.0 - along * along)), 26.0) * smoothstep(0.35, 0.95, lit);
  float gloss = pow(max(dot(n, halfway), 0.0), 70.0);
  float hollow = smoothstep(-0.12, 0.62, h);

  float wander = (fbm(p * 0.8 + t * 0.03) - 0.72) * 2.0 + n.x * 0.35;
  vec3 dye = hue(uAccent, wander * uDrift * 1.1);
  vec3 deep = mix(dye * dye * 0.55, uBackground * 0.4, 0.35 * uDark);
  vec3 bright = mix(dye, vec3(1.0), 0.32);
  vec3 c = mix(deep, dye, smoothstep(0.2, 0.72, lit) * (0.45 + 0.55 * hollow));
  c = mix(c, bright, smoothstep(0.62, 1.0, lit) * 0.6);
  c += mix(dye, vec3(1.0), 0.6) * (sheen * 0.34 + gloss * 0.3) * (0.35 + hollow * 0.65);
  // Light themes get a paler cloth, so dark text sits on it without a visible patch.
  if (uDark < 0.5) c = mix(c, vec3(1.0), 0.3 + 0.16 * calm(at));
  paint(c);
}`;

export function SilkGradient({ folds = 1, drift = 0.5, speed = 1, children, className }: SilkGradientProps) {
  const setup = React.useMemo(() => shader(fragment, () => ({ uFolds: folds, uDrift: drift, uSpeed: speed })), [folds, drift, speed]);
  return (
    <ShaderScene setup={setup} maxDpr={1.5} stillTime={9} className={className}>
      {children}
    </ShaderScene>
  );
}
