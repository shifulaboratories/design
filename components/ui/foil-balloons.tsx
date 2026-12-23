"use client";
/**
 * FoilBalloons: a number or short word as shiny foil party balloons on strings. They bob in the air,
 * lean away from the cursor, and squeak and wobble when poked.
 *
 * Use when: a milestone, birthday, launch or sale deserves a party: "100K", "2026", "WOW".
 *
 * Usage:
 * ```tsx
 * <FoilBalloons text="100K" foil="gold" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Scene, type SceneSetup } from "@/lib/scene";
import { createPass, shaderInputs } from "@/lib/shader";
import { distanceField, drawOutline, fieldTexture, inflate, sketch, soften } from "@/lib/shapes";

export type FoilBalloonsProps = {
  /** One to eight letters or digits. */
  text: string;
  /** Colour of the foil. "accent" follows the theme. */
  foil?: "gold" | "silver" | "rose" | "accent";
  /** Show the strings. */
  strings?: boolean;
  /** What it says, for screen readers. Defaults to the text. */
  label?: string;
  className?: string;
};

const foils = { gold: [1, 0.72, 0.29], silver: [0.86, 0.89, 0.94], rose: [1, 0.62, 0.55] } as const;

/** Cells along each side of a letter's picture, and how much of it the letter fills. */
const N = 176;
const FILL = 0.7;

const letterVertex = `
uniform vec2 uSize, uMid; uniform float uSide, uTurn, uSquash;
out vec2 vAt;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vAt = corner;
  vec2 p = corner * uSide * 0.5 * vec2(1.0 + uSquash, 1.0 - uSquash);
  float c = cos(uTurn), s = sin(uTurn);
  p = mat2(c, s, -s, c) * p + uMid;
  gl_Position = vec4(p / uSize * 2.0 - 1.0, 0.0, 1.0);
}`;

const letterFragment = `
in vec2 vAt;
uniform sampler2D uShape; uniform vec3 uFoil; uniform float uLean, uNod, uTurn, uSide, uSeed, uPoke; uniform vec2 uPokeAt;
/** x is distance from the edge, y how far it is puffed out; both in cells. */
vec2 look(vec2 uv) { return texture(uShape, uv).rg; }
float puff(vec2 uv) {
  vec2 s = look(uv);
  float h = s.y;
  // Foil can't stretch, so it gathers in creases that start at the seam and die out towards the middle.
  float into = -s.x;
  const float e = 1.5 / ${N}.0;
  vec2 g = vec2(look(uv + vec2(e, 0)).x - look(uv - vec2(e, 0)).x, look(uv + vec2(0, e)).x - look(uv - vec2(0, e)).x);
  g /= max(length(g), 0.6);
  vec2 rim = uv * ${N}.0 + g * into;
  float fold = noise(rim * 0.23 + uSeed) * 0.62 + noise(rim * 0.52 + uSeed + 9.0) * 0.38;
  float reach_ = 7.0 + 14.0 * noise(rim * 0.09 + 4.0 + uSeed);
  h += (abs(fold - 0.5) * 2.0 - 0.35) * 2.6 * exp(-max(into, 0.0) / reach_) * smoothstep(0.0, 3.0, into);
  // A finger's dent.
  vec2 d = uv - uPokeAt;
  h -= uPoke * 7.0 * exp(-dot(d, d) * 60.0);
  return h;
}
/** A party room: a wide window, a warm lamp, strip lights and a dark floor. */
vec3 room(vec3 r) {
  float y = r.y;
  vec3 c = mix(vec3(0.1, 0.09, 0.11), vec3(0.66, 0.66, 0.72), smoothstep(-0.35, 0.75, y));
  c = mix(c, vec3(0.02), smoothstep(0.16, 0.0, abs(y + 0.16)) * 0.75);
  c += vec3(1.0, 0.98, 0.95) * 1.5 * smoothstep(0.1, 0.0, abs(r.x + 0.42) - 0.17) * smoothstep(0.12, 0.0, abs(y - 0.5) - 0.24);
  c += vec3(1.0, 0.85, 0.7) * 1.2 * smoothstep(0.07, 0.0, abs(r.x - 0.62 + y * 0.2) - 0.045) * smoothstep(0.2, 0.0, abs(y - 0.12) - 0.55);
  c += vec3(0.95, 0.97, 1.0) * 0.75 * smoothstep(0.05, 0.0, abs(y - 0.9));
  c += uAccent * 0.55 * smoothstep(-0.35, -0.85, y);
  return c;
}
void main() {
  vec2 uv = vAt * vec2(0.5, -0.5) + 0.5;
  vec2 s = look(uv);
  // One flat seam runs all the way round.
  const float seam = 3.4;
  float aa = max(fwidth(s.x), 1e-3);
  float a = smoothstep(aa, -aa, s.x - seam);
  if (a <= 0.0) discard;
  const float e = 1.0 / ${N}.0;
  vec2 slope = vec2(puff(uv + vec2(e, 0)) - puff(uv - vec2(e, 0)), puff(uv - vec2(0, e)) - puff(uv + vec2(0, e))) * 0.5;
  vec3 n = normalize(vec3(-slope * 0.95, 1.0));
  float flat_ = smoothstep(-0.6, 0.8, s.x);
  // The seam is pressed foil: nearly flat, with a fine ribbed grain.
  float rib = sin((uv.x + uv.y) * ${N}.0 * 2.2) * 0.035;
  n = normalize(mix(n, vec3(rib, rib, 1.0), flat_));
  // Turning the letter a little slides the whole room across it.
  float cl = cos(uLean), sl = sin(uLean), cn = cos(uNod), sn = sin(uNod);
  n = vec3(n.x * cl + n.z * sl, n.y, n.z * cl - n.x * sl);
  n = vec3(n.x, n.y * cn - n.z * sn, n.z * cn + n.y * sn);
  float ct = cos(uTurn), st = sin(uTurn);
  n.xy = mat2(ct, st, -st, ct) * n.xy;
  vec3 view = normalize(vec3(-vAt * 0.18, 1.0)), r = reflect(-view, n);
  float fresnel = pow(1.0 - max(dot(n, view), 0.0), 4.0);
  vec3 light = room(r);
  vec3 c = light * mix(uFoil * uFoil, uFoil, clamp(light, 0.0, 1.0)) * 1.4;
  c += uFoil * uFoil * 0.13;
  c = mix(c, light, fresnel * 0.5);
  // Darker where the pillow meets the seam.
  c *= 0.5 + 0.5 * smoothstep(-1.0, -9.0, s.x) + 0.32 * flat_;
  c = c / (1.0 + max(max(c.r, c.g), c.b) * 0.16);
  color = vec4(pow(clamp(c, 0.0, 1.0), vec3(0.82)) * a, a);
}`;

const stringVertex = `
uniform vec2 uSize, uFrom, uBend, uEnd; uniform float uWide;
out float vSide, vAlong;
void main() {
  float t = float(gl_VertexID >> 1) / 31.0, side = float(gl_VertexID & 1) * 2.0 - 1.0;
  vec2 p = mix(mix(uFrom, uBend, t), mix(uBend, uEnd, t), t);
  vec2 d = normalize(mix(uBend - uFrom, uEnd - uBend, t) + 1e-4);
  p += vec2(-d.y, d.x) * side * uWide;
  vSide = side; vAlong = t;
  gl_Position = vec4(p / uSize * 2.0 - 1.0, 0.0, 1.0);
}`;
const stringFragment = `
in float vSide, vAlong; uniform vec3 uInk; out vec4 color;
void main() { float a = smoothstep(1.0, 0.35, abs(vSide)) * smoothstep(1.0, 0.75, vAlong) * 0.75; color = vec4(uInk * a, a); }`;

type Letter = { shape: WebGLTexture; wide: number; low: number; x: number; y: number; vx: number; vy: number; lean: number; vl: number; squash: number; vs: number; poke: number; px: number; py: number };

const party =
  (text: string, foil: NonNullable<FoilBalloonsProps["foil"]>, strings: boolean): SceneSetup =>
  (canvas, root) => {
    const balloon = createPass(canvas, shaderInputs + letterFragment, letterVertex);
    const string = createPass(canvas, stringFragment, stringVertex);
    if (!balloon || !string) return null;
    const { gl } = balloon;
    let letters: (Letter | null)[] = [];
    let built = "";
    let touch: { x: number; y: number } | null = null;
    let last = { x: 0, y: 0 };
    const events = new AbortController();
    root.addEventListener("pointerdown", (e) => {
      const box = root.getBoundingClientRect();
      touch = { x: ((e.clientX - box.left) / box.width) * root.clientWidth, y: root.clientHeight - ((e.clientY - box.top) / box.height) * root.clientHeight };
    }, { signal: events.signal });

    const blow = (font: string) => {
      letters.forEach((l) => l && gl.deleteTexture(l.shape));
      letters = [...text.slice(0, 8)].map((letter) => {
        if (!letter.trim()) return null;
        const ctx = sketch(N, N);
        // Every letter at the same height, so "1" doesn't blow up to the size of "M".
        ctx.font = `900 100px ${font}`;
        const ink = ctx.measureText(letter);
        const cap = ctx.measureText("0");
        const tall = cap.actualBoundingBoxAscent + cap.actualBoundingBoxDescent;
        const w = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
        const h = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
        drawOutline(ctx, { text: letter }, font, FILL * Math.min(1, h / tall, w > h ? tall / w : 1) * (w > h ? 1 : Math.min(1, h / tall)), 900);
        const field = distanceField(ctx);
        // Fatten thin strokes and round the corners: balloons have neither.
        const grow = N * 0.022;
        soften(field, N, N, 1);
        const high = inflate(field, N, N, grow);
        soften(high, N, N, 1);
        let left = N, right = 0, low = 0;
        for (let i = 0; i < field.length; i++) {
          field[i] -= grow;
          if (field[i] < 0) [left, right] = [Math.min(left, i % N), Math.max(right, i % N)];
        }
        // The string is tied where the middle of the letter ends.
        for (let row = 0; row < N; row++) if (field[row * N + N / 2] < 0) low = row;
        return { shape: fieldTexture(gl, [field, high], N, N), wide: Math.max(0.2, (right - left) / N), low: low / N, x: 0, y: 0, vx: 0, vy: 0, lean: 0, vl: 0, squash: 0, vs: 0, poke: 0, px: 0.5, py: 0.5 };
      });
    };

    return {
      draw(f) {
        const key = `${f.font} ${document.fonts?.status}`;
        if (key !== built) {
          built = key;
          blow(f.font);
        }
        const gap = 0.035;
        const total = letters.reduce((sum, l) => sum + (l ? l.wide + gap : 0.3), -gap);
        const side = Math.min((f.width * 0.9) / total, (f.height * (strings ? 0.66 : 0.86)) / FILL);
        const centre = f.height * (strings ? 0.62 : 0.5);
        const knot = { x: f.width / 2, y: f.height * 0.01 };
        const pointer = { x: f.pointer.x, y: f.height - f.pointer.y };
        const speed = f.dt ? { x: (pointer.x - last.x) / f.dt, y: (pointer.y - last.y) / f.dt } : { x: 0, y: 0 };
        last = pointer;
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0, 0, 0, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.clear(gl.COLOR_BUFFER_BIT);
        let at = (f.width - total * side) / 2;
        const placed = letters.flatMap((l, i) => {
          if (!l) {
            at += 0.3 * side;
            return [];
          }
          const home = at + (l.wide * side) / 2;
          at += (l.wide + gap) * side;
          const t = f.time * 0.9 + i * 1.7;
          const drift = { x: Math.sin(t * 0.7) * side * 0.012, y: Math.sin(t) * side * 0.03 + (i % 2 ? 1 : -1) * side * 0.022 };
          if (f.dt) {
            const [cx, cy] = [home + l.x, centre + l.y];
            const [dx, dy] = [pointer.x - cx, pointer.y - cy];
            const near = f.pointer.inside ? Math.exp(-(dx * dx + dy * dy) / (side * side * 0.11)) : 0;
            // Moving air pushes light things a lot.
            const push = (v: number) => Math.max(-900, Math.min(900, v)) * near;
            let ax = -l.x * 26 - l.vx * 2.6 + push(speed.x) * 2.2;
            let ay = -l.y * 30 - l.vy * 2.8 + push(speed.y) * 2.2;
            l.vl += (-l.lean * 34 - l.vl * 2.4 + push(speed.x) * 0.02 - (dx / side) * near * 9) * f.dt;
            l.vs += (-l.squash * 260 - l.vs * 9) * f.dt;
            if (touch && Math.abs(touch.x - cx) < l.wide * side * 0.55 && Math.abs(touch.y - cy) < side * 0.45) {
              Object.assign(l, { poke: 1, px: (touch.x - cx) / side + 0.5, py: 0.5 - (touch.y - cy) / side });
              l.vs += 2.2;
              ax -= ((touch.x - cx) * 190) / f.dt / 60;
              ay -= ((touch.y - cy) * 190) / f.dt / 60 - 40 / f.dt / 60;
              l.vl -= ((touch.x - cx) / side) * 7;
            }
            l.poke *= Math.exp(-f.dt * 5);
            l.vx += ax * f.dt;
            l.vy += ay * f.dt;
            l.x += l.vx * f.dt;
            l.y += l.vy * f.dt;
            l.lean += l.vl * f.dt;
            l.squash += l.vs * f.dt;
          }
          return [{ l, i, x: home + l.x + drift.x, y: centre + l.y + drift.y, turn: -l.x / side / 2 + Math.sin(t * 0.8 + 1) * 0.035 - l.lean * 0.12, lean: l.lean + Math.sin(t * 0.55 + 2) * 0.24, nod: Math.sin(t * 0.43) * 0.1 }];
        });
        touch = null;
        if (strings)
          for (const p of placed) {
            const low = (p.l.low - 0.5) * side;
            const from = [p.x + Math.sin(p.turn) * low, p.y - Math.cos(p.turn) * low + 6];
            string.use(null, {
              uSize: [f.width, f.height],
              uFrom: from,
              uBend: [from[0] + Math.sin(f.time * 0.8 + p.i) * side * 0.05 - p.l.vx * 0.05, from[1] * 0.4],
              uEnd: [knot.x + (from[0] - knot.x) * 0.03, knot.y],
              uWide: Math.max(1, side * 0.006),
              uInk: f.colors.muted.rgb,
            });
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 64);
          }
        for (const p of placed) {
          balloon.use(
            null,
            {
              uSize: [f.width, f.height],
              uMid: [p.x, p.y],
              uSide: side,
              uTurn: p.turn,
              uSquash: p.l.squash,
              uLean: p.lean,
              uNod: p.nod,
              uSeed: p.i * 17,
              uPoke: p.l.poke,
              uPokeAt: [p.l.px, p.l.py],
              uAccent: f.colors.accent.rgb,
              uFoil: foil === "accent" ? f.colors.accent.rgb.map((v) => 0.12 + v * 0.88) : foils[foil],
            },
            { uShape: p.l.shape },
          );
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      },
      dispose() {
        events.abort();
        balloon.dispose();
      },
    };
  };

export function FoilBalloons({ text, foil = "gold", strings = true, label, className }: FoilBalloonsProps) {
  const setup = React.useMemo(() => party(text, foil, strings), [text, foil, strings]);
  return (
    <div className={cn("@container relative w-full min-w-0", className)}>
      <p className="sr-only">{label ?? text}</p>
      <Scene
        setup={setup}
        stillTime={2.4}
        fallback={<div className="display grid size-full place-items-center text-[min(24cqw,9rem)] text-accent">{text}</div>}
        className="@container aspect-[2/1] min-h-56 w-full rounded-none!"
      />
    </div>
  );
}
