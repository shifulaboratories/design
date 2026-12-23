"use client";
/**
 * SandGarden: a raked Japanese sand garden. A small wooden rake follows the cursor and combs grooves into
 * the sand around the stones, in low sunlight, and a button rakes a fresh pattern across it.
 *
 * Use when: a spa, wellness, travel, architecture or slow-living brand wants a hero that calms people down and keeps their hands busy.
 *
 * Usage:
 * ```tsx
 * <SandGarden sand="pale" className="min-h-[34rem]">
 *   <div className="rounded-ui bg-surface p-5">Take a slow minute.</div>
 * </SandGarden>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, type SceneSetup } from "@/lib/scene";
import { canDrawFloat, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";

export type SandGardenStone = {
  /** Middle of the stone, as fractions of the width and height from the top left. */
  x: number;
  y: number;
  /** Radius as a fraction of the shorter side. */
  size: number;
};

export type SandGardenProps = {
  /** Colour of the sand. */
  sand?: "pale" | "golden" | "black";
  /** Up to four stones. */
  stones?: SandGardenStone[];
  /** Pattern it starts with. The button moves on to the next one. */
  pattern?: "lines" | "waves" | "rings";
  /** Pixels between grooves. */
  spacing?: number;
  /** Text of the button that rakes a new pattern. */
  rakeLabel?: string;
  /** Laid over the bottom left corner. Give it its own background, so it reads on the sand. */
  children?: React.ReactNode;
  className?: string;
};

const sands = { pale: [0.83, 0.785, 0.715], golden: [0.86, 0.63, 0.36], black: [0.2, 0.2, 0.215] } as const;
const patterns = ["lines", "waves", "rings"] as const;
const scattered: SandGardenStone[] = [
  { x: 0.66, y: 0.37, size: 0.17 },
  { x: 0.775, y: 0.52, size: 0.075 },
  { x: 0.22, y: 0.24, size: 0.085 },
];

const STONES = 4;
/** Grooves the rake leaves, and how far behind the cursor it is pulled, in pixels. */
const TINES = 5;
const REACH = 54;
/** Seconds to rake the whole garden again. */
const SWEEP = 2.6;

const ground = `
uniform vec4 uStones[${STONES}];
uniform float uPitch;
/** Distance from a stone's middle, 1 at its edge. */
float round_(vec2 p, vec4 s) {
  vec2 q = turn(s.w * 2.1) * (p - s.xy) / s.z * vec2(0.88, 1.12);
  float a = atan(q.y, q.x);
  return length(q) * (1.0 + 0.055 * sin(a * 2.0 + s.w) + 0.04 * sin(a * 3.0 + s.w * 5.0) + 0.02 * sin(a * 5.0 + s.w * 3.0));
}
/** What the tines leave: round troughs with sharp crests between them. */
float comb(float across) {
  float t = abs(fract(across) - 0.5) * 2.0;
  return t * t * (1.25 - 0.25 * t * t);
}`;

/** Rakes a strip of the garden in one of the patterns, with rings around the stones. */
const base = `${ground}
uniform float uPattern;
void main() {
  vec2 p = gl_FragCoord.xy / uDpr;
  float phase = p.y / uPitch;
  if (uPattern > 1.5) phase = length(p - uSize * vec2(0.42, 0.4)) / uPitch;
  else if (uPattern > 0.5) {
    float bend = sin(p.x / 92.0) * 24.0 + sin(p.x / 231.0 + 1.0) * 15.0, slope = cos(p.x / 92.0) * 0.26;
    phase = (p.y + bend) / uPitch / sqrt(1.0 + slope * slope);
  }
  float near = 1e5;
  for (int i = 0; i < ${STONES}; i++) if (uStones[i].z > 0.0) near = min(near, (round_(p, uStones[i]) - 1.0) * uStones[i].z);
  float rings = 4.0 * uPitch, h = comb(near < rings ? near / uPitch : phase);
  // The last ring pushes up a small bank.
  h = max(h, 1.15 * exp(-pow((near - rings) / 3.2, 2.0)));
  color = vec4(h, 0.0, 0.0, 1.0);
}`;

/** One short pull of the rake, from uLine.xy to uLine.zw. */
const pull = `${ground}
uniform vec4 uLine; uniform vec2 uCame;
void main() {
  vec2 p = gl_FragCoord.xy / uDpr, a = uLine.xy, along = uLine.zw - a, to = p - a;
  float t = dot(to, along) / dot(along, along);
  if (t > 1.0) discard;
  float side = along.x * to.y - along.y * to.x, off;
  if (t >= 0.0) off = side / length(along);
  else {
    // Fill the wedge on the outside of a bend, so grooves turn without a break.
    if (dot(to, uCame) < 0.0) discard;
    off = sign(side) * length(to);
  }
  float half_ = uPitch * ${TINES}.0 * 0.5, edge = half_ - abs(off);
  if (edge < -7.0) discard;
  float h = edge > 0.0 ? comb(off / uPitch + ${TINES % 2 ? "0.5" : "0.0"}) : 0.0;
  // Sand pushed aside.
  h = max(h, 1.2 * exp(-pow(edge / 3.4, 2.0)));
  color = vec4(h, 0.0, 0.0, smoothstep(-7.0, -2.0, edge));
}`;

const rock = `
const vec3 sun = vec3(-0.655, 0.505, 0.562);
/** Height of the stones, in pixels. */
float rock(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < ${STONES}; i++) {
    vec4 s = uStones[i];
    if (s.z <= 0.0) continue;
    float r = round_(p, s);
    if (r >= 1.0) continue;
    float dome = pow(1.0 - r * r, 0.44);
    vec2 q = (p - s.xy) / s.z;
    // Worn flats and dents.
    dome *= 0.86 + 0.24 * noise(q * 1.7 + s.w * 9.0) + 0.07 * noise(q * 5.0 + s.w);
    h = max(h, dome * s.z * 0.72);
  }
  return h;
}`;

/** Drawn once, as the stones never move: height of the ground, distance to the nearest stone, sunlight, loose grain. */
const bake = `${ground}${rock}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  float stone = rock(at), close = 1e3, big = 0.0;
  for (int i = 0; i < ${STONES}; i++) if (uStones[i].z > 0.0) {
    close = min(close, (round_(at, uStones[i]) - 1.0) * uStones[i].z);
    big = max(big, uStones[i].z);
  }
  // Long shadows from the stones.
  float lit = 1.0;
  if (close < big * 2.2) {
    float jitter = hash(gl_FragCoord.xy);
    for (float i = 0.0; i < 32.0; i++) {
      float t = (i + 0.3 + jitter * 0.8) * big * 0.062;
      float over = rock(at + sun.xy * t) - (stone + 1.0 + 0.4 * t);
      lit = min(lit, 1.0 - smoothstep(-0.05, 0.09, over / (t + 5.0)));
    }
  }
  color = vec4(stone, close, lit, (noise(at * 0.13) - 0.5) * 1.1 + (noise(at * 0.5) - 0.5) * 0.45);
}`;

const show = `${ground}${rock}
uniform sampler2D uSand, uStill; uniform vec3 uGrain; uniform vec4 uRake; uniform float uHeld, uFront;
float relief(vec2 p) {
  vec2 uv = p / uSize;
  float h = texture(uSand, uv).r * 4.0 + texture(uStill, uv).a, ahead = p.x - uFront;
  // Loose sand in front of the sweep.
  if (abs(ahead) < 40.0) h += 8.0 * exp(-ahead * ahead / 130.0) * (0.7 + 0.5 * noise(p * 0.09));
  return h;
}
float segment(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
/** The rake: x is its distance in pixels, y tells the head (1) from the handle (0). */
vec2 rake(vec2 p) {
  vec2 d = vec2(cos(uRake.z), sin(uRake.z)), n = vec2(-d.y, d.x), at = p - uRake.xy;
  vec2 q = abs(vec2(dot(at, d), dot(at, n))) - vec2(3.5, uPitch * ${TINES}.0 * 0.5 - 1.0);
  float head = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 1.6;
  float stick = segment(p, uRake.xy, uRake.xy + d * ${REACH + 74}.0) - 3.0;
  return head < stick ? vec2(head, 1.0) : vec2(stick, 0.0);
}
void main() {
  vec2 at = gl_FragCoord.xy / uDpr;
  vec4 still_ = texture(uStill, at / uSize);
  float h = relief(at), stone = still_.r, close = still_.g, lit = still_.b, jitter = hash(gl_FragCoord.xy);
  vec3 c;
  if (stone > 0.0) {
    float e = 1.2;
    vec3 n = normalize(vec3(rock(at - vec2(e, 0.0)) - rock(at + vec2(e, 0.0)), rock(at - vec2(0.0, e)) - rock(at + vec2(0.0, e)), 2.0 * e));
    n = normalize(n + (vec3(noise(at * 0.55), noise(at * 0.55 + 31.0), 0.5) - 0.5) * 0.5);
    float speck = noise(at * 0.9), vein = fbm(at * 0.035 + 5.0);
    vec3 granite = mix(vec3(0.2, 0.205, 0.215), vec3(0.4, 0.395, 0.385), vein * 0.75 + speck * 0.3);
    granite = mix(granite, vec3(0.62, 0.6, 0.57), smoothstep(0.78, 0.9, noise(at * 1.3 + 7.0)) * 0.6);
    // Moss keeps to the shaded side.
    float moss = smoothstep(0.52, 0.66, fbm(at * 0.05 + 21.0) + dot(n.xy, -sun.xy) * 0.34 - 0.06);
    granite = mix(granite, mix(vec3(0.17, 0.24, 0.07), vec3(0.42, 0.47, 0.16), noise(at * 0.8)), moss * 0.85);
    float day = max(dot(n, sun), 0.0) * lit;
    c = granite * (vec3(0.3, 0.34, 0.42) * (0.5 + 0.5 * n.z) + vec3(1.5, 1.36, 1.14) * day);
    c += vec3(1.0, 0.93, 0.8) * pow(max(dot(n, normalize(sun + vec3(0, 0, 1))), 0.0), 26.0) * 0.14 * lit * (1.0 - moss);
    // Light bounced up from the sand.
    c += uGrain * 0.12 * (1.0 - n.z);
    c = mix(c, uGrain * 0.35, smoothstep(5.0, 0.0, -close) * 0.45);
  } else {
    float e = 1.0;
    vec3 n = normalize(vec3(relief(at - vec2(e, 0.0)) - relief(at + vec2(e, 0.0)), relief(at - vec2(0.0, e)) - relief(at + vec2(0.0, e)), 2.0 * e));
    vec2 grain = hash2(floor(gl_FragCoord.xy / max(1.0, uDpr * 0.8)));
    n = normalize(n + vec3(grain - 0.5, 0.0) * 0.24);
    // Crests shade the troughs behind them.
    float self = 1.0;
    for (float i = 1.0; i < 6.0; i++) {
      float t = (i - 0.5 * jitter) * 2.1;
      self = min(self, 1.0 - smoothstep(-0.2, 1.3, relief(at + sun.xy * t) - h - sun.z * t));
    }
    float day = max(dot(n, sun), 0.0) * min(lit, 0.45 + 0.55 * self);
    float sky = 0.62 + 0.38 * smoothstep(0.0, 4.0, h);
    sky *= 1.0 - 0.6 * exp(-max(close, 0.0) / 11.0);
    vec3 tone = uGrain * (0.9 + 0.2 * grain.x);
    tone *= 1.0 - 0.3 * step(0.965, grain.y);
    tone *= 0.93 + 0.14 * noise(at * 0.012);
    c = tone * (vec3(0.5, 0.52, 0.58) * sky + vec3(1.1, 0.99, 0.85) * day);
    // A few grains catch the sun.
    c += vec3(1.0, 0.95, 0.85) * step(0.994, hash(floor(gl_FragCoord.xy / uDpr) + 3.0)) * day * 0.35;
  }
  if (uHeld > 0.01) {
    float fall = rake(at + sun.xy / sun.z * 9.0).x;
    c *= 1.0 - 0.5 * uHeld * smoothstep(4.0, -3.0, fall) * step(stone, 0.0);
    vec2 r = rake(at);
    float on = smoothstep(0.6, -0.6, r.x) * uHeld;
    vec2 d = vec2(cos(uRake.z), sin(uRake.z));
    vec2 q = at - uRake.xy;
    float run = r.y > 0.5 ? dot(q, vec2(-d.y, d.x)) : dot(q, d), across = r.y > 0.5 ? dot(q, d) : dot(q, vec2(-d.y, d.x));
    vec3 wood = mix(vec3(0.5, 0.29, 0.14), vec3(0.72, 0.47, 0.26), noise(vec2(run * 0.05, across * 0.9) + r.y * 9.0));
    vec2 up = (r.y > 0.5 ? d : vec2(-d.y, d.x)) * across * 0.24;
    wood *= 0.62 + 0.62 * max(dot(normalize(vec3(up, 0.9)), sun), 0.0) + 0.16 * dot(up, sun.xy);
    c = mix(c, wood, on);
  }
  // Late light: warmer towards the sun, falling off away from it.
  vec2 uv = at / uSize;
  c *= mix(vec3(0.86, 0.87, 0.92), vec3(1.06, 1.03, 0.98), smoothstep(1.5, 0.1, length(uv - vec2(0.12, 0.95))));
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

const garden =
  (sand: keyof typeof sands, stones: SandGardenStone[], start: number, spacing: number): SceneSetup =>
  (canvas, root, redraw) => {
    const view = createPass(canvas, shaderInputs + show);
    const base_ = createPass(canvas, shaderInputs + base);
    const comb = createPass(canvas, shaderInputs + pull);
    const baker = createPass(canvas, shaderInputs + bake);
    if (!view || !base_ || !comb || !baker || !canDrawFloat(view.gl)) return null;
    const { gl } = view;
    const places = [view, base_, comb, baker].map((p) => [p.program, gl.getUniformLocation(p.program, "uStones")] as const);
    const rocks = new Float32Array(STONES * 4);
    let map: Target | null = null;
    let still: Target | null = null;
    let built = "";
    let pattern = start;
    /** How far the sweep has got, 0 to 1. */
    let swept = 1;
    let asked = false;
    let changed = true;
    let head: { x: number; y: number } | null = null;
    let angle = 0;
    let came = [1, 0];
    let held = 0;

    const rakeAll = (from: number, to: number, w: number, h: number) => {
      base_.use(map, { uSize: [w, h], uDpr: map!.width / w, uPitch: spacing, uPattern: pattern });
      const a = Math.floor(from * map!.width);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(a, 0, Math.ceil(to * map!.width) - a, map!.height);
      base_.fill();
      gl.disable(gl.SCISSOR_TEST);
    };

    const events = new AbortController();
    root.addEventListener(
      "click",
      (e) => {
        if (!(e.target as Element).closest("[data-rake-again]")) return;
        asked = true;
        redraw();
      },
      { signal: events.signal },
    );

    return {
      draw(f) {
        const { width: w, height: h } = f;
        const key = `${w}x${h}x${f.dpr}`;
        if (key !== built) {
          built = key;
          changed = true;
          swept = 1;
          head = null;
          stones.slice(0, STONES).forEach((s, i) => rocks.set([s.x * w, (1 - s.y) * h, s.size * Math.min(w, h), 1.3 + i * 1.9], i * 4));
          for (const [program, place] of places) {
            gl.useProgram(program);
            gl.uniform4fv(place, rocks);
          }
          for (const old of [map, still]) if (old) freeTarget(gl, old);
          const fine = Math.min(1.5, f.dpr, 2048 / Math.max(w, h));
          map = createTarget(gl, Math.round(w * fine), Math.round(h * fine));
          rakeAll(0, 1, w, h);
          still = createTarget(gl, map.width, map.height);
          baker.use(still, { uSize: [w, h], uDpr: still.width / w });
          baker.fill();
        }
        if (asked) {
          asked = false;
          pattern = (pattern + 1) % patterns.length;
          swept = 0;
        }
        if (swept < 1) {
          const next = f.still ? 1 : Math.min(1, swept + f.dt / SWEEP);
          rakeAll(swept, next, w, h);
          swept = next;
          changed = true;
        }
        if (f.dt) {
          const to = { x: f.pointer.x, y: h - f.pointer.y };
          const on = f.pointer.inside;
          if (on && !head) head = { x: to.x - Math.cos(angle) * REACH, y: to.y - Math.sin(angle) * REACH };
          if (head && on) {
            // Pulled on a stick: it always trails the hand, which keeps the grooves smooth.
            const dx = to.x - head.x, dy = to.y - head.y, far = Math.hypot(dx, dy);
            if (far > REACH + 0.6) {
              const next = { x: to.x - (dx / far) * REACH, y: to.y - (dy / far) * REACH };
              angle = Math.atan2(dy, dx);
              const step = Math.hypot(next.x - head.x, next.y - head.y);
              if (step > 0.3) {
                const [a, b] = [head, next];
                const fine = map!.width / w;
                const room = spacing * TINES * 0.5 + 10;
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
                gl.enable(gl.SCISSOR_TEST);
                comb.use(map, { uSize: [w, h], uDpr: fine, uPitch: spacing, uLine: [a.x, a.y, b.x, b.y], uCame: came });
                const left = Math.floor((Math.min(a.x, b.x) - room) * fine), low = Math.floor((Math.min(a.y, b.y) - room) * fine);
                gl.scissor(left, low, Math.ceil((Math.max(a.x, b.x) + room) * fine) - left, Math.ceil((Math.max(a.y, b.y) + room) * fine) - low);
                comb.fill();
                gl.disable(gl.SCISSOR_TEST);
                gl.disable(gl.BLEND);
                came = [(b.x - a.x) / step, (b.y - a.y) / step];
                head = next;
                changed = true;
              }
            }
          }
          const goal = on ? 1 : 0;
          if (Math.abs(goal - held) > 0.002) {
            held += (goal - held) * Math.min(1, f.dt * 9);
            changed = true;
          } else if (!on) head = null;
        } else changed = true;
        // Still sand costs nothing: the last picture stays up.
        if (!changed) return;
        changed = false;
        view.use(
          null,
          { uSize: [w, h], uDpr: f.dpr, uPitch: spacing, uGrain: sands[sand], uRake: [head?.x ?? 0, head?.y ?? 0, angle, 0], uHeld: head && !f.still ? held : 0, uFront: swept < 1 ? swept * w : -999 },
          { uSand: map!.texture, uStill: still!.texture },
        );
        view.fill();
      },
      dispose() {
        events.abort();
        view.dispose();
      },
    };
  };

export function SandGarden({ sand = "pale", stones = scattered, pattern = "lines", spacing = 16, rakeLabel = "Rake it again", children, className }: SandGardenProps) {
  const layout = JSON.stringify(stones);
  const setup = React.useMemo(() => garden(sand, JSON.parse(layout), patterns.indexOf(pattern), spacing), [sand, layout, pattern, spacing]);
  return (
    <Scene
      setup={setup}
      maxDpr={1.75}
      pauseButton={false}
      fallback={<div className="size-full" style={{ background: `rgb(${sands[sand].map((v) => Math.round(v * 255)).join(" ")})` }} />}
      className={cn("grid min-h-[30rem] w-full touch-pan-y bg-surface-2", className)}
    >
      <div className="pointer-events-none relative flex flex-wrap items-end justify-between gap-4 self-end p-5 *:pointer-events-auto">
        {children ?? <span />}
        <button
          type="button"
          data-rake-again
          className="cursor-pointer rounded-control border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground shadow-ui hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {rakeLabel}
        </button>
      </div>
    </Scene>
  );
}
