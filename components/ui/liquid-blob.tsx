"use client";
/**
 * LiquidBlob: a glossy drop of liquid that wobbles on its own and ripples where the cursor touches it.
 *
 * Use when: a hero, voice assistant or loading state needs one soft, living shape in the brand colour.
 *
 * Usage:
 * ```tsx
 * <LiquidBlob tone="accent" wobble={0.6} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, createProgram, type SceneSetup } from "@/lib/scene";

export type LiquidBlobProps = {
  /** Colour from the theme. */
  tone?: "accent" | "primary" | "foreground";
  /** How far it strays from a sphere, 0 to 1. */
  wobble?: number;
  /** Speed of the liquid, 1 is normal. */
  speed?: number;
  /** What it shows, for screen readers. Leave out when it is only decoration. */
  label?: string;
  /** Content on top, like a microphone button. */
  children?: React.ReactNode;
  className?: string;
};

const ROWS = 110;
const COLUMNS = 160;

const vertex = `
layout(location = 0) in vec2 grid;
uniform vec2 uView; uniform float uTime, uWobble, uTouch, uKick; uniform vec3 uHit;
out vec3 vNormal, vAt; out float vHigh;

vec4 permute(vec4 x) { return mod((x * 34.0 + 1.0) * x, 289.0); }
/** Simplex noise (Ashima Arts, MIT). */
float noise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  vec3 i = floor(v + dot(v, C.yyy)), x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz), l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy), i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - 0.5;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = vec3(0.285714285714, -0.928571428571, 0.142857142857);
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z), x_ = floor(j * ns.z), y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy, y = y_ * ns.x + ns.yyyy, h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw), s0 = floor(b0) * 2.0 + 1.0, s1 = floor(b1) * 2.0 + 1.0, sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy, a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
  vec4 norm = 1.79284291400159 - 0.85373472095314 * vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
vec3 surface(vec3 d) {
  float high = noise(d * 0.8 + vec3(0.0, uTime * 0.28, uTime * 0.16)) * 0.24 * uWobble;
  high += noise(d * 1.5 + vec3(uTime * 0.32, 4.0, 0.0)) * 0.035 * uWobble;
  float far = distance(d, uHit);
  // A swell under the cursor with rings running out from it, and a bigger ring on click.
  high += uTouch * (exp(-far * far * 1.8) * 0.07 + sin(far * 15.0 - uTime * 9.0) * 0.024 * exp(-far * 1.5) * smoothstep(0.05, 0.55, far));
  high += uKick * sin(far * 11.0 - uTime * 13.0) * 0.07 * exp(-far * 0.7);
  return d * (1.0 + high);
}
vec3 around(vec2 g) {
  float a = g.x * 6.28318531, b = g.y * 3.14159265;
  return vec3(sin(b) * cos(a), cos(b), sin(b) * sin(a));
}
void main() {
  vec3 d = around(grid);
  vec3 side = normalize(cross(d, abs(d.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), up = cross(side, d);
  vec3 p = surface(d);
  const float e = 0.02;
  vec3 n = normalize(cross(surface(normalize(d + side * e)) - p, surface(normalize(d + up * e)) - p));
  vNormal = dot(n, d) < 0.0 ? -n : n;
  vAt = p;
  vHigh = length(p) - 1.0;
  float near = 4.5 / (4.5 - p.z);
  gl_Position = vec4(p.xy * near * 0.68 * min(uView.x, uView.y) / uView, -p.z * 0.4, 1.0);
}`;

const fragment = `
uniform vec3 uColor, uPartner; uniform float uTime, uDark;
in vec3 vNormal, vAt; in float vHigh; out vec4 color;
float studio(vec3 r) {
  float window = smoothstep(0.42, 0.2, abs(r.x + 0.42)) * smoothstep(0.34, 0.14, abs(r.y - 0.55)) * smoothstep(-0.1, 0.1, r.z);
  float strip = smoothstep(0.13, 0.02, abs(r.x - 0.74)) * smoothstep(-0.8, 0.2, r.y) * smoothstep(-0.4, 0.2, r.z);
  return window + strip * 0.5 + smoothstep(0.1, 1.0, r.y) * 0.22;
}
void main() {
  vec3 n = normalize(vNormal), view = normalize(vec3(0.0, 0.0, 4.5) - vAt), r = reflect(-view, n);
  float fresnel = pow(1.0 - max(dot(n, view), 0.0), 2.6);
  float light = dot(n, normalize(vec3(-0.45, 0.8, 0.55))) * 0.5 + 0.5;
  // Colour drifts across the surface like oil on water.
  vec3 drift = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fresnel * 0.9 + n.y * 0.25 + uTime * 0.03));
  vec3 base = mix(uColor * 0.42, uColor, smoothstep(0.1, 0.85, light));
  base = mix(base, uPartner, smoothstep(0.55, 1.0, light + vHigh * 1.2) * 0.35);
  vec3 c = base + drift * fresnel * 0.42 * mix(0.75, 1.0, uDark);
  c += studio(r) * (0.28 + fresnel * 0.6);
  c += uColor * pow(max(-n.y, 0.0), 2.0) * 0.3;
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

const blob =
  (tone: "accent" | "primary" | "foreground", wobble: number, speed: number): SceneSetup =>
  (canvas) => {
    const p = createProgram(canvas, vertex, fragment);
    if (!p) return null;
    const { gl, set } = p;
    const points = new Float32Array((ROWS + 1) * (COLUMNS + 1) * 2);
    const faces = new Uint16Array(ROWS * COLUMNS * 6);
    for (let j = 0, k = 0; j <= ROWS; j++) for (let i = 0; i <= COLUMNS; i++) points.set([i / COLUMNS, j / ROWS], 2 * k++);
    for (let j = 0, k = 0; j < ROWS; j++)
      for (let i = 0; i < COLUMNS; i++, k += 6) {
        const a = j * (COLUMNS + 1) + i;
        const b = a + COLUMNS + 1;
        faces.set([a, b, a + 1, a + 1, b, b + 1], k);
      }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST);

    let kick = 0;
    let touch = 0;
    return {
      press: () => void (kick = 1),
      draw(f) {
        // Where the cursor meets the sphere, sliding to its edge when just outside.
        const unit = Math.min(f.width, f.height) * 0.34;
        let x = (f.pointer.x - f.width / 2) / unit;
        let y = (f.height / 2 - f.pointer.y) / unit;
        const far = Math.hypot(x, y);
        if (far > 1) [x, y] = [x / far, y / far];
        const goal = f.still ? 0 : f.pointer.over * Math.max(0, Math.min(1, 2.6 - far * 1.6));
        touch += (goal - touch) * (f.still ? 1 : 1 - Math.exp(-f.dt * 6));
        kick = f.still ? 0 : kick * Math.exp(-f.dt * 1.7);

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        set("uView", [f.width, f.height]);
        set("uTime", f.time * speed);
        set("uWobble", wobble);
        set("uTouch", touch);
        set("uKick", kick);
        set("uHit", [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))]);
        const [r, g, b] = f.colors.background.rgb;
        set("uDark", r + g + b < 1.2 ? 1 : 0);
        set("uColor", f.colors[tone].rgb);
        set("uPartner", tone === "foreground" ? f.colors.accent.rgb : [1, 1, 1]);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      },
      dispose: p.dispose,
    };
  };

export function LiquidBlob({ tone = "accent", wobble = 0.6, speed = 1, label, children, className }: LiquidBlobProps) {
  const setup = React.useMemo(() => blob(tone, wobble, speed), [tone, wobble, speed]);
  return (
    <Scene
      label={label}
      setup={setup}
      fallback={<div className={cn("absolute inset-[18%] rounded-full", { accent: "bg-accent", primary: "bg-primary", foreground: "bg-foreground" }[tone])} />}
      className={cn("grid aspect-square w-full max-w-md place-items-center", className)}
    >
      {children}
    </Scene>
  );
}
