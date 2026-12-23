"use client";
/**
 * ParticleSphere: thousands of points holding a sphere that scatters when you hover and pulls back together when you leave.
 *
 * Use when: a hero, empty state or AI product needs one striking living object in the middle.
 *
 * Usage:
 * ```tsx
 * <ParticleSphere count={9000} scatter={0.8} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, type SceneSetup } from "@/lib/scene";

export type ParticleSphereProps = {
  /** How many points. */
  count?: number;
  /** How far they fly on hover, 0 to 1. */
  scatter?: number;
  /** Point size, 1 is normal. */
  size?: number;
  /** Idle turn, in radians per second. */
  spin?: number;
  /** What it shows, for screen readers. */
  label?: string;
  /** Content over the middle, like a headline. */
  children?: React.ReactNode;
  className?: string;
};

const vertex = `
uniform vec2 uView; uniform float uTime, uYaw, uPitch, uScatter, uCount, uSize, uOver;
uniform vec2 uPointer; uniform vec3 uInk, uAccent;
out vec4 vColor;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float id = float(gl_VertexID);
  float y = 1.0 - 2.0 * (id + 0.5) / uCount;
  float a = id * 2.39996323;
  vec3 dir = vec3(sqrt(1.0 - y * y) * sin(a), y, sqrt(1.0 - y * y) * cos(a));
  float r1 = hash(id + 1.0), r2 = hash(id + 7.3), r3 = hash(id + 13.7);

  // Slow swells travel over the surface.
  float swell = sin(dir.x * 3.1 + uTime * 0.9) * sin(dir.y * 3.7 - uTime * 0.7) * sin(dir.z * 2.9 + uTime * 0.6);
  vec3 p = dir * (1.0 + swell * 0.09 + (r1 - 0.5) * 0.03);

  // Scatter: every point leaves at its own moment, on a curved path.
  float s = smoothstep(r1 * 0.45, r1 * 0.45 + 0.55, uScatter);
  float twist = s * (1.2 + r2 * 2.4);
  p.xz = mat2(cos(twist), -sin(twist), sin(twist), cos(twist)) * p.xz;
  p *= 1.0 + s * (0.12 + r2 * r2 * 1.0);
  p += s * 0.14 * vec3(sin(uTime * 0.8 + r3 * 40.0), cos(uTime * 0.7 + r1 * 40.0), sin(uTime * 0.6 + r2 * 40.0));

  float cy = cos(uYaw), sy = sin(uYaw), cp = cos(uPitch), sp = sin(uPitch);
  p = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
  p = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);

  float near = 3.6 / (3.6 - p.z);
  vec2 at = p.xy * near * 0.66 * min(uView.x, uView.y) / uView;
  // Points part around the cursor.
  vec2 away = (at - uPointer) * uView / min(uView.x, uView.y);
  at += normalize(away + 1e-4) * exp(-dot(away, away) * 16.0) * 0.16 * uOver * min(uView.x, uView.y) / uView;
  gl_Position = vec4(at, 0.0, 1.0);

  float depth = clamp((p.z + 1.2) / 2.4, 0.0, 1.0);
  gl_PointSize = uSize * min(near, 1.7) * mix(0.7, 1.35, depth) * (0.75 + r3 * 0.6);
  float warm = smoothstep(0.35, 0.95, dir.y * -0.35 + 0.45 + swell * 0.8 + r2 * 0.3 + s * 0.25);
  float glow = mix(0.14, 0.95, depth * depth) * (1.0 - s * r2 * 0.45);
  // Nothing is cut off at the edge of the frame.
  glow *= smoothstep(1.0, 0.74, length(at));
  vColor = vec4(mix(uInk, uAccent, warm), glow);
}`;

const fragment = `
in vec4 vColor; out vec4 color;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = vColor.a * smoothstep(0.5, 0.28, d);
  color = vec4(vColor.rgb * a, a);
}`;

const sphere =
  (count: number, scatter: number, size: number): SceneSetup =>
  (canvas) => {
    const p = createProgram(canvas, vertex, fragment);
    if (!p) return null;
    const { gl, set } = p;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let amount = 0;
    let speed = 0;
    let held = false;
    return {
      press: () => void (held = !held),
      draw(f) {
        // A soft spring, so points overshoot a little as they come home.
        const goal = f.pointer.inside || held ? scatter : 0;
        speed += ((goal - amount) * 26 - speed * 7.5) * f.dt;
        amount = f.still ? 0 : amount + speed * f.dt;

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        set("uView", [f.width, f.height]);
        set("uTime", f.time);
        set("uYaw", f.yaw);
        set("uPitch", f.pitch);
        set("uScatter", Math.max(0, amount));
        set("uCount", count);
        set("uSize", size * f.dpr * Math.max(1.7, Math.min(f.width, f.height) / 190));
        set("uOver", f.still ? 0 : f.pointer.over);
        set("uPointer", [(f.pointer.x / f.width) * 2 - 1, 1 - (f.pointer.y / f.height) * 2]);
        set("uInk", f.colors.foreground.rgb);
        set("uAccent", f.colors.accent.rgb);
        gl.drawArrays(gl.POINTS, 0, count);
      },
      dispose: p.dispose,
    };
  };

export function ParticleSphere({
  count = 9000,
  scatter = 0.8,
  size = 1,
  spin = 0.18,
  label = "Sphere made of particles. Hover, or press Enter, to scatter it.",
  children,
  className,
}: ParticleSphereProps) {
  const setup = React.useMemo(() => sphere(count, scatter, size), [count, scatter, size]);
  return (
    <Scene
      label={label}
      setup={setup}
      drag
      spin={spin}
      pitch={0.35}
      fallback={<div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--accent),transparent_70%)] opacity-40" />}
      className={cn("grid aspect-square w-full max-w-xl place-items-center", className)}
    >
      {children}
    </Scene>
  );
}
