"use client";
/**
 * FluidCursor: coloured ink that swirls behind the cursor. It is a real fluid simulation, so strokes
 * curl, collide and slowly settle. When nobody is steering, a slow hand keeps it moving.
 *
 * Use when: a hero or portfolio should reward people for moving the mouse.
 *
 * Usage:
 * ```tsx
 * <FluidCursor className="min-h-[560px]">
 *   <h1 className="display text-6xl">Make a mess</h1>
 * </FluidCursor>
 * ```
 */
import * as React from "react";
import type { SceneSetup } from "@/lib/scene";
import { ShaderScene, canDrawFloat, createInputs, createPass, createTarget, freeTarget, shaderInputs, type Target } from "@/lib/shader";

export type FluidCursorProps = {
  /** How tightly the ink curls, 0 to 1. */
  curl?: number;
  /** How long the ink lingers, in seconds. */
  linger?: number;
  /** Width of the stroke, 1 is normal. */
  size?: number;
  /** Keep the ink moving when nobody is steering. */
  idle?: boolean;
  children?: React.ReactNode;
  className?: string;
};

/** Cells along the short side, for the flow and for the ink. */
const FLOW = 112;
const INK = 400;
/** The ink before anyone sees it. */
const ROUGH = 160;
const STEP = 1 / 60;

const inputs = `
uniform sampler2D uA, uB; uniform vec2 uCell;
out vec4 color;
#define HERE (gl_FragCoord.xy * uCell)
#define AT(t, x, y) texture(t, HERE + vec2(x, y) * uCell)
`;
/** Speeds are in heights per second, so a cell's flow means the same at any size. */
const programs = {
  /** Carries uB along the flow in uA. */
  carry: `uniform float uStep, uKeep, uAspect;
    void main() { color = texture(uB, HERE - texture(uA, HERE).xy * vec2(1.0 / uAspect, 1.0) * uStep) * uKeep; }`,
  /** Adds a stroke between two points. */
  stroke: `uniform vec4 uLine, uAdd; uniform float uAspect, uWide;
    void main() {
      vec2 k = vec2(uAspect, 1.0), p = (HERE - uLine.xy) * k, d = (uLine.zw - uLine.xy) * k;
      p -= d * clamp(dot(p, d) / max(dot(d, d), 1e-8), 0.0, 1.0);
      color = AT(uA, 0, 0) + uAdd * exp(-dot(p, p) / uWide);
    }`,
  /** Finds spin, and pushes along it so small swirls survive. */
  curl: `uniform float uCurl, uStep, uTall;
    float spin(vec2 o) {
      return AT(uA, o.x + 1.0, o.y).y - AT(uA, o.x - 1.0, o.y).y - AT(uA, o.x, o.y + 1.0).x + AT(uA, o.x, o.y - 1.0).x;
    }
    void main() {
      float here = spin(vec2(0));
      vec2 up = vec2(abs(spin(vec2(0, 1))) - abs(spin(vec2(0, -1))), abs(spin(vec2(-1, 0))) - abs(spin(vec2(1, 0))));
      up /= length(up) + 1e-4;
      vec2 v = AT(uA, 0, 0).xy + up * here * uCurl * uStep;
      // Walls: the flow dies out at the edges.
      vec2 e = smoothstep(0.0, 0.008, HERE) * smoothstep(1.0, 0.992, HERE);
      color = vec4(v * e.x * e.y, 0.0, 1.0);
    }`,
  spread: `void main() { color = vec4(0.5 * (AT(uA, 1, 0).x - AT(uA, -1, 0).x + AT(uA, 0, 1).y - AT(uA, 0, -1).y), 0, 0, 1); }`,
  /** One round of evening out the pressure. */
  press: `void main() { color = vec4((AT(uA, 1, 0).x + AT(uA, -1, 0).x + AT(uA, 0, 1).x + AT(uA, 0, -1).x - AT(uB, 0, 0).x) * 0.25, 0, 0, 1); }`,
  /** Takes the pressure back out, which leaves only swirling motion. */
  settle: `void main() { color = vec4(AT(uA, 0, 0).xy - 0.5 * vec2(AT(uB, 1, 0).x - AT(uB, -1, 0).x, AT(uB, 0, 1).x - AT(uB, 0, -1).x), 0, 1); }`,
};

const show = `
uniform sampler2D uInk; uniform vec2 uCell;
void main() {
  vec2 uv = gl_FragCoord.xy / (uSize * uDpr);
  vec4 ink = texture(uInk, uv);
  float body = 1.0 - exp(-ink.a * 1.7);
  vec3 dye = ink.rgb / max(ink.a, 1e-3);
  // Light the ink as if it had thickness.
  vec2 slope = vec2(texture(uInk, uv + vec2(uCell.x, 0)).a - texture(uInk, uv - vec2(uCell.x, 0)).a,
                    texture(uInk, uv + vec2(0, uCell.y)).a - texture(uInk, uv - vec2(0, uCell.y)).a);
  vec3 n = normalize(vec3(-slope * 1.5, 1.0));
  float lit = dot(n, normalize(vec3(-0.5, 0.7, 0.7)));
  float shine = pow(max(dot(n, normalize(vec3(-0.22, 0.32, 1.0))), 0.0), 60.0) * smoothstep(0.03, 0.5, length(slope) * 1.5);
  dye *= 0.62 + lit * 0.55;
  vec3 c = mix(uBackground, clamp(dye, 0.0, 1.0), body * (uDark > 0.5 ? 0.96 : 0.92));
  c += shine * body * 0.4;
  paint(c);
}`;

const fluid =
  (curl: number, linger: number, size: number, idle: boolean): SceneSetup =>
  (canvas, root) => {
    const pass = {} as Record<keyof typeof programs, NonNullable<ReturnType<typeof createPass>>>;
    for (const name of Object.keys(programs) as (keyof typeof programs)[]) {
      const p = createPass(canvas, inputs + programs[name]);
      if (!p || !canDrawFloat(p.gl)) return null;
      pass[name] = p;
    }
    const screen = createPass(canvas, shaderInputs + show);
    if (!screen) return null;
    const { gl } = screen;
    const input = createInputs(root);

    type Pair = [Target, Target];
    let flow: Pair | null = null;
    let ink: Pair;
    let pair: (cells: number) => Pair;
    let pressure: Pair;
    let spread: Target;
    let aspect = 1;
    let clock = 0;
    let left = 0;
    let hand = { x: 0, y: 0 };
    let palette: number[][] = [];

    const build = (width: number, height: number) => {
      if (flow) [...flow, ...ink, ...pressure, spread].forEach((t) => freeTarget(gl, t));
      aspect = width / height;
      const at = (n: number) => [Math.round(aspect > 1 ? n * Math.min(aspect, 2.6) : n), Math.round(aspect > 1 ? n : n / Math.max(aspect, 0.4))] as const;
      pair = (n) => [createTarget(gl, ...at(n)), createTarget(gl, ...at(n))];
      [flow, ink, pressure, spread] = [pair(FLOW), pair(ROUGH), pair(FLOW), createTarget(gl, ...at(FLOW))];
      [clock, left] = [0, 0];
    };
    /** Swaps the rough ink for the full-size one, keeping what is drawn. */
    const sharpen = () => {
      const rough = ink;
      ink = pair(INK);
      run("carry", ink[0], flow![0], rough[0], { uStep: 0, uKeep: 1 });
      rough.forEach((t) => freeTarget(gl, t));
    };
    const cell = (t: Target) => [1 / t.width, 1 / t.height];
    const run = (name: keyof typeof programs, into: Target, a: Target, b: Target, values = {}) => {
      pass[name].use(into, { uCell: cell(into), uAspect: aspect, uStep: STEP, ...values }, { uA: a.texture, uB: b.texture });
      pass[name].fill();
    };

    const stroke = (from: { x: number; y: number }, to: { x: number; y: number }, colour: number[], amount: number, wide: number) => {
      const line = [from.x, from.y, to.x, to.y];
      const push = 9;
      run("stroke", flow![1], flow![0], flow![0], { uLine: line, uAdd: [(to.x - from.x) * aspect * push, (to.y - from.y) * push, 0, 0], uWide: wide * 1.6 });
      flow!.reverse();
      run("stroke", ink[1], ink[0], ink[0], { uLine: line, uAdd: [...colour.map((v) => v * amount), amount], uWide: wide });
      ink.reverse();
    };

    const step = (dt = STEP, solves = 14) => {
      const [a, b] = flow!;
      run("curl", b, a, a, { uCurl: curl * 9, uStep: dt });
      run("spread", spread, b, b);
      for (let i = 0; i < solves; i++) {
        run("press", pressure[1], pressure[0], spread);
        pressure.reverse();
      }
      run("settle", a, b, pressure[0]);
      run("carry", b, a, a, { uKeep: Math.exp(-dt * 0.55), uStep: dt });
      flow!.reverse();
      run("carry", ink[1], flow![0], ink[0], { uKeep: Math.exp(-dt / linger), uStep: dt });
      ink.reverse();
      clock += dt;
    };

    /** The hand that draws when nobody else does: two loops that never quite repeat. */
    const wander = (t: number, k: number) => ({
      x: 0.5 + 0.31 * Math.sin(t * 0.83 + k * 2.6) + 0.07 * Math.sin(t * 2.3 + k),
      y: 0.5 + 0.27 * Math.cos(t * 1.07 + k * 4.1) + 0.08 * Math.cos(t * 1.9 + k * 2),
    });
    const tint = (t: number) => {
      const at = (((t * 0.33) % palette.length) + palette.length) % palette.length;
      const i = Math.floor(at);
      return palette[i].map((v, c) => v + (palette[(i + 1) % palette.length][c] - v) * (at - i));
    };

    let shape = "";
    let look = "";
    return {
      press: input.press,
      draw(f) {
        gl.disable(gl.BLEND);
        const values = input.read(f);
        const colors = f.colors.accent.css + f.colors.background.css;
        const next = `${Math.round(f.width / 40)}x${Math.round(f.height / 40)}`;
        if (next !== shape || colors !== look) {
          [shape, look] = [next, colors];
          palette = [0, -0.55, -1.15, 0.2].map((turn) => rotate(f.colors.accent.rgb, turn));
          build(f.width, f.height);
          // Open on finished swirls instead of an empty page. Long steps and rough ink until the last few:
          // without a graphics card, doing it all at full quality freezes the page for seconds.
          const dt = STEP * 2.5;
          for (let i = 0; i < 45; i++) {
            if (i === 40) sharpen();
            // Three hands take turns, each drawing a stroke three steps long.
            const k = i % 3;
            stroke(wander(clock * 1.6, k), wander((clock + dt * 3) * 1.6, k), tint(clock * 2.4 + k * 3), 0.63, 0.0032 * size);
            step(dt, 4);
          }
          hand = { x: f.pointer.x / f.width, y: 1 - f.pointer.y / f.height };
        }
        left = Math.min(left + f.dt, STEP * 2);
        while (left >= STEP) {
          left -= STEP;
          const to = { x: f.pointer.x / f.width, y: 1 - f.pointer.y / f.height };
          const far = Math.hypot((to.x - hand.x) * aspect, to.y - hand.y);
          if (f.pointer.inside && far > 0.0008 && far < 0.6) stroke(hand, to, tint(clock), Math.min(0.34, 0.05 + far * 9), 0.0021 * size);
          hand = to;
          if (idle && f.pointer.over < 0.4)
            for (const k of [0, 1]) stroke(wander(clock, k), wander(clock + STEP, k), tint(clock + k * 2), 0.05, 0.0028 * size);
          // A click drops ink that bursts outwards.
          if ((values.uPress as number) < 0.12) {
            const [x, y] = values.uPressAt as number[];
            const at = { x: x / f.width, y: y / f.height };
            for (let i = 0; i < 5; i++) {
              const a = (i / 5) * Math.PI * 2 + clock;
              stroke(at, { x: at.x + (Math.cos(a) * 0.05) / aspect, y: at.y + Math.sin(a) * 0.05 }, tint(clock + i * 0.4), 0.09, 0.0014 * size);
            }
          }
          step();
        }
        screen.use(null, { ...values, uCell: cell(ink[0]) }, { uInk: ink[0].texture });
        screen.fill();
      },
      dispose() {
        input.dispose();
        screen.dispose();
      },
    };
  };

/** Turns a colour around the wheel, keeping its brightness. */
function rotate([r, g, b]: readonly number[], angle: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle) / Math.sqrt(3);
  const k = (1 - c) / 3;
  const mix = (x: number, y: number, z: number) => Math.max(0, Math.min(1, x * (c + k) + y * (k - s) + z * (k + s)));
  return [mix(r, g, b), mix(g, b, r), mix(b, r, g)];
}

export function FluidCursor({ curl = 0.5, linger = 5, size = 1, idle = true, children, className }: FluidCursorProps) {
  const setup = React.useMemo(() => fluid(curl, linger, size, idle), [curl, linger, size, idle]);
  return (
    <ShaderScene setup={setup} maxDpr={1.5} stillTime={0} className={className}>
      {children}
    </ShaderScene>
  );
}
