"use client";
/**
 * BalloonBunch: glossy balloons on strings that bob, bump into each other and lean away from your hand. Pull them down, or pop one to read its note.
 *
 * Use when: a birthday, work anniversary, milestone or welcome deserves a party people can play with.
 *
 * Usage:
 * ```tsx
 * <BalloonBunch
 *   label="Ana's first year"
 *   balloons={[{ text: "1", note: "One whole year" }, { text: "🎉" }, { text: "48", note: "48 projects shipped" }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { createRope, type Rope } from "@/lib/rope";
import { Scene, createProgram, mix, seeded, type SceneColor, type SceneSetup } from "@/lib/scene";
import { createSolids, dot, isDark, view, type Solid, type Vec3, type View } from "@/lib/solids";

export type Balloon = {
  /** One to six characters printed on it. */
  text?: string;
  /** Shown when it is popped. */
  note?: string;
};

export type BalloonBunchProps = {
  /** What is being celebrated. */
  label: string;
  /** Five to nine look best. */
  balloons: Balloon[];
  onPop?: (balloon: Balloon) => void;
  className?: string;
};

const MOST = 12;
const vertex = `
layout(location = 0) in vec3 aAt; layout(location = 1) in vec3 aNormal;
uniform mat4 uView; uniform vec3 uX, uY, uZ, uAt; uniform vec2 uSize;
out vec3 vNormal, vAt, vOwn;
void main() {
  mat3 turn = mat3(uX, uY, uZ);
  // Squashed one way, it swells the other.
  vec3 k = vec3(uSize.x, uSize.y, uSize.x);
  vOwn = aAt; vAt = uAt + turn * (aAt * k); vNormal = turn * normalize(aNormal / k);
  gl_Position = uView * vec4(vAt, 1.0);
}`;
const fragment = `
uniform vec3 uEye, uColor, uInk, uAir; uniform float uCell, uShade; uniform sampler2D uText;
in vec3 vNormal, vAt, vOwn; out vec4 color;
float studio(vec3 r) {
  vec2 w = vec2(r.x + 0.46, r.y - 0.66);
  // A window with four panes, and a long soft light on the right.
  float window = smoothstep(0.2, 0.17, abs(w.x)) * smoothstep(0.2, 0.17, abs(w.y)) * smoothstep(0.012, 0.03, abs(w.x)) * smoothstep(0.012, 0.03, abs(w.y)) * step(0.0, r.z);
  float strip = smoothstep(0.1, 0.02, abs(r.x - 0.8)) * smoothstep(-0.6, 0.2, r.y) * smoothstep(0.9, 0.3, r.y);
  return window * 0.95 + strip * 0.45;
}
void main() {
  vec3 n = normalize(vNormal), look = normalize(uEye - vAt), r = reflect(-look, n);
  float face = max(dot(n, look), 0.0), edge = pow(1.0 - face, 2.6);
  vec3 base = pow(uColor, vec3(2.2));
  float sun = 0.5 + 0.5 * dot(n, normalize(vec3(-0.4, 0.8, 0.5)));
  // Light comes through thin rubber: brighter in the middle and where the far side is lit.
  vec3 through = base * (0.55 + 0.6 * sun) + base * pow(max(dot(-n, normalize(vec3(-0.4, 0.8, 0.5))), 0.0), 1.5) * 0.55;
  vec3 lit = mix(through, base * base * 0.75 + base * 0.3, edge * 0.7);
  vec2 uv = vOwn.xy * vec2(0.5, 0.5) / 0.86 + 0.5;
  if (vOwn.z > 0.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
    float ink = texture(uText, vec2((uCell + uv.x) / ${MOST}.0, 1.0 - uv.y)).a;
    lit = mix(lit, pow(uInk, vec3(2.2)) * (0.6 + 0.45 * sun), ink * 0.94);
  }
  lit += studio(r) * (0.75 + edge) + edge * pow(uAir, vec3(2.2)) * 0.3;
  lit += pow(max(dot(n, normalize(look + normalize(vec3(-0.4, 0.8, 0.5)))), 0.0), 220.0) * 0.8;
  float a = 0.965;
  color = vec4(pow(clamp(lit * uShade, 0.0, 1.0), vec3(1.0 / 2.2)) * a, a);
}`;

/** A balloon's outline, spun round its middle: wide on top, drawn in to a knot with a small lip. */
function mesh() {
  const around = 40, up = 34, points: number[] = [], faces: number[] = [];
  const line: [number, number][] = [];
  for (let i = 0; i <= up; i++) {
    const a = (i / up) * Math.PI * 0.93, r = Math.sin(a);
    const y = Math.cos(a);
    line.push([r * (y > 0 ? 1 : 1 - 0.2 * y * y), y > 0 ? y * 1.02 : y * 1.24]);
  }
  line.push([0.065, -1.27], [0.055, -1.3], [0.12, -1.37], [0.1, -1.39], [0.001, -1.36]);
  line.forEach(([r, y], i) => {
    const [r0, y0] = line[Math.max(0, i - 1)], [r1, y1] = line[Math.min(line.length - 1, i + 1)];
    const long = Math.hypot(r1 - r0, y1 - y0) || 1, nr = -(y1 - y0) / long, ny = (r1 - r0) / long;
    for (let k = 0; k <= around; k++) {
      const a = (k / around) * Math.PI * 2;
      points.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * nr, ny, Math.sin(a) * nr);
    }
  });
  for (let i = 0; i < line.length - 1; i++)
    for (let k = 0; k < around; k++) {
      const a = i * (around + 1) + k, b = a + around + 1;
      faces.push(a, a + 1, b, a + 1, b + 1, b);
    }
  return { points: new Float32Array(points), faces: new Uint16Array(faces) };
}

/** A point on a rope, rounding off the corner at every joint. */
function along(rope: Rope, at: number): Vec3 {
  const i = Math.floor(at), p = rope.point(i);
  if (i === at) return i === 0 || i === rope.count - 1 ? p : (rope.point(i - 1).map((v, k) => v * 0.17 + p[k] * 0.66 + rope.point(i + 1)[k] * 0.17) as Vec3);
  return p.map((v, k) => (v + rope.point(i + 1)[k]) / 2) as Vec3;
}

type Float = {
  p: Vec3;
  v: Vec3;
  r: number;
  long: number;
  rope: Rope;
  /** 0 flat to 1 full. */
  air: number;
  popped: boolean;
  /** Seconds until it fills again. */
  wait: number;
  squash: number;
  squashing: number;
  phase: number;
  lean: Vec3;
};
type Scrap = { p: Vec3; v: Vec3; age: number; tone: number; size: number; spin: number };

function createBunch(json: string) {
  let onPop = (index: number) => void index;
  const items = (JSON.parse(json) as Balloon[]).slice(0, MOST);
  let order: "pop" | "fill" | null = null;
  let redraw = () => {};
  const setup: SceneSetup = (canvas, root, again) => {
    const solids = createSolids(canvas, { steps: 3 });
    const skin = solids && createProgram(canvas, vertex, fragment);
    if (!solids || !skin) return null;
    redraw = again;
    const { gl, set } = skin;
    const theirs = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null;
    const shape = mesh(), body = gl.createVertexArray();
    gl.bindVertexArray(body);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, shape.points, gl.STATIC_DRAW);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shape.faces, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, theirs);
    const print = gl.createTexture();
    let printed = "";

    const random = seeded(items.length + 11);
    const knot: Vec3 = [0, -1.95, 0];
    const floats: Float[] = items.map((_, i) => {
      // Spread over a dome: one on top, the rest in rings below it.
      const ring = i === 0 ? 0 : i < 5 ? 1 : 2, spot = i * 2.4 + 0.5;
      const out = [0.1, 1.05, 1.55][ring], tall = [2.05, 1.3, 0.45][ring] + random() * 0.25;
      const p: Vec3 = [Math.cos(spot) * out, tall, Math.sin(spot) * out * 0.7];
      const r = 0.6 + random() * 0.1, long = Math.hypot(p[0], p[1] - r * 1.35 - knot[1], p[2]);
      return { p, v: [0, 0, 0], r, long, rope: createRope({ points: 9, length: long, from: knot, along: [0, 1, 0] }), air: 1, popped: false, wait: 0, squash: 0, squashing: 0, phase: random() * 7, lean: [0, 1, 0] };
    });
    const scraps: Scrap[] = [];
    let camera: View | null = null;
    let held: { one: Float; x: number; y: number; moved: number; far: number } | null = null;
    let clock = 0, ran = false;

    const events = new AbortController();
    const on = { signal: events.signal };
    const local = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const find = (at: { x: number; y: number }) => {
      if (!camera) return null;
      const { from, along } = camera.ray(at.x, at.y), d = Math.hypot(...along);
      let best: Float | null = null, close = Infinity;
      for (const b of floats) {
        if (b.popped) continue;
        const o: Vec3 = [b.p[0] - from[0], b.p[1] - from[1], b.p[2] - from[2]];
        const t = dot(o, along) / d, off = Math.sqrt(Math.max(0, dot(o, o) - t * t));
        if (off < b.r * 1.08 && t < close) [best, close] = [b, t];
      }
      return best;
    };
    const burst = (b: Float) => {
      if (b.popped) return;
      const i = floats.indexOf(b);
      b.popped = true;
      b.wait = 5;
      b.rope.free(8);
      for (let k = 0; k < 22; k++) {
        const a = random() * Math.PI * 2, up = random() * 2 - 1, flat = Math.sqrt(1 - up * up);
        const n: Vec3 = [Math.cos(a) * flat, up, Math.sin(a) * flat], fast = 3 + random() * 5;
        scraps.push({ p: [b.p[0] + n[0] * b.r, b.p[1] + n[1] * b.r, b.p[2] + n[2] * b.r], v: [n[0] * fast, n[1] * fast + 1, n[2] * fast], age: 0, tone: i, size: 0.05 + random() * 0.13, spin: random() * 6 });
      }
      // The bang shoves its neighbours.
      for (const o of floats) {
        if (o === b || o.popped) continue;
        const d: Vec3 = [o.p[0] - b.p[0], o.p[1] - b.p[1], o.p[2] - b.p[2]], far = Math.hypot(...d) || 1;
        for (let k = 0; k < 3; k++) o.v[k] += (d[k] / far) * (5.5 / (1 + far * far));
        o.squashing -= 3 / far;
      }
      onPop(i);
    };
    root.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || (e.target instanceof Element && e.target.closest("button, a"))) return;
      const at = local(e), one = find(at);
      if (!one || !camera) return;
      held = { one, ...at, moved: 0, far: camera.project(one.p)[2] };
      root.setPointerCapture(e.pointerId);
    }, on);
    root.addEventListener("pointermove", (e) => {
      const at = local(e);
      if (held) held = { ...held, ...at, moved: held.moved + Math.hypot(at.x - held.x, at.y - held.y) };
      root.style.cursor = held ? "grabbing" : find(at) ? "pointer" : "";
    }, on);
    root.addEventListener("pointerup", () => {
      if (held && held.moved < 6) {
        burst(held.one);
        again();
      }
      held = null;
    }, on);
    root.addEventListener("pointercancel", () => void (held = null), on);
    root.addEventListener("touchmove", (e) => held && e.cancelable && e.preventDefault(), { ...on, passive: false });

    const step = (dt: number, hand: Vec3 | null, over: number) => {
      clock += dt;
      for (const b of floats) {
        if (b.popped) {
          b.wait -= dt;
          if (b.wait > 0) continue;
          // A new one swells up from the knot.
          Object.assign(b, { popped: false, air: 0.05, p: [knot[0], knot[1] + 0.6, 0.1], v: [0, 2, 0] });
        }
        b.air += (1 - b.air) * (1 - Math.exp(-dt * 1.6));
        const breeze = Math.sin(clock * 0.7 + b.phase) * 0.5 + Math.sin(clock * 1.7 + b.phase * 2) * 0.25;
        const f: Vec3 = [breeze * 0.9, 7 * b.air, Math.cos(clock * 0.6 + b.phase) * 0.45];
        for (const o of floats) {
          if (o === b || o.popped) continue;
          const d: Vec3 = [b.p[0] - o.p[0], (b.p[1] - o.p[1]) * 0.9, b.p[2] - o.p[2]], far = Math.hypot(...d) || 1, near = b.r * b.air + o.r * o.air;
          if (far > near) continue;
          const press = (near - far) * 95;
          for (let k = 0; k < 3; k++) f[k] += (d[k] / far) * press;
          b.squashing += (near - far) * dt * 26;
        }
        // Air moves ahead of a hand, so they drift out of its way.
        if (hand && !held) {
          const dx = b.p[0] - hand[0], dy = b.p[1] - hand[1], far = Math.hypot(dx, dy) || 1, push = 11 * over * Math.max(0, 1 - far / 1.3);
          f[0] += (dx / far) * push;
          f[1] += (dy / far) * push * 0.5;
          f[2] -= push * 0.9;
        }
        if (held?.one === b && camera) {
          const { from, along } = camera.ray(held.x, held.y);
          for (let k = 0; k < 3; k++) f[k] += (from[k] + along[k] * held.far - b.p[k]) * 90 - b.v[k] * 9;
          b.squashing += dt * 1.4;
        }
        const slow = Math.exp(-dt * 2.1);
        for (let k = 0; k < 3; k++) {
          b.v[k] = (b.v[k] + f[k] * dt) * slow;
          b.p[k] += b.v[k] * dt;
        }
        // The string: free to go slack, never to stretch.
        const neck = b.r * b.air * 1.36;
        const s: Vec3 = [b.p[0] - b.lean[0] * neck - knot[0], b.p[1] - b.lean[1] * neck - knot[1], b.p[2] - b.lean[2] * neck - knot[2]], long = Math.hypot(...s) || 1;
        if (long > b.long) {
          const n = s.map((v) => v / long) as Vec3, out = Math.max(0, dot(b.v, n));
          for (let k = 0; k < 3; k++) {
            b.p[k] -= n[k] * (long - b.long);
            b.v[k] -= n[k] * out * 1.12;
          }
        }
        b.p[1] = Math.max(b.p[1], knot[1] + b.r * 0.6);
        const want: Vec3 = [s[0] / long * 0.75 + b.v[0] * 0.1, 1, s[2] / long * 0.75 + b.v[2] * 0.1], size = Math.hypot(...want);
        for (let k = 0; k < 3; k++) b.lean[k] += (want[k] / size - b.lean[k]) * (1 - Math.exp(-dt * 7));
        const unit = Math.hypot(...b.lean);
        for (let k = 0; k < 3; k++) b.lean[k] /= unit;
        b.squashing += (-b.squash * 190 - b.squashing * 9) * dt;
        b.squash = clamp(b.squash + b.squashing * dt, -0.16, 0.16);
      }
      for (const b of floats) {
        b.rope.pin(0, ...knot);
        if (!b.popped) {
          const neck = b.r * b.air * 1.36;
          b.rope.pin(8, b.p[0] - b.lean[0] * neck, b.p[1] - b.lean[1] * neck, b.p[2] - b.lean[2] * neck);
        }
        b.rope.step(dt, { gravity: [0, b.popped ? -16 : -3, 0], keep: b.popped ? 0.25 : 0.03 });
        if (b.popped) for (let i = 1; i < 9; i++) if (b.rope.at[i * 3 + 1] < knot[1] - 0.3) b.rope.at[i * 3 + 1] = knot[1] - 0.3;
      }
      for (let i = scraps.length - 1; i >= 0; i--) {
        const c = scraps[i];
        c.age += dt;
        const slow = Math.exp(-dt * 3.4);
        c.v[1] -= 9 * dt;
        for (let k = 0; k < 3; k++) {
          c.v[k] *= slow;
          c.p[k] += c.v[k] * dt;
        }
        if (c.age > 1.6) scraps.splice(i, 1);
      }
    };

    return {
      draw(f) {
        if (order === "pop") {
          const left = floats.filter((b) => !b.popped);
          if (left.length) burst(left.reduce((a, b) => (b.p[2] > a.p[2] ? b : a)));
        }
        if (order === "fill") for (const b of floats) b.wait = Math.min(b.wait, 0);
        order = null;
        const near = camera?.ray(f.pointer.x, f.pointer.y);
        const t = near ? (0.4 - near.from[2]) / near.along[2] : 0;
        const hand = near ? (near.from.map((v, k) => v + near.along[k] * t) as Vec3) : null;
        if (!ran) for (let i = 0; i < 200; i++) step(1 / 60, null, 0);
        ran = true;
        if (f.still) {
          // Popping still works without motion: it is simply gone.
          scraps.length = 0;
        } else for (let k = 0; k < 2; k++) if (f.dt) step(f.dt / 2, hand, f.pointer.over);

        camera = view(f, {
          target: [0, 0.05, 0],
          fit: [[0, 2.95, 0], [0, -2.85, 0], [-2.35, 1, 0], [2.35, 1, 0]],
          lens: 30,
          yaw: f.still ? -0.1 : -0.1 + (f.pointer.x / f.width - 0.5) * -0.24 * f.pointer.over,
          pitch: 0.04,
        });
        const { background, surface, foreground, accent } = f.colors, dark = isDark(f);
        const white: SceneColor = { css: "", rgb: [1, 1, 1] };
        const tones = [accent, mix(accent, white, 0.55), mix(foreground, background, dark ? 0.12 : 0.08), { css: "", rgb: [accent.rgb[0], Math.min(1, accent.rgb[1] + 0.42), accent.rgb[2]] as Vec3 }, mix(surface, white, dark ? 0.75 : 0.5)];
        const tone = (i: number) => tones[(i * 3) % tones.length];
        const bright = (c: SceneColor) => c.rgb[0] * 0.299 + c.rgb[1] * 0.587 + c.rgb[2] * 0.114;

        if (printed !== f.font + document.fonts?.status) {
          printed = f.font + document.fonts?.status;
          const cell = 256, paper = Object.assign(document.createElement("canvas"), { width: cell * MOST, height: cell }), ctx = paper.getContext("2d")!;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          items.forEach(({ text }, i) => {
            if (!text) return;
            ctx.font = `700 100px ${f.font}`;
            const size = Math.min(132, (cell * 0.68 * 100) / ctx.measureText(text).width);
            ctx.font = `700 ${size}px ${f.font}`;
            ctx.fillText(text, (i + 0.5) * cell, cell * 0.56);
          });
          // The shapes helper keeps its shadow map on the first slot.
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, print);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.activeTexture(gl.TEXTURE0);
        }

        // Strings, scraps and the wrapped box that holds them all down.
        const list: Solid[] = [
          { at: [0, knot[1] - 0.3, 0], size: [0.86, 0.6, 0.86], round: 0.05, color: accent.rgb },
          { at: [0, knot[1] - 0.3, 0], size: [0.16, 0.615, 0.875], round: 0.02, color: tones[4].rgb },
          { at: [0, knot[1] - 0.3, 0], size: [0.875, 0.615, 0.16], round: 0.02, color: tones[4].rgb },
          { at: [0, knot[1] + 0.02, 0], size: [0.16, 0.1, 0.16], round: 0.05, color: tones[4].rgb },
        ];
        const thread = mix(foreground, background, 0.35).rgb;
        for (const b of floats)
          for (let i = 0; i < 16; i++) {
            const p = along(b.rope, i / 2), q = along(b.rope, (i + 1) / 2), d: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], long = Math.hypot(...d) || 1e-4;
            const y = d.map((v) => v / long) as Vec3, flat = Math.hypot(y[1], y[2]) || 1, x: Vec3 = Math.abs(y[0]) > 0.99 ? [0, 1, 0] : [flat, (-y[0] * y[1]) / flat, (-y[0] * y[2]) / flat];
            const z: Vec3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
            list.push({ at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], size: [0.018, long + 0.012, 0.018], round: 0.008, turn: [x, y, z], color: thread, glow: 0.4 });
          }
        for (const c of scraps) {
          const a = c.spin + c.age * 9, k = clamp((1.6 - c.age) * 2);
          list.push({ at: c.p, size: [c.size * k, c.size * 1.5 * k, 0.012], round: 0.005, turn: [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0.6], [Math.sin(a) * 0.6, -Math.cos(a) * 0.6, 0.8]], color: tone(c.tone).rgb });
        }
        solids.draw(f, camera, list, { center: [0, 0, 0], reach: 3.6, floor: knot[1] - 0.6 });

        gl.useProgram(skin.program);
        gl.bindVertexArray(body);
        gl.enable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        gl.uniform1i(gl.getUniformLocation(skin.program, "uText"), 1);
        gl.uniformMatrix4fv(gl.getUniformLocation(skin.program, "uView"), false, camera.matrix);
        set("uEye", camera.eye);
        set("uAir", background.rgb);
        // Far ones first, so the near ones tint what is behind them.
        for (const b of floats.filter((b) => !b.popped).sort((p, q) => camera!.project(q.p)[2] - camera!.project(p.p)[2])) {
          const i = floats.indexOf(b), c = tone(i), y = b.lean;
          const to: Vec3 = [camera.eye[0] - b.p[0], 0, camera.eye[2] - b.p[2]], turn = Math.sin(clock * 0.5 + b.phase) * 0.22;
          const far = Math.hypot(...to), fx = to[0] / far, fz = to[2] / far;
          const z0: Vec3 = [fx * Math.cos(turn) - fz * Math.sin(turn), 0, fx * Math.sin(turn) + fz * Math.cos(turn)], k = dot(z0, y);
          const z1: Vec3 = [z0[0] - y[0] * k, z0[1] - y[1] * k, z0[2] - y[2] * k], long = Math.hypot(...z1), z = z1.map((v) => v / long) as Vec3;
          const r = b.r * b.air;
          set("uX", [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]);
          set("uY", y);
          set("uZ", z);
          set("uAt", b.p);
          set("uSize", [r * (1 + b.squash * 0.6), r * (1 - b.squash)]);
          set("uColor", c.rgb);
          set("uInk", bright(c) > 0.52 ? [0.08, 0.08, 0.09] : [1, 1, 1]);
          set("uCell", i);
          // Those further back sit in the others' shade.
          set("uShade", clamp(0.92 + b.p[2] * 0.12, 0.72, 1.04));
          gl.drawElements(gl.TRIANGLES, shape.faces.length, gl.UNSIGNED_SHORT, 0);
        }
        gl.enable(gl.CULL_FACE);
        gl.bindVertexArray(null);
      },
      dispose() {
        events.abort();
        solids.dispose();
      },
    };
  };
  return {
    setup,
    listen: (fn: (index: number) => void) => void (onPop = (i) => void fn(i)),
    tell(next: "pop" | "fill") {
      order = next;
      redraw();
    },
  };
}

export function BalloonBunch({ label, balloons, onPop, className }: BalloonBunchProps) {
  // Keyed by content, so passing the same balloons again doesn't blow them all up again.
  const json = JSON.stringify(balloons);
  const bunch = React.useMemo(() => createBunch(json), [json]);
  const [note, setNote] = React.useState("");
  React.useEffect(() => {
    bunch.listen((i) => {
      setNote(balloons[i].note ?? "Pop!");
      onPop?.(balloons[i]);
    });
  });
  return (
    <div className={cn("@container relative w-full text-foreground", className)}>
      <Scene label={label} setup={bunch.setup} className="aspect-[4/5] w-full touch-pan-y select-none @lg:aspect-[5/4]" />
      <div className="mt-2 flex min-h-10 flex-wrap items-center justify-center gap-3">
        <p role="status" className="text-center text-base font-medium">{note}</p>
        <button
          type="button"
          onClick={() => bunch.tell("pop")}
          className="h-10 cursor-pointer rounded-control border border-border bg-surface px-4 text-sm font-medium whitespace-nowrap text-foreground shadow-ui transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
        >
          Pop one
        </button>
      </div>
    </div>
  );
}
