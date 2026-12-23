"use client";
/**
 * WaterCaustics: a tiled pool seen through moving water. The bright web of light on the floor is
 * computed from the waves above it, so ripples from the cursor bend the light too.
 *
 * Use when: a hero, summer launch, travel or wellness page should feel cool, bright and touchable.
 *
 * Usage:
 * ```tsx
 * <WaterCaustics tiles={44} className="min-h-[560px]">
 *   <h1 className="display text-6xl">Dive in</h1>
 * </WaterCaustics>
 * ```
 */
import * as React from "react";
import type { SceneSetup } from "@/lib/scene";
import { ShaderScene, canDrawFloat, createInputs, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";

export type WaterCausticsProps = {
  /** Size of the floor tiles, in pixels. 0 leaves the floor plain. */
  tiles?: number;
  /** How rough the water is, 1 is normal. */
  waves?: number;
  /** Speed of the water, 1 is normal. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

/** Extra water around the edges, so light can bend in from outside the frame. */
const MARGIN = 60;
/** Pixels in the light map per CSS pixel. */
const LIGHT = 0.6;

/**
 * First pass: the slope of the water. Soft swells push against each other at two sizes, and the
 * ripples people make ride on top. Positions are in CSS pixels.
 */
const surface = `
uniform sampler2D uRipples; uniform vec2 uSize, uCell; uniform float uTime, uWaves; out vec4 color;
vec2 spot(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
/** Slope of a field of domes, one per cell, each drifting around its place. */
vec2 domes(vec2 p, float t) {
  vec2 cell = floor(p), in_ = p - cell, lean = vec2(0.0);
  float sum = 1e-20;
  for (float y = -1.0; y <= 1.0; y++) for (float x = -1.0; x <= 1.0; x++) {
    vec2 o = vec2(x, y), seed = spot(cell + o);
    vec2 d = in_ - o - 0.5 - 0.38 * sin(t * (0.6 + 0.5 * seed.yx) + seed * 6.2832);
    float near = exp(-24.0 * dot(d, d));
    sum += near;
    lean -= 2.0 * d * near;
  }
  return lean / sum;
}
void main() {
  vec2 at = gl_FragCoord.xy / LIGHT - MARGIN;
  float a = at.y / 97.0 + uTime * 0.5, b = at.x / 113.0 - uTime * 0.4;
  vec2 p = at + vec2(sin(a), cos(b)) * 20.0;
  const mat2 tilt = mat2(0.8, 0.6, -0.6, 0.8);
  vec2 s = domes(p / 128.0, uTime) * (6.6 / 128.0) + (domes(tilt * p / 67.0 + 9.0, uTime * 1.3) * tilt) * (1.5 / 67.0);
  // Undo the bend that keeps the domes from lining up.
  s = (s + vec2(s.y * -sin(b) * 0.177, s.x * cos(a) * 0.206)) * uWaves;
  vec2 uv = at / uSize;
  s += vec2(texture(uRipples, uv + vec2(uCell.x, 0)).r - texture(uRipples, uv - vec2(uCell.x, 0)).r,
            texture(uRipples, uv + vec2(0, uCell.y)).r - texture(uRipples, uv - vec2(0, uCell.y)).r) * 0.5;
  color = vec4(s, 0.0, 1.0);
}`
  .replace("LIGHT", LIGHT.toFixed(2))
  .replace("MARGIN", MARGIN.toFixed(1));

const ripple = `
uniform sampler2D uLast; uniform vec2 uCell, uSize, uFrom, uTo, uPressAt; uniform float uPush, uPress; out vec4 color;
void main() {
  vec2 uv = gl_FragCoord.xy * uCell, at = uv * uSize;
  vec4 here = texture(uLast, uv);
  float around = (texture(uLast, uv + vec2(uCell.x, 0)).r + texture(uLast, uv - vec2(uCell.x, 0)).r
                + texture(uLast, uv + vec2(0, uCell.y)).r + texture(uLast, uv - vec2(0, uCell.y)).r) * 0.25;
  float speed = (here.g + (around - here.r) * 1.7) * 0.986, high = (here.r + speed) * 0.997;
  vec2 d = uTo - uFrom, p = at - uFrom;
  p -= d * clamp(dot(p, d) / max(dot(d, d), 1e-4), 0.0, 1.0);
  high -= uPush * exp(-dot(p, p) / 160.0);
  vec2 k = at - uPressAt;
  high -= step(uPress, 0.05) * 0.42 * exp(-dot(k, k) / 300.0);
  color = vec4(high, speed, 0.0, 1.0);
}`;

/**
 * Second pass: light on the floor, from how much the curve of the water above squeezes it together.
 * The seams between swells act as lenses, which draws the web.
 */
const light = `
uniform sampler2D uSlope; uniform vec2 uCell; out vec4 color;
void main() {
  vec2 uv = gl_FragCoord.xy * uCell;
  vec2 dx = texture(uSlope, uv + vec2(uCell.x, 0)).xy - texture(uSlope, uv - vec2(uCell.x, 0)).xy;
  vec2 dy = texture(uSlope, uv + vec2(0, uCell.y)).xy - texture(uSlope, uv - vec2(0, uCell.y)).xy;
  mat2 bend = mat2(dx, dy) * FOCUS;
  float squeeze = (1.0 - bend[0].x) * (1.0 - bend[1].y) - bend[0].y * bend[1].x;
  color = vec4(min(1.0 / (max(squeeze, 0.0) + 0.16), 6.0));
}`.replace("FOCUS", ((78 / 2) * LIGHT).toFixed(2));

const show = `
uniform sampler2D uLight, uSlope; uniform float uTiles;
vec2 lightAt(vec2 at) { return (at + ${MARGIN}.0) / (uSize + ${2 * MARGIN}.0); }
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  vec2 s = texture(uSlope, lightAt(at)).xy;
  // The floor, bent by the surface you look through.
  vec2 seen = at - s * 120.0;
  float quiet = calm(at);
  // Water splits light a little, so the edges of the web are tinted.
  vec2 lit = at - s * 25.0;
  vec3 web = vec3(texture(uLight, lightAt(lit + s * 16.0)).r, texture(uLight, lightAt(lit)).r, texture(uLight, lightAt(lit - s * 16.0)).r);

  vec3 aqua = uAccent;
  float grout = 0.0, tint = 0.0;
  if (uTiles > 0.5) {
    vec2 g = seen / uTiles, cell = floor(g), in_ = abs(fract(g) - 0.5) * uTiles;
    grout = smoothstep(uTiles * 0.5 - 2.6, uTiles * 0.5 - 1.1, max(in_.x, in_.y));
    tint = hash(cell) - 0.5;
  }
  float deep = smoothstep(1.15, -0.1, seen.y / uSize.y);
  vec3 floor_, c;
  if (uDark > 0.5) {
    floor_ = mix(uBackground, hue(aqua, tint * 0.35), 0.42 + tint * 0.12 - deep * 0.16);
    floor_ = mix(floor_, uBackground * 0.6, grout * 0.55);
    c = floor_ * (0.42 + web * 0.5) + mix(aqua, vec3(1.0), 0.55) * pow(max(web - 0.95, 0.0), vec3(1.1)) * 0.24;
  } else {
    floor_ = mix(vec3(1.0), hue(aqua, tint * 0.35), 0.5 + tint * 0.13 + deep * 0.1);
    floor_ = mix(floor_, vec3(1.0), grout * 0.5);
    c = floor_ * (0.8 + min(web, 1.0) * 0.2);
    c = mix(c, vec3(1.0), 1.0 - exp(-max(web - 0.9, 0.0) * 0.6));
  }
  // The sky glints off the steepest waves.
  vec3 n = normalize(vec3(-s * 13.0, 1.0));
  float glint = pow(max(dot(n, normalize(vec3(-0.35, 0.5, 0.85))), 0.0), 60.0);
  c += glint * 0.38 * (1.0 - quiet);
  paint(c);
}`;

const pool =
  (tiles: number, waves: number, speed: number): SceneSetup =>
  (canvas, root) => {
    const ripples = createPass(canvas, ripple);
    const slopes = createPass(canvas, surface);
    const lamp = createPass(canvas, light);
    const screen = createPass(canvas, shaderInputs + show);
    if (!ripples || !slopes || !lamp || !screen || !canDrawFloat(ripples.gl)) return null;
    const { gl } = screen;
    const inputs = createInputs(root);
    let pond: [Target, Target] | null = null;
    let slope: Target;
    let web: Target;
    let shape = "";
    let left = 0;
    let hand = [0, 0];
    return {
      press: inputs.press,
      draw(f) {
        const values = inputs.read(f);
        const next = `${f.width}x${f.height}`;
        if (next !== shape) {
          shape = next;
          if (pond) [...pond, slope, web].forEach((t) => freeTarget(gl, t));
          const cells = (v: number) => Math.max(8, Math.min(360, Math.round(v / 5)));
          pond = [0, 1].map(() => createTarget(gl, cells(f.width), cells(f.height))) as [Target, Target];
          // Exactly to scale, since both passes turn pixels back into positions.
          const wide = Math.ceil((f.width + 2 * MARGIN) * LIGHT), tall = Math.ceil((f.height + 2 * MARGIN) * LIGHT);
          [slope, web] = [createTarget(gl, wide, tall), createTarget(gl, wide, tall)];
          hand = values.uPointer as number[];
        }
        const [first] = pond!;
        const cell = [1 / first.width, 1 / first.height];
        left = Math.min(left + f.dt, 1 / 30);
        while (left >= 1 / 60) {
          left -= 1 / 60;
          const to = values.uPointer as number[];
          const far = Math.hypot(to[0] - hand[0], to[1] - hand[1]);
          ripples.use(
            pond![1],
            {
              uCell: cell, uSize: [f.width, f.height], uFrom: hand, uTo: to,
              uPush: f.pointer.inside && far > 0.3 && far < 400 ? Math.min(0.22, 0.05 + far * 0.006) : 0,
              uPress: values.uPress, uPressAt: values.uPressAt,
            },
            { uLast: pond![0].texture },
          );
          ripples.fill();
          pond!.reverse();
          hand = to;
        }
        slopes.use(slope, { uSize: [f.width, f.height], uCell: cell, uTime: f.time * speed, uWaves: waves }, { uRipples: pond![0].texture });
        slopes.fill();
        lamp.use(web, { uCell: [1 / web.width, 1 / web.height] }, { uSlope: slope.texture });
        lamp.fill();
        screen.use(null, { ...values, uTiles: tiles }, { uSlope: slope.texture, uLight: web.texture });
        screen.fill();
      },
      dispose() {
        inputs.dispose();
        screen.dispose();
      },
    };
  };

export function WaterCaustics({ tiles = 48, waves = 1, speed = 1, children, className }: WaterCausticsProps) {
  const setup = React.useMemo(() => pool(tiles, waves, speed), [tiles, waves, speed]);
  return (
    <ShaderScene setup={setup} maxDpr={1.5} stillTime={3} className={className}>
      {children}
    </ShaderScene>
  );
}
