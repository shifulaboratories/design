"use client";
/**
 * IronFilings: thousands of steel slivers that line up along the pull of real magnets. Drag a magnet by any point, turn it, or let two snap together.
 *
 * Use when: a hero or section about attraction, connection or invisible forces needs a background people can move.
 *
 * Usage:
 * ```tsx
 * <IronFilings magnets={2} className="min-h-[36rem]">
 *   <h1 className="display text-6xl">Pull people in</h1>
 * </IronFilings>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { Scene, createProgram, mix, seeded, type SceneSetup } from "@/lib/scene";

export type IronFilingsProps = {
  /** Words in the middle. The filings keep clear of them. */
  children?: React.ReactNode;
  /** One to three. */
  magnets?: number;
  className?: string;
};

const LONG = 156, THICK = 48;
/** How far the poles sit from the middle of a magnet. */
const POLE = 58;
const POLES = 6;

const vertex = `
layout(location = 0) in vec4 aSeed;
uniform vec2 uSize; uniform vec3 uNow[${POLES}], uOld[${POLES}]; uniform int uCount;
uniform vec4 uCalm; uniform float uShadow, uScale;
out float vSide, vGlint, vNorth, vFade;
void main() {
  vec2 p = aSeed.xy, corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  // Every sliver answers a little sooner or later than the next one.
  float late = aSeed.z * aSeed.z;
  vec2 field = vec2(0.0), crowd = vec2(0.0);
  float turn = 0.0, stir = 0.0, north = 0.0;
  for (int i = 0; i < uCount; i++) {
    vec3 pole = mix(uNow[i], uOld[i], late);
    vec2 d = p - pole.xy;
    float r = length(d) + 1.0;
    field += pole.z * d / (r * r + 60.0);
    turn += pole.z * atan(d.y, d.x);
    crowd -= d / r * exp(-r / (62.0 * uScale)) * 30.0 * uScale;
    stir += distance(uNow[i].xy, uOld[i].xy) * exp(-r / 160.0);
    north += max(pole.z, 0.0) * exp(-r / (95.0 * uScale));
  }
  float pull = length(field) + 1e-5, near = clamp(pull * 110.0, 0.0, 1.0);
  vec2 along = field / pull, across = vec2(-along.y, along.x);
  // Slivers clump into lines, because each one is a small magnet too.
  p -= across * clamp(sin(turn * 26.0) / (26.0 * pull), -9.0, 9.0) * smoothstep(0.02, 0.4, near);
  p += crowd * (0.5 + aSeed.w);
  float loose = mix(2.4, 0.22, smoothstep(0.02, 0.35, near)) + min(stir * 0.012, 0.8);
  float a = (aSeed.w - 0.5) * loose, c = cos(a), s = sin(a);
  along = mat2(c, s, -s, c) * along;
  across = vec2(-along.y, along.x);
  vec2 q = abs(p - uCalm.xy) / uCalm.zw;
  float clear = smoothstep(0.86, 1.12, pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25));
  float size = mix(3.2, 7.5, near) * (0.7 + 0.6 * aSeed.z) * clear;
  // Close to a pole they stand up, so they throw a longer shadow.
  p += uShadow * vec2(1.6, 2.4) * (0.7 + near * 1.6);
  p += along * corner.x * size + across * corner.y * mix(1.1, 1.5, near) * step(0.01, clear);
  vSide = corner.y;
  vFade = clear * mix(0.5, 1.0, smoothstep(0.0, 0.25, near));
  vNorth = clamp(north * 1.5, 0.0, 1.0);
  vGlint = pow(abs(dot(across, normalize(vec2(-0.5, 0.85)))), 7.0) * (0.45 + 0.55 * aSeed.w) + corner.x * 0.06;
  gl_Position = vec4(p / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;
const fragment = `
uniform vec3 uSteel, uShine, uAccent; uniform float uShadow;
in float vSide, vGlint, vNorth, vFade; out vec4 color;
void main() {
  float a = smoothstep(1.0, 0.35, abs(vSide)) * vFade;
  vec3 tone = mix(mix(uSteel, uAccent, vNorth * 0.85), uShine, clamp(vGlint, 0.0, 1.0) * 0.75);
  color = uShadow > 0.5 ? vec4(0.0, 0.0, 0.0, a * 0.16) : vec4(tone * a, a);
}`;

type Magnet = {
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  /** Where the keyboard sent it. */
  goal: { x: number; y: number; a: number } | null;
};

function createFilings(amount: number) {
  let send = (index: number, x: number, y: number, a: number) => void [index, x, y, a];
  const setup: SceneSetup = (canvas, root, redraw) => {
    const made = createProgram(canvas, vertex, fragment);
    if (!made) return null;
    const { gl, program, set } = made;
    const where = (name: string) => gl.getUniformLocation(program, name);
    const slivers = gl.createVertexArray(), seeds = gl.createBuffer();
    gl.bindVertexArray(slivers);
    gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);

    const buttons = [...root.querySelectorAll<HTMLElement>("[data-magnet]")];
    const words = root.querySelector<HTMLElement>("[data-shader-text]");
    let magnets: Magnet[] = [];
    let count = 0, size = "", shown = "", scale = 1, width = 1, height = 1, clock = 0, calm = [0, 0, 1, 1];
    let touched = false, still = false;
    let held: { m: Magnet; x: number; y: number; gx: number; gy: number; moved: number } | null = null;
    const old = new Float32Array(POLES * 3), now = new Float32Array(POLES * 3);

    const homes = (tall: boolean) =>
      (tall ? [[0.34, 0.13, -0.35], [0.66, 0.87, 0.4], [0.24, 0.8, 1.2]] : [[0.16, 0.76, -0.6], [0.85, 0.22, -0.54], [0.8, 0.82, 0.3]]).slice(0, amount);
    const poles = (into: Float32Array) =>
      magnets.forEach((m, i) => {
        const c = Math.cos(m.a) * POLE * scale, s = Math.sin(m.a) * POLE * scale;
        into.set([m.x + c, m.y + s, 1, m.x - c, m.y - s, -1], i * 6);
      });
    const inside = (m: Magnet) => {
      const rx = (Math.abs(Math.cos(m.a)) * LONG + Math.abs(Math.sin(m.a)) * THICK) * scale * 0.5, ry = (Math.abs(Math.sin(m.a)) * LONG + Math.abs(Math.cos(m.a)) * THICK) * scale * 0.5;
      const x = clamp(m.x, rx, width - rx), y = clamp(m.y, ry, height - ry);
      if (x !== m.x) m.vx *= -0.3;
      if (y !== m.y) m.vy *= -0.3;
      m.x = x;
      m.y = y;
    };

    const events = new AbortController();
    const on = { signal: events.signal };
    const local = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    buttons.forEach((el, i) => {
      el.addEventListener("pointerdown", (e) => {
        const m = magnets[i];
        if (e.button !== 0 || !m) return;
        delete el.dataset.dragged;
        const p = local(e), c = Math.cos(-m.a), s = Math.sin(-m.a), dx = p.x - m.x, dy = p.y - m.y;
        held = { m, ...p, gx: dx * c - dy * s, gy: dx * s + dy * c, moved: 0 };
        m.goal = null;
        touched = true;
        el.setPointerCapture(e.pointerId);
      }, on);
      el.addEventListener("pointermove", (e) => {
        if (!held) return;
        const p = local(e);
        held.moved += Math.hypot(p.x - held.x, p.y - held.y);
        if (held.moved > 5) el.dataset.dragged = "";
        if (still) {
          held.m.x += p.x - held.x;
          held.m.y += p.y - held.y;
          inside(held.m);
        }
        Object.assign(held, p);
        redraw();
      }, on);
      for (const type of ["pointerup", "pointercancel"] as const) el.addEventListener(type, () => void (held = null), on);
    });
    send = (i, x, y, a) => {
      const m = magnets[i];
      if (!m) return;
      touched = true;
      const from = m.goal ?? m;
      m.goal = { x: clamp(from.x + x, 0, width), y: clamp(from.y + y, 0, height), a: from.a + a };
      if (still) {
        Object.assign(m, m.goal, { goal: null });
        inside(m);
      }
      redraw();
    };

    /** One small step. Says whether anything still moves. */
    const step = (dt: number) => {
      const heavy = (LONG * scale) ** 2 / 9;
      const force = magnets.map(() => [0, 0, 0]);
      const push = (i: number, ox: number, oy: number, fx: number, fy: number) => {
        force[i][0] += fx;
        force[i][1] += fy;
        force[i][2] += (ox * fy - oy * fx) / heavy;
      };
      magnets.forEach((m, i) => {
        for (let j = i + 1; j < magnets.length; j++) {
          const o = magnets[j];
          for (const p of [1, -1])
            for (const q of [1, -1]) {
              const ax = Math.cos(m.a) * POLE * scale * p, ay = Math.sin(m.a) * POLE * scale * p, bx = Math.cos(o.a) * POLE * scale * q, by = Math.sin(o.a) * POLE * scale * q;
              const dx = m.x + ax - o.x - bx, dy = m.y + ay - o.y - by, far = Math.hypot(dx, dy) || 1;
              const pull = (p * q * 4.2e6 * scale) / (far * far + 900);
              push(i, ax, ay, (dx / far) * pull, (dy / far) * pull);
              push(j, bx, by, (-dx / far) * pull, (-dy / far) * pull);
            }
        }
      });
      let moving = false;
      magnets.forEach((m, i) => {
        const grabbed = held?.m === m;
        if (held && grabbed) {
          const c = Math.cos(m.a), s = Math.sin(m.a), ox = held.gx * c - held.gy * s, oy = held.gx * s + held.gy * c;
          const vx = m.vx - m.va * oy, vy = m.vy + m.va * ox;
          push(i, ox, oy, (held.x - m.x - ox) * 520 - vx * 34, (held.y - m.y - oy) * 520 - vy * 34);
        }
        if (m.goal) {
          const ease = 1 - Math.exp(-dt * 14);
          m.x += (m.goal.x - m.x) * ease;
          m.y += (m.goal.y - m.y) * ease;
          m.a += (m.goal.a - m.a) * ease;
          moving = true;
          if (Math.hypot(m.goal.x - m.x, m.goal.y - m.y) + Math.abs(m.goal.a - m.a) * 40 < 0.5) m.goal = null;
        } else {
          const [fx, fy, turn] = force[i], speed = Math.hypot(m.vx, m.vy) + Math.abs(m.va) * 50;
          // The table holds a resting magnet until something pulls hard enough.
          if (!grabbed && speed < 7 && Math.hypot(fx, fy) + Math.abs(turn) * 30 < 230) m.vx = m.vy = m.va = 0;
          else {
            const slow = Math.exp(-dt * (grabbed ? 3 : 7));
            m.vx = clamp((m.vx + fx * dt) * slow, -2600, 2600);
            m.vy = clamp((m.vy + fy * dt) * slow, -2600, 2600);
            m.va = clamp((m.va + turn * dt) * Math.exp(-dt * 8), -14, 14);
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.a += m.va * dt;
            moving = true;
          }
        }
        inside(m);
      });
      // Three round bumpers along each bar keep them from overlapping.
      const wide = THICK * scale;
      magnets.forEach((m, i) => {
        for (const o of magnets.slice(i + 1))
          for (const p of [-1, 0, 1])
            for (const q of [-1, 0, 1]) {
              const reach = (LONG / 2 - THICK / 2) * scale;
              const ax = Math.cos(m.a) * reach * p, ay = Math.sin(m.a) * reach * p, bx = Math.cos(o.a) * reach * q, by = Math.sin(o.a) * reach * q;
              const dx = m.x + ax - o.x - bx, dy = m.y + ay - o.y - by, far = Math.hypot(dx, dy) || 1, over = wide - far;
              if (over <= 0) continue;
              const nx = dx / far, ny = dy / far, mine = held?.m === m ? 0.1 : held?.m === o ? 0.9 : 0.5;
              m.x += nx * over * mine;
              m.y += ny * over * mine;
              o.x -= nx * over * (1 - mine);
              o.y -= ny * over * (1 - mine);
              m.a += ((ax * ny - ay * nx) / heavy) * over * mine * 0.6;
              o.a -= ((bx * ny - by * nx) / heavy) * over * (1 - mine) * 0.6;
              const into = (m.vx - o.vx) * nx + (m.vy - o.vy) * ny;
              if (into >= 0) continue;
              m.vx -= nx * into * mine;
              m.vy -= ny * into * mine;
              o.vx += nx * into * (1 - mine);
              o.vy += ny * into * (1 - mine);
            }
      });
      return moving;
    };

    return {
      draw(f) {
        still = f.still;
        const fresh = size !== `${f.width}/${f.height}`;
        if (fresh) {
          size = `${f.width}/${f.height}`;
          const tall = f.width < 640 || f.width < f.height;
          scale = clamp(f.width / 900, 0.66, 1);
          const spots = homes(tall);
          if (magnets.length) for (const m of magnets) Object.assign(m, { x: (m.x / width) * f.width, y: (m.y / height) * f.height });
          if (!touched) magnets = spots.map(([x, y, a]) => ({ x: x * f.width, y: y * f.height, a, vx: 0, vy: 0, va: 0, goal: null }));
          width = f.width;
          height = f.height;
          const cell = Math.max(7.4, Math.sqrt((width * height) / 17000)), random = seeded(5), list: number[] = [];
          for (let y = 0; y < height + cell; y += cell) for (let x = 0; x < width + cell; x += cell) list.push(x + (random() - 0.5) * cell * 1.5, y + (random() - 0.5) * cell * 1.5, random(), random());
          count = list.length / 4;
          gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
          const box = words?.getBoundingClientRect(), mine = root.getBoundingClientRect();
          calm = box?.width ? [box.x - mine.x + box.width / 2, box.y - mine.y + box.height / 2, box.width / 2 + 26, box.height / 2 + 22] : [-9999, 0, 1, 1];
        }
        let moving = false;
        if (f.dt && !touched) {
          // Until someone takes over, each one turns slowly where it lies.
          clock += f.dt;
          moving = true;
          homes(width < 640 || width < height).forEach(([x, y, a], i) => {
            const m = magnets[i];
            m.a = a + Math.sin(clock * 0.42 + i * 2) * 0.95;
            m.x = x * width + Math.sin(clock * 0.6 + i * 2.6) * 26 * scale;
            m.y = y * height + Math.cos(clock * 0.5 + i * 2.6) * 20 * scale;
            inside(m);
          });
        } else if (f.dt) for (let k = 0; k < 4; k++) moving = step(f.dt / 4) || moving;
        poles(now);
        const ease = fresh || !f.dt ? 1 : 1 - Math.exp(-f.dt * 5.5);
        for (let i = 0; i < now.length; i++) {
          const by = (now[i] - old[i]) * ease;
          old[i] += by;
          if (Math.abs(by) > 0.02) moving = true;
        }
        magnets.forEach((m, i) => {
          buttons[i].style.transform = `translate(${(m.x - LONG / 2).toFixed(2)}px, ${(m.y - THICK / 2).toFixed(2)}px) rotate(${m.a.toFixed(4)}rad) scale(${scale})`;
          buttons[i].style.opacity = "1";
        });
        const { background, foreground, accent } = f.colors, look = `${background.css}${foreground.css}${accent.css}${f.dpr}`;
        // Nothing moved and nothing changed colour: keep the last picture.
        if (!moving && !fresh && !still && look === shown) return;
        shown = look;

        const dark = background.rgb[0] * 0.3 + background.rgb[1] * 0.59 + background.rgb[2] * 0.11 < 0.5;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.bindVertexArray(slivers);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        set("uSize", [width, height]);
        gl.uniform3fv(where("uNow"), now);
        gl.uniform3fv(where("uOld"), old);
        gl.uniform1i(where("uCount"), magnets.length * 2);
        set("uCalm", calm);
        set("uScale", scale);
        set("uSteel", mix(background, foreground, dark ? 0.52 : 0.66).rgb);
        set("uShine", dark ? foreground.rgb : mix(background, foreground, 0.22).rgb);
        set("uAccent", accent.rgb);
        for (const shadow of [1, 0]) {
          set("uShadow", shadow);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
        }
      },
      dispose: () => events.abort(),
    };
  };
  return { setup, send: (...to: Parameters<typeof send>) => send(...to) };
}

export function IronFilings({ children, magnets = 2, className }: IronFilingsProps) {
  const amount = clamp(Math.round(magnets), 1, POLES / 2);
  const filings = React.useMemo(() => createFilings(amount), [amount]);
  const hint = React.useId();
  return (
    <Scene
      setup={filings.setup}
      fallback={<div className="size-full bg-[radial-gradient(circle_at_center,transparent_40%,color-mix(in_oklab,var(--foreground)_14%,transparent))]" />}
      className={cn("@container grid min-h-[34rem] w-full grid-cols-1 place-items-center bg-background", className)}
    >
      <div data-shader-text className="relative mx-6 my-40 text-center text-foreground">{children}</div>
      <p id={hint} className="sr-only">Arrow keys move a magnet and Enter turns it.</p>
      {Array.from({ length: amount }, (_, i) => (
        <button
          key={i}
          type="button"
          data-magnet=""
          aria-describedby={hint}
          onClick={(e) => {
            if (!("dragged" in e.currentTarget.dataset)) filings.send(i, 0, 0, Math.PI / 4);
          }}
          onKeyDown={(e) => {
            delete e.currentTarget.dataset.dragged;
            const by = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] }[e.key];
            if (!by) return;
            e.preventDefault();
            filings.send(i, by[0], by[1], 0);
          }}
          style={{ width: LONG, height: THICK }}
          className="absolute top-0 left-0 z-10 cursor-grab touch-none rounded-[7px] opacity-0 select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent active:cursor-grabbing"
        >
          <span
            aria-hidden
            className="absolute inset-0 rounded-[7px] shadow-[0_10px_22px_-6px_rgb(0_0_0/0.5),0_2px_4px_rgb(0_0_0/0.35)]"
            style={{
              backgroundImage: [
                "linear-gradient(rgb(255 255 255 / 0.5), rgb(255 255 255 / 0.08) 14%, transparent 46%, rgb(0 0 0 / 0.1) 78%, rgb(0 0 0 / 0.32))",
                "linear-gradient(90deg, color-mix(in oklab, var(--foreground) 22%, var(--background)) 50%, var(--accent) 50%)",
              ].join(),
            }}
          />
          <span className="sr-only">Magnet {i + 1}</span>
          <span aria-hidden className="absolute inset-0 flex items-center justify-between px-5 text-xl font-bold">
            <span className="text-foreground">S</span>
            <span className="text-accent-foreground">N</span>
          </span>
        </button>
      ))}
    </Scene>
  );
}
