"use client";
/**
 * GravitySheet: heavy balls sink into a stretched sheet, and marbles race round the dips they make. Pick one up, carry it and let it drop.
 *
 * Use when: showing that some things carry more weight than others, like priorities, markets, customers or budget lines.
 *
 * Usage:
 * ```tsx
 * <GravitySheet
 *   label="Where the budget goes"
 *   items={[{ label: "Product", weight: 60 }, { label: "Sales", weight: 25 }, { label: "Events", weight: 8 }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { Scene, createProgram, mix, seeded, type SceneSetup } from "@/lib/scene";
import { createSolids, isDark, view, type Solid, type Vec3, type View } from "@/lib/solids";

export type GravityItem = {
  label: string;
  /** Any positive number. The heaviest one makes the deepest dip. */
  weight: number;
};

export type GravitySheetProps = {
  /** What is being weighed. */
  label: string;
  /** Two to six things. */
  items: GravityItem[];
  /** How many marbles run around. */
  marbles?: number;
  /** Written after each weight, like "%" or " deals". */
  suffix?: string;
  className?: string;
};

/** Half the width of the sheet. */
const HALF = 4;
const MOST = 6;

const sheetVertex = `
layout(location = 0) in vec2 aAt;
uniform mat4 uView; uniform vec4 uWell[${MOST}]; uniform vec4 uWave[${MOST}];
out vec2 vAt; out vec3 vNormal; out float vDeep; out vec3 vWorld;
float sink(vec2 p) {
  float h = 0.0;
  for (int i = 0; i < ${MOST}; i++) {
    float d = length(p - uWell[i].xy);
    h -= uWell[i].z / (1.0 + d * d / (uWell[i].w * uWell[i].w));
    // Rings running outwards after a drop.
    h += uWave[i].x * sin(d * 5.0 - uWave[i].y * 9.0) * exp(-d * 0.55) * smoothstep(0.0, 0.5, uWave[i].y * 1.8 - d + 0.5);
  }
  vec2 edge = smoothstep(vec2(${HALF}.0), vec2(${HALF - 1}.0), abs(p));
  return h * edge.x * edge.y;
}
void main() {
  float e = 0.03, h = sink(aAt);
  vNormal = normalize(vec3(h - sink(aAt + vec2(e, 0.0)), e, h - sink(aAt + vec2(0.0, e))));
  vAt = aAt; vDeep = -h; vWorld = vec3(aAt.x, h, aAt.y);
  gl_Position = uView * vec4(vWorld, 1.0);
}`;
const sheetFragment = `
uniform vec3 uLine, uSheet, uAccent, uEye; uniform vec4 uBall[${MOST}]; uniform float uDark;
in vec2 vAt; in vec3 vNormal, vWorld; in float vDeep; out vec4 color;
void main() {
  vec3 n = normalize(vNormal), look = normalize(uEye - vWorld);
  vec2 cell = vAt * 3.0, width = fwidth(cell);
  vec2 d = abs(fract(cell - 0.5) - 0.5) / width;
  float fine = 1.0 - smoothstep(0.35, 1.35, min(d.x, d.y));
  float lit = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.7, 0.4)));
  float sheen = pow(max(dot(reflect(-look, n), normalize(vec3(-0.3, 0.9, 0.3))), 0.0), 18.0);
  float shade = 1.0;
  for (int i = 0; i < ${MOST}; i++) {
    // Balls darken the cloth around where they touch it, and drop a shadow when lifted.
    float r = uBall[i].w, far = length(vAt - uBall[i].xy - vec2(0.36, -0.42) * uBall[i].z * 0.4);
    if (r > 0.0) shade *= 1.0 - 0.6 * smoothstep(r * (1.5 + uBall[i].z), r * 0.3, far) / (1.0 + uBall[i].z);
  }
  float deep = clamp(vDeep * 0.62, 0.0, 1.0);
  vec3 base = mix(uSheet, uAccent, deep * mix(0.22, 0.34, uDark)) * mix(0.68, 1.08, lit) * shade + sheen * mix(0.05, 0.1, uDark);
  vec3 line = mix(uLine, uAccent, smoothstep(0.05, 0.8, deep)) * mix(0.75, 1.0, shade);
  vec3 c = mix(base, line, fine * mix(0.34, 0.95, deep));
  vec2 far = pow(abs(vAt) / ${HALF}.0, vec2(3.0));
  float a = smoothstep(0.92, 0.4, far.x + far.y);
  color = vec4(clamp(c, 0.0, 1.0) * a, a);
}`;

type Ball = { x: number; z: number; vx: number; vz: number; r: number; deep: number; wide: number; /** Share of its weight on the sheet, with its speed. */ press: number; push: number; lift: number; wave: number; since: number; home: [number, number] };

function createSheet(json: string, marbles: number): SceneSetup {
  const items = (JSON.parse(json) as GravityItem[]).slice(0, MOST);
  return (canvas, root, redraw) => {
    const solids = createSolids(canvas, { steps: 4 });
    const sheet = solids && createProgram(canvas, sheetVertex, sheetFragment);
    if (!solids || !sheet) return null;
    const { gl } = sheet;
    // The shapes helper refills the buffer it left bound, so put that one back when the sheet is ready.
    const theirs = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null;
    const cells = 110;
    const grid = gl.createVertexArray();
    gl.bindVertexArray(grid);
    const at = new Float32Array((cells + 1) ** 2 * 2), faces = new Uint16Array(cells * cells * 6);
    for (let j = 0, i = 0; j <= cells; j++) for (let k = 0; k <= cells; k++, i++) at.set([(k / cells - 0.5) * 2 * HALF, (j / cells - 0.5) * 2 * HALF], i * 2);
    for (let j = 0, i = 0; j < cells; j++)
      for (let k = 0; k < cells; k++, i += 6) {
        const a = j * (cells + 1) + k, b = a + cells + 1;
        faces.set([a, b, a + 1, a + 1, b, b + 1], i);
      }
    const points = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, at, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, theirs);

    const most = Math.max(...items.map((i) => i.weight), 1);
    const random = seeded(items.length * 7 + 3);
    const balls: Ball[] = items.map(({ weight }, i) => {
      const share = Math.cbrt(clamp(weight / most, 0.02));
      const turn = i * 2.4 + 2.6, out = i ? 1.35 + (i / items.length) * 1.5 : 0.55;
      const home: [number, number] = [Math.cos(turn) * out * 1.12, Math.sin(turn) * out];
      return { x: home[0], z: home[1], vx: 0, vz: 0, r: 0.16 + share * 0.42, deep: 0.2 + clamp(weight / most) ** 0.7 * 1.75, wide: 0.36 + share * 0.62, press: 1, push: 0, lift: 0, wave: 0, since: 9, home };
    });
    const running = Array.from({ length: marbles }, (_, i) => ({ x: 0, z: 0, vx: 0, vz: 0, wait: i * 0.18, trail: [] as Vec3[], tone: i % 3 }));

    const height = (x: number, z: number, skip?: Ball) => {
      let h = 0;
      for (const b of balls) if (b !== skip) h -= (b.deep * b.press) / (1 + ((x - b.x) ** 2 + (z - b.z) ** 2) / b.wide ** 2);
      const edge = (v: number) => {
        const t = clamp(HALF - Math.abs(v));
        return t * t * (3 - 2 * t);
      };
      return h * edge(x) * edge(z);
    };
    const slope = (x: number, z: number, skip?: Ball): [number, number] => {
      const e = 0.02;
      return [(height(x + e, z, skip) - height(x - e, z, skip)) / (2 * e), (height(x, z + e, skip) - height(x, z - e, skip)) / (2 * e)];
    };
    const launch = (m: (typeof running)[number]) => {
      // Start on a ring round one of the balls, at about the speed that keeps it there.
      const b = balls[Math.floor(random() * Math.min(balls.length, 3))];
      const turn = random() * Math.PI * 2, out = b.wide * (1.5 + random() * 1.3);
      m.x = clamp(b.x + Math.cos(turn) * out, -HALF + 0.9, HALF - 0.9);
      m.z = clamp(b.z + Math.sin(turn) * out, -HALF + 0.9, HALF - 0.9);
      const [sx, sz] = slope(m.x, m.z), speed = Math.sqrt(Math.hypot(sx, sz) * 9 * out) * (0.82 + random() * 0.3), way = random() < 0.8 ? 1 : -1;
      m.vx = -Math.sin(turn) * speed * way;
      m.vz = Math.cos(turn) * speed * way;
      m.trail = [];
    };

    let camera: View | null = null;
    let held: Ball | null = null;
    let hand = { x: 0, y: 0 };
    let ran = false, still = false;
    const labels = [...root.querySelectorAll<HTMLElement>("[data-ball]")];
    const events = new AbortController();
    const on = { signal: events.signal };
    const local = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    /** The middle of a ball, resting where its side first touches the dip. */
    const middle = (b: Ball): Vec3 => {
      let y = -Infinity;
      const others = height(b.x, b.z, b);
      for (let i = 0; i <= 8; i++) {
        const d = (i / 8) * b.r;
        y = Math.max(y, Math.sqrt(b.r * b.r - d * d) - (b.deep * b.press) / (1 + (d * d) / (b.wide * b.wide)));
      }
      return [b.x, others + y + b.lift, b.z];
    };
    const find = (p: { x: number; y: number }) => {
      if (!camera) return null;
      let best: Ball | null = null, close = Infinity;
      for (const b of balls) {
        const m = middle(b), [x, y, far] = camera.project(m), [, top] = camera.project([m[0], m[1] + b.r, m[2]]);
        // Its label is a handle too.
        const label = labels[balls.indexOf(b)], onLabel = Math.abs(p.x - x) < label.offsetWidth / 2 && p.y < top && p.y > top - label.offsetHeight - 12;
        if ((onLabel || Math.hypot(p.x - x, p.y - y) < Math.max(24, (y - top) * 1.15)) && far < close) [best, close] = [b, far];
      }
      return best;
    };
    root.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || (e.target instanceof Element && e.target.closest("button, a"))) return;
      held = find((hand = local(e)));
      if (!held) return;
      root.setPointerCapture(e.pointerId);
    }, on);
    root.addEventListener("pointermove", (e) => {
      const p = local(e);
      if (held) hand = p;
      root.style.cursor = held ? "grabbing" : find(p) ? "grab" : "";
    }, on);
    for (const type of ["pointerup", "pointercancel"] as const) root.addEventListener(type, () => void (held = null), on);
    root.addEventListener("keydown", (e) => {
      const b = balls[labels.findIndex((el) => el.contains(e.target as Node))];
      const by = { ArrowLeft: [-0.4, 0], ArrowRight: [0.4, 0], ArrowUp: [0, -0.4], ArrowDown: [0, 0.4] }[e.key];
      if (!b || !by) return;
      e.preventDefault();
      // The sheet is turned on screen, so turn the step back.
      const c = Math.cos(0.5), s = Math.sin(0.5), dx = by[0] * c - by[1] * s, dz = by[0] * s + by[1] * c, limit = HALF - 1.6;
      b.home = [clamp(b.home[0] + dx, -limit, limit), clamp(b.home[1] + dz, -limit, limit)];
      if (still) [b.x, b.z] = b.home;
      else [b.vx, b.vz] = [(b.home[0] - b.x) * 3, (b.home[1] - b.z) * 3];
      redraw();
    }, on);
    root.addEventListener("touchmove", (e) => held && e.cancelable && e.preventDefault(), { ...on, passive: false });

    const step = (dt: number) => {
      for (const b of balls) {
        b.since += dt;
        b.wave *= Math.exp(-dt * 1.9);
        if (b === held && camera) {
          const { from, along } = camera.ray(hand.x, hand.y), t = (0.75 - from[1]) / along[1];
          const tx = clamp(from[0] + along[0] * t, -HALF + 1.6, HALF - 1.6), tz = clamp(from[2] + along[2] * t, -HALF + 1.6, HALF - 1.6);
          const ease = 1 - Math.exp(-dt * 13);
          b.vx = ((tx - b.x) * ease) / dt;
          b.vz = ((tz - b.z) * ease) / dt;
          b.lift += (0.95 - b.lift) * (1 - Math.exp(-dt * 9));
        } else {
          if (b.lift > 0) {
            b.push -= 22 * dt;
            b.lift += b.push * dt;
            if (b.lift <= 0) {
              // Lands: the sheet gives, throws rings and bounces back.
              b.lift = 0;
              b.wave = Math.min(0.26, -b.push * 0.034 * (0.5 + b.deep));
              b.since = 0;
              b.push = Math.min(-b.push, 9);
            }
          }
          // Downhill towards the others, held near home by its own dent, and kept from piling up.
          const [sx, sz] = slope(b.x, b.z, b);
          let fx = -sx * 0.9 + (b.home[0] - b.x) * 0.5, fz = -sz * 0.9 + (b.home[1] - b.z) * 0.5;
          for (const o of balls) {
            const dx = b.x - o.x, dz = b.z - o.z, far = Math.hypot(dx, dz) || 1, near = (b.r + o.r) * 1.35 + 0.15;
            if (o === b || far > near || o.lift > 0.4) continue;
            // Light ones give way to heavy ones.
            const give = (24 * o.r ** 3) / (b.r ** 3 + o.r ** 3);
            fx += (dx / far) * (near - far) * give;
            fz += (dz / far) * (near - far) * give;
          }
          const slow = Math.exp(-dt * 2.4);
          b.vx = (b.vx + fx * dt) * slow;
          b.vz = (b.vz + fz * dt) * slow;
        }
        const limit = HALF - 1.4;
        if (Math.abs(b.x + b.vx * dt) > limit) b.vx *= -0.4;
        if (Math.abs(b.z + b.vz * dt) > limit) b.vz *= -0.4;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        // Dropping where you left it makes that its new home.
        if (b === held) b.home = [b.x, b.z];
        if (b.lift === 0 || b === held) {
          const want = b === held ? 0 : 1;
          b.push += ((want - b.press) * 150 - b.push * 7) * dt * (b === held ? 0 : 1);
          b.press = b === held ? b.press * Math.exp(-dt * 11) : clamp(b.press + b.push * dt, 0, 1.35);
          if (b === held) b.push = 0;
        }
      }
      for (const m of running) {
        if (m.wait > 0) {
          m.wait -= dt;
          if (m.wait <= 0) launch(m);
          continue;
        }
        for (let k = 0; k < 2; k++) {
          const [sx, sz] = slope(m.x, m.z), d = dt / 2;
          m.vx -= sx * 9 * d;
          m.vz -= sz * 9 * d;
          m.x += m.vx * d;
          m.z += m.vz * d;
        }
        const slow = Math.exp(-dt * 0.035);
        m.vx *= slow;
        m.vz *= slow;
        for (const b of balls) {
          const dx = m.x - b.x, dz = m.z - b.z, far = Math.hypot(dx, dz) || 1, near = b.r * 0.8 + 0.07;
          if (far > near || b.lift > 0.2) continue;
          // Clips off a heavy ball with a spark of extra speed.
          const into = (m.vx * dx + m.vz * dz) / far;
          if (into < 0) {
            m.vx -= (dx / far) * into * 1.85;
            m.vz -= (dz / far) * into * 1.85;
          }
          m.x = b.x + (dx / far) * near;
          m.z = b.z + (dz / far) * near;
        }
        m.trail.unshift([m.x, height(m.x, m.z) + 0.075, m.z]);
        m.trail.length = Math.min(m.trail.length, 11);
        const slowly = Math.hypot(m.vx, m.vz) < 0.35;
        if (Math.max(Math.abs(m.x), Math.abs(m.z)) > HALF - 0.5 || (slowly && random() < dt)) {
          m.wait = 0.5 + random();
          m.trail = [];
        }
      }
    };

    return {
      draw(f) {
        if (!ran && f.still) for (let i = 0; i < 150; i++) step(1 / 60);
        ran = true;
        still = f.still;
        if (f.dt) step(f.dt);
        const tall = f.height > f.width * 0.95;
        camera = view(f, {
          target: [0, -0.5, 0.15],
          fit: [[-3.3, 0, -3.3], [3.3, 0, -3.3], [-3.3, 0, 3.3], [3.3, 0, 3.3]],
          lens: 32,
          yaw: 0.5 + f.yaw + (f.still ? 0 : (f.pointer.x / f.width - 0.5) * -0.2 * f.pointer.over * (held ? 0 : 1)),
          pitch: tall ? 0.95 : 0.74,
        });
        const { background, surface, foreground, accent } = f.colors, dark = isDark(f);
        const steel: Vec3 = dark ? [0.72, 0.74, 0.78] : [0.3, 0.31, 0.35];
        const pearl = mix(surface, foreground, dark ? 0.85 : 0.04).rgb;
        const list: Solid[] = balls.map((b, i) => ({ at: middle(b), size: [b.r * 2, b.r * 2, b.r * 2], round: b.r, color: i === 0 ? accent.rgb : i % 2 ? steel : pearl, metal: i === 0 ? 0.3 : i % 2 ? 1 : 0.15 }));
        for (const m of running)
          m.trail.forEach((p, i) => {
            // A bead with a tail of smaller ones, drawn solid because the sheet is painted after them.
            const r = i ? 0.042 * (1 - i / 12) : 0.078;
            list.push({ at: p, size: [r * 2, r * 2, r * 2], round: r, color: m.tone ? accent.rgb : steel, metal: m.tone ? 0.2 : 1, glow: i ? 0.5 : 0 });
          });
        solids.draw(f, camera, list, { center: [0, -0.4, 0], reach: 4.6 });

        gl.useProgram(sheet.program);
        gl.bindVertexArray(grid);
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.uniformMatrix4fv(gl.getUniformLocation(sheet.program, "uView"), false, camera.matrix);
        const pack = (name: string, one: (b: Ball) => number[]) => {
          const v = new Float32Array(MOST * 4);
          balls.forEach((b, i) => v.set(one(b), i * 4));
          if (name === "uWell") for (let i = balls.length; i < MOST; i++) v[i * 4 + 3] = 1;
          gl.uniform4fv(gl.getUniformLocation(sheet.program, name), v);
        };
        pack("uWell", (b) => [b.x, b.z, b.deep * b.press, b.wide]);
        pack("uWave", (b) => [b.wave, b.since, 0, 0]);
        pack("uBall", (b) => [b.x, b.z, b.lift, b.r]);
        sheet.set("uSheet", mix(background, dark ? foreground : surface, dark ? 0.07 : 0.7).rgb);
        sheet.set("uLine", mix(background, foreground, dark ? 0.5 : 0.42).rgb);
        sheet.set("uAccent", accent.rgb);
        sheet.set("uEye", camera.eye);
        sheet.set("uDark", dark ? 1 : 0);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
        gl.enable(gl.CULL_FACE);
        gl.bindVertexArray(null);

        labels.forEach((el, i) => {
          const b = balls[i], m = middle(b);
          const [x, y] = camera!.project([m[0], m[1] + b.r + 0.1, m[2]]), w = el.offsetWidth / 2 + 6;
          el.style.transform = `translate(${clamp(x, w, Math.max(w, f.width - w)).toFixed(1)}px, ${Math.max(y - 4, 32).toFixed(1)}px) translate(-50%, -100%)`;
          el.style.opacity = "1";
        });
      },
      dispose() {
        events.abort();
        solids.dispose();
      },
    };
  };
}

export function GravitySheet({ label, items, marbles = 14, suffix = "", className }: GravitySheetProps) {
  // Keyed by content, so passing the same numbers again doesn't start over.
  const json = JSON.stringify(items);
  const hint = React.useId();
  const setup = React.useMemo(() => createSheet(json, marbles), [json, marbles]);
  return (
    <div className={cn("@container w-full text-foreground", className)}>
      <Scene label={label} setup={setup} drag={false} className="aspect-square w-full touch-pan-y select-none @lg:aspect-[16/11]">
        <p id={hint} className="sr-only">Arrow keys move this ball.</p>
        <ul>
          {items.slice(0, MOST).map((item) => (
            <li key={item.label} data-ball="" className="pointer-events-none absolute top-0 left-0 opacity-0">
              <button
                type="button"
                aria-describedby={hint}
                className="flex items-baseline gap-1.5 rounded-control border border-border bg-surface px-2.5 py-1 text-xs font-medium whitespace-nowrap text-foreground shadow-ui focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {item.label}
                <span className="hidden text-muted tabular-nums @md:inline">{`${item.weight}${suffix}`}</span>
              </button>
            </li>
          ))}
        </ul>
      </Scene>
    </div>
  );
}
