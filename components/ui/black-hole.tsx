"use client";
/**
 * BlackHole: a black hole with a glowing disc, where every ray of light is really bent around the
 * centre, so the far side of the disc arches over the top. Drag to orbit it.
 *
 * Use when: a launch page, 404 or closing section needs one unforgettable image.
 *
 * Usage:
 * ```tsx
 * <BlackHole className="h-screen place-items-end">
 *   <h1 className="display text-6xl">Nothing escapes it</h1>
 * </BlackHole>
 * ```
 */
import * as React from "react";
import { ShaderScene, shader } from "@/lib/shader";

export type BlackHoleProps = {
  /** How far above the disc you look from, in degrees. 0 is edge on. */
  tilt?: number;
  /** Distance from the hole, 1 is normal. Smaller fills more of the frame. */
  distance?: number;
  /** Where the hole sits, from 0 to 1 across and down. */
  center?: [x: number, y: number];
  /** Speed of the disc, 1 is normal. */
  speed?: number;
  /** What it shows, for screen readers. It is also the name of the area you can drag. */
  label?: string;
  children?: React.ReactNode;
  className?: string;
};

const fragment = `
uniform vec2 uLook, uCenter; uniform float uFar, uSpeed;

/** Hot gas at a point of the disc, wound up by its orbit. Two copies fade in turn so it never winds too tight. */
float gas(vec2 p, float r, float t) {
  float sum = 0.0, angle = atan(p.y, p.x);
  for (int i = 0; i < 2; i++) {
    float phase = fract(t * 0.045 + float(i) * 0.5);
    float a = angle + 5.2 * (phase * 9.0 + 2.0) / (r * sqrt(r));
    vec2 q = vec2(cos(a), sin(a));
    float streak = noise(vec2(r * 3.4, 0.0) + q * 2.6 + float(i) * 17.0) * 0.62 + noise(vec2(r * 9.0, 5.0) + q * 4.5) * 0.38;
    sum += streak * (1.0 - abs(phase * 2.0 - 1.0));
  }
  return sum;
}
float stars(vec3 d) {
  vec3 a = abs(d);
  vec2 uv = a.z > max(a.x, a.y) ? d.xy / a.z : a.y > a.x ? d.xz / a.y + 9.0 : d.yz / a.x + 21.0;
  float sum = 0.0;
  for (float k = 0.0; k < 2.0; k++) {
    vec2 g = uv * (24.0 + k * 26.0), cell = floor(g), spot = 0.2 + 0.6 * hash2(cell + k * 40.0);
    float size = hash(cell + 3.0 + k), far = length(fract(g) - spot);
    sum += smoothstep(0.13, 0.0, far) * step(0.82, size) * (size - 0.7) * 3.4;
  }
  return sum;
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  vec2 view = (at - uSize * vec2(uCenter.x, 1.0 - uCenter.y)) / min(uSize.y, uSize.x * 1.05);
  // The camera circles the hole, always facing it.
  float cy = cos(uLook.x), sy = sin(uLook.x), cp = cos(uLook.y), sp = sin(uLook.y);
  vec3 back = vec3(sy * cp, sp, cy * cp), side = vec3(cy, 0.0, -sy), up = cross(back, side);
  view = turn(-0.2) * view;
  vec3 p = back * uFar, d = normalize(side * view.x + up * view.y - back * 1.25);
  vec3 h3 = cross(p, d);
  float h2 = dot(h3, h3), t = uTime * uSpeed;
  float glow = 0.0, heat = 0.0, open = 1.0;
  bool fell = false;

  // March the ray in short steps, bending it the way a mass of this size bends light.
  for (int i = 0; i < 96; i++) {
    float r2 = dot(p, p), r = sqrt(r2);
    if (r < 1.0) { fell = true; break; }
    if (r > uFar + 3.0 && dot(p, d) > 0.0) break;
    float stride = clamp(r * 0.13, 0.05, 1.4);
    // Slow down near the disc so its edge stays crisp.
    d += -1.5 * h2 * p / (r2 * r2 * r) * stride;
    vec3 next = p + d * stride;
    if (p.y * next.y < 0.0) {
      vec3 hit = mix(p, next, p.y / (p.y - next.y));
      float far = length(hit.xz);
      if (far > 2.6 && far < 9.5) {
        float dense = gas(hit.xz, far, t);
        float edge = smoothstep(2.6, 3.1, far) * smoothstep(9.5, 5.0, far);
        float body = edge * smoothstep(0.18, 0.85, dense + 0.32 * edge);
        // The side turning towards you is brighter, as in the real thing.
        vec3 flow = normalize(vec3(-hit.z, 0.0, hit.x));
        float rush = pow(1.0 / (1.0 - dot(flow, -normalize(d)) * 0.5 / sqrt(far * 0.4)), 2.6);
        float power = body * rush * pow(3.2 / far, 1.7) * 1.9;
        glow += open * power;
        heat += open * power * smoothstep(7.5, 2.7, far);
        open *= 1.0 - body * 0.72;
      }
    }
    // A thin halo of light that nearly fell in.
    glow += open * 0.0028 / (abs(r - 1.55) + 0.04) * stride;
    p = next;
  }

  float star = fell ? 0.0 : stars(normalize(d)) * open * smoothstep(3.0, 5.2, sqrt(h2));
  vec3 c;
  if (uDark > 0.5) {
    float g = 1.0 - exp(-glow * 1.25);
    vec3 ember = mix(hue(uAccent, 0.12) * 0.75, uAccent, smoothstep(0.0, 0.5, g));
    vec3 hot = mix(ember, vec3(1.0, 0.97, 0.93), smoothstep(0.55, 1.0, g) * 0.92);
    vec3 sky = mix(uBackground, uBackground * 0.55 + uAccent * 0.05, exp(-dot(view, view) * 2.0));
    c = (fell ? uBackground * 0.12 : sky) * open + hot * g * 1.12;
    c += uForeground * star * 0.85;
  } else {
    // On light themes it is ink on paper: the brighter the gas, the deeper the pigment.
    float g = 1.0 - exp(-glow * 1.5);
    c = mix(uBackground, uForeground, fell ? open : 0.0);
    vec3 pigment = mix(mix(uAccent, vec3(1.0), 0.35), uAccent, smoothstep(0.05, 0.55, g));
    pigment = mix(pigment, uAccent * uAccent * 0.55, smoothstep(0.72, 1.0, g) * 0.75);
    c = mix(c, pigment, g);
    c = mix(c, uForeground, star * 0.6);
  }
  paint(c);
}`;

export function BlackHole({ tilt = 9, distance = 1, center = [0.5, 0.5], speed = 1, label = "Black hole", children, className }: BlackHoleProps) {
  const [cx, cy] = center;
  const setup = React.useMemo(
    () =>
      shader(fragment, (f) => ({
        uLook: [f.yaw + (f.pointer.x / f.width - 0.5) * 0.25 * f.pointer.over, f.pitch + (f.pointer.y / f.height - 0.5) * 0.16 * f.pointer.over],
        uCenter: [cx, cy],
        uFar: 15 * distance,
        uSpeed: speed,
      })),
    [distance, cx, cy, speed],
  );
  return (
    <ShaderScene label={label} setup={setup} drag pitch={(tilt * Math.PI) / 180} maxPitch={1.3} maxDpr={1} stillTime={6} className={className}>
      {children}
    </ShaderScene>
  );
}
