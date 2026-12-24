"use client";
/**
 * JellyPile: words set in blocks of jelly that drop in, wobble, squash each other and stretch when you pull them.
 *
 * Use when: a set of skills, services, flavours or values should be fun to poke instead of a row of chips.
 *
 * Usage:
 * ```tsx
 * <JellyPile label="What we do" items={["Branding", "Web", "Motion", { label: "3D", tone: "accent" }, "Strategy"]} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, seeded, type SceneColor, type SceneFrame, type SceneSetup } from "@/lib/scene";

export type JellyTone = "accent" | "primary" | "soft" | "clear";
export type JellyItem = string | { label: string; tone?: JellyTone };

export type JellyPileProps = {
  /** Name of the set for screen readers. */
  label: string;
  /** Four to twelve short words. */
  items: JellyItem[];
  /** 0 is firm like a gummy bear, 1 is a panna cotta that barely holds together. */
  wobble?: number;
  className?: string;
};

const POINTS = 28;
const STEP = 1 / 240;

type Blob = {
  label: string;
  tone: JellyTone;
  w: number;
  h: number;
  /** x, y of each point on the outline, now and one step ago. */
  x: Float32Array;
  y: Float32Array;
  px: Float32Array;
  py: Float32Array;
  /** The outline at rest, around the middle. */
  rx: Float32Array;
  ry: Float32Array;
  area: number;
  /** Middle, turn and stretch, worked out from the outline. */
  cx: number;
  cy: number;
  turn: number;
  box: [number, number, number, number];
};

function shapeBlob(label: string, tone: JellyTone, w: number, h: number, cx: number, cy: number, turn: number): Blob {
  const n = POINTS;
  const b: Blob = {
    label, tone, w, h, cx, cy, turn, area: 0, box: [0, 0, 0, 0],
    x: new Float32Array(n), y: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n), rx: new Float32Array(n), ry: new Float32Array(n),
  };
  // A rounded block, with its points spaced evenly along the outline.
  const r = Math.min(w, h) * 0.42, a = w / 2 - r, c = h / 2 - r, arc = (Math.PI / 2) * r;
  const parts = [2 * a, arc, 2 * c, arc, 2 * a, arc, 2 * c, arc];
  const whole = parts.reduce((s, v) => s + v, 0);
  for (let i = 0; i < n; i++) {
    let s = (i / n) * whole, k = 0;
    while (s > parts[k]) s -= parts[k++];
    const q = k >> 1;
    let x: number, y: number;
    if (k % 2 === 0) {
      [x, y] = [[-a + s, -h / 2], [w / 2, -c + s], [a - s, h / 2], [-w / 2, c - s]][q] as [number, number];
    } else {
      const t = s / r + (q - 1) * (Math.PI / 2);
      x = [a, a, -a, -a][q] + Math.cos(t) * r;
      y = [-c, c, c, -c][q] + Math.sin(t) * r;
    }
    b.rx[i] = x;
    b.ry[i] = y;
    b.x[i] = b.px[i] = cx + x * Math.cos(turn) - y * Math.sin(turn);
    b.y[i] = b.py[i] = cy + x * Math.sin(turn) + y * Math.cos(turn);
  }
  b.area = areaOf(b.rx, b.ry);
  return b;
}

function areaOf(x: Float32Array, y: Float32Array) {
  let sum = 0;
  for (let i = 0, j = POINTS - 1; i < POINTS; j = i++) sum += x[j] * y[i] - x[i] * y[j];
  return sum / 2;
}

/** Finds the middle and turn that best match the resting outline to where the points are now. */
function measure(b: Blob) {
  let cx = 0, cy = 0;
  for (let i = 0; i < POINTS; i++) {
    cx += b.x[i];
    cy += b.y[i];
  }
  cx /= POINTS;
  cy /= POINTS;
  let c = 0, s = 0, left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (let i = 0; i < POINTS; i++) {
    const x = b.x[i] - cx, y = b.y[i] - cy;
    c += b.rx[i] * x + b.ry[i] * y;
    s += b.rx[i] * y - b.ry[i] * x;
    left = Math.min(left, b.x[i]);
    right = Math.max(right, b.x[i]);
    top = Math.min(top, b.y[i]);
    bottom = Math.max(bottom, b.y[i]);
  }
  b.cx = cx;
  b.cy = cy;
  b.turn = Math.atan2(s, c);
  b.box = [left, top, right, bottom];
}

/** Pushes the points of `a` that are inside `b` back out through the nearest side. */
function unstick(a: Blob, b: Blob) {
  const [left, top, right, bottom] = b.box;
  for (let i = 0; i < POINTS; i++) {
    const x = a.x[i], y = a.y[i];
    if (x < left || x > right || y < top || y > bottom) continue;
    let within = false, least = Infinity, edge = 0, share = 0;
    for (let j = 0, k = POINTS - 1; j < POINTS; k = j++) {
      const ax = b.x[k], ay = b.y[k], ex = b.x[j] - ax, ey = b.y[j] - ay;
      if (ay > y !== b.y[j] > y && x < (ex * (y - ay)) / ey + ax) within = !within;
      const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1));
      const dx = ax + ex * t - x, dy = ay + ey * t - y, far = dx * dx + dy * dy;
      if (far < least) [least, edge, share] = [far, j, t];
    }
    if (!within) continue;
    const k = (edge + POINTS - 1) % POINTS;
    const dx = b.x[k] + (b.x[edge] - b.x[k]) * share - x, dy = b.y[k] + (b.y[edge] - b.y[k]) * share - y;
    a.x[i] += dx * 0.5;
    a.y[i] += dy * 0.5;
    b.x[k] -= dx * 0.5 * (1 - share);
    b.y[k] -= dy * 0.5 * (1 - share);
    b.x[edge] -= dx * 0.5 * share;
    b.y[edge] -= dy * 0.5 * share;
    // Rub: give both sides some of each other's sideways speed.
    const vx = a.x[i] - a.px[i] - (b.x[edge] - b.px[edge]), vy = a.y[i] - a.py[i] - (b.y[edge] - b.py[edge]);
    a.px[i] += vx * 0.08;
    a.py[i] += vy * 0.08;
    b.px[edge] -= vx * 0.08;
    b.py[edge] -= vy * 0.08;
  }
}

function createPile(json: string, wobble: number) {
  const items = (JSON.parse(json) as JellyItem[]).map((it, i) => ({ tone: (["accent", "soft", "primary", "clear"] as const)[(i * 7) % 4], ...(typeof it === "string" ? { label: it } : it) }));
  let shaken = false;
  let redraw = () => {};

  const out = new Float32Array(POINTS * 2);

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    let blobs: Blob[] = [];
    let width = 0, height = 0, size = 0, spare = 0, calm = 0, clock = 0;
    let held: { blob: Blob; weights: Float32Array; x: number; y: number; dx: Float32Array; dy: Float32Array } | null = null;
    let painted: SceneFrame["colors"] | null = null;
    let drawn = "";

    const build = (f: SceneFrame) => {
      const random = seeded(items.length * 31 + 5);
      // Letters as large as they can be with the pile filling about half the box.
      let total = 0;
      ctx.font = `600 100px ${f.font}`;
      const wide = items.map((it) => ctx.measureText(it.label).width / 100);
      for (const w of wide) total += (w + 1.25) * 2.15;
      size = clamp(Math.sqrt((f.width * f.height * 0.5) / total), 13, 46);
      const longest = Math.max(...wide) + 1.25;
      size = Math.min(size, (f.width * 0.8) / longest);
      blobs = items.map((it, i) => {
        const w = (wide[i] + 1.25) * size, h = 2.15 * size;
        const x = clamp(f.width * (0.2 + 0.6 * ((i * 0.618) % 1)), w / 2 + 8, f.width - w / 2 - 8);
        return shapeBlob(it.label, it.tone, w, h, x, -h * (0.8 + i * 1.25), (random() - 0.5) * 0.7);
      });
      [width, height] = [f.width, f.height];
      calm = 0;
    };

    const step = () => {
      clock += STEP;
      const pull = 2300 * STEP * STEP;
      const slow = 0.9986;
      const firm = 0.05 * (1 - clamp(wobble) * 0.82);
      let most = 0;
      for (const b of blobs) {
        for (let i = 0; i < POINTS; i++) {
          const vx = (b.x[i] - b.px[i]) * slow, vy = (b.y[i] - b.py[i]) * slow;
          b.px[i] = b.x[i];
          b.py[i] = b.y[i];
          b.x[i] += clamp(vx, -9, 9);
          b.y[i] += clamp(vy, -9, 9) + pull;
          most = Math.max(most, Math.abs(vx), Math.abs(vy));
        }
        if (held?.blob === b)
          for (let i = 0; i < POINTS; i++) {
            const k = held.weights[i] * 0.12;
            b.x[i] += (held.x + held.dx[i] - b.x[i]) * k;
            b.y[i] += (held.y + held.dy[i] - b.y[i]) * k;
          }
      }
      for (let round = 0; round < 3; round++) {
        for (const b of blobs) {
          // Skin: neighbours keep their distance.
          for (let i = 0, j = POINTS - 1; i < POINTS; j = i++) {
            const rest = Math.hypot(b.rx[i] - b.rx[j], b.ry[i] - b.ry[j]);
            const dx = b.x[i] - b.x[j], dy = b.y[i] - b.y[j], long = Math.hypot(dx, dy) || 1e-3;
            const k = ((long - rest) / long) * (long > rest ? 0.18 : 0.35);
            b.x[i] -= dx * k;
            b.y[i] -= dy * k;
            b.x[j] += dx * k;
            b.y[j] += dy * k;
          }
          // Filling: squash it one way and it bulges the other.
          const lost = clamp((b.area - areaOf(b.x, b.y)) / b.area, -0.6, 0.6);
          const swell = (lost * b.area) / (2 * (b.w + b.h)) * 0.6;
          for (let i = 0; i < POINTS; i++) {
            const p = (i + POINTS - 1) % POINTS, q = (i + 1) % POINTS;
            const nx = b.y[q] - b.y[p], ny = b.x[p] - b.x[q], long = Math.hypot(nx, ny) || 1;
            b.x[i] += (nx / long) * swell;
            b.y[i] += (ny / long) * swell;
          }
          // Memory: every point drifts back to its place in the block.
          measure(b);
          // The faintest pull upright, so most words end up readable.
          const upright = b.turn * 0.9975;
          const c = Math.cos(upright), s = Math.sin(upright);
          for (let i = 0; i < POINTS; i++) {
            b.x[i] += (b.cx + b.rx[i] * c - b.ry[i] * s - b.x[i]) * firm;
            b.y[i] += (b.cy + b.rx[i] * s + b.ry[i] * c - b.y[i]) * firm;
          }
        }
        for (let i = 0; i < blobs.length; i++)
          for (let j = i + 1; j < blobs.length; j++) {
            const a = blobs[i], b = blobs[j];
            if (a.box[0] > b.box[2] || b.box[0] > a.box[2] || a.box[1] > b.box[3] || b.box[1] > a.box[3]) continue;
            unstick(a, b);
            unstick(b, a);
          }
        const floor = height - 22;
        for (const b of blobs)
          for (let i = 0; i < POINTS; i++) {
            if (b.y[i] > floor) {
              b.y[i] = floor;
              b.px[i] += (b.x[i] - b.px[i]) * 0.3;
            }
            if (b.x[i] < 12) b.x[i] = 12;
            if (b.x[i] > width - 12) b.x[i] = width - 12;
          }
      }
      calm = held || most > 0.035 ? 0 : calm + STEP;
    };

    const events = new AbortController();
    const on = { signal: events.signal };
    const local = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const find = ({ x, y }: { x: number; y: number }) =>
      blobs.findLast((b) => {
        const c = Math.cos(b.turn), s = Math.sin(b.turn), dx = x - b.cx, dy = y - b.cy;
        return Math.abs(dx * c + dy * s) < b.w / 2 && Math.abs(dy * c - dx * s) < b.h / 2;
      });
    root.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || (e.target instanceof Element && e.target.closest("button, a"))) return;
      const at = local(e), blob = find(at);
      if (!blob) return;
      // The nearest skin follows closely and the far side hardly at all, so it stretches.
      const weights = new Float32Array(POINTS), dx = new Float32Array(POINTS), dy = new Float32Array(POINTS);
      for (let i = 0; i < POINTS; i++) {
        dx[i] = blob.x[i] - at.x;
        dy[i] = blob.y[i] - at.y;
        weights[i] = Math.exp(-(dx[i] ** 2 + dy[i] ** 2) / (blob.h * 0.62) ** 2);
        // A poke dents it, even without a drag.
        const far = Math.hypot(dx[i], dy[i]) || 1;
        blob.px[i] += (dx[i] / far) * 1.6;
        blob.py[i] += (dy[i] / far) * 1.6;
      }
      held = { blob, weights, dx, dy, ...at };
      calm = 0;
      blobs = [...blobs.filter((b) => b !== blob), blob];
      root.setPointerCapture(e.pointerId);
    }, on);
    root.addEventListener("pointermove", (e) => {
      const at = local(e);
      if (held) Object.assign(held, at);
      root.style.cursor = held ? "grabbing" : find(at) ? "grab" : "";
    }, on);
    for (const type of ["pointerup", "pointercancel"] as const) root.addEventListener(type, () => void (held = null), on);
    root.addEventListener("touchmove", (e) => held && e.cancelable && e.preventDefault(), { ...on, passive: false });

    const trace = (b: Blob, inset = 0) => {
      const px = (i: number) => b.x[(i + POINTS) % POINTS] + (b.cx - b.x[(i + POINTS) % POINTS]) * (inset / (b.w / 2));
      const py = (i: number) => b.y[(i + POINTS) % POINTS] + (b.cy - b.y[(i + POINTS) % POINTS]) * (inset / (b.h / 2));
      ctx.beginPath();
      ctx.moveTo((px(-1) + px(0)) / 2, (py(-1) + py(0)) / 2);
      for (let i = 0; i < POINTS; i++) ctx.quadraticCurveTo(px(i), py(i), (px(i) + px(i + 1)) / 2, (py(i) + py(i + 1)) / 2);
      ctx.closePath();
    };

    const paint = (f: SceneFrame, b: Blob) => {
      const { accent, primary, surface, foreground } = f.colors;
      const white: SceneColor = { css: "#fff", rgb: [1, 1, 1] }, black: SceneColor = { css: "#000", rgb: [0, 0, 0] };
      const base = { accent, primary: mix(primary, accent, 0.12), soft: mix(accent, surface, 0.62), clear: mix(surface, foreground, 0.1) }[b.tone];
      const bright = base.rgb[0] * 0.299 + base.rgb[1] * 0.587 + base.rgb[2] * 0.114;
      const [left, top, right, bottom] = b.box;
      const tall = bottom - top;

      trace(b);
      // Light passes through jelly, so its shadow is tinted and lands as a bright patch.
      ctx.save();
      ctx.shadowColor = alpha(mix(base, black, 0.45), 0.34);
      ctx.shadowBlur = size * 0.7 * f.dpr;
      ctx.shadowOffsetY = size * 0.28 * f.dpr;
      const body = ctx.createLinearGradient(0, top, 0, bottom);
      body.addColorStop(0, mix(base, white, 0.2).css);
      body.addColorStop(0.45, base.css);
      body.addColorStop(1, mix(base, black, 0.14).css);
      ctx.fillStyle = body;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.clip();
      // Glow where the light gathers at the bottom, darker skin round the edge.
      const pool = ctx.createRadialGradient(b.cx, bottom - tall * 0.08, 0, b.cx, bottom - tall * 0.08, Math.max(right - left, tall) * 0.6);
      pool.addColorStop(0, alpha(mix(base, white, 0.6), 0.75));
      pool.addColorStop(1, alpha(mix(base, white, 0.6), 0));
      ctx.fillStyle = pool;
      ctx.fillRect(left, top, right - left, tall);
      trace(b);
      ctx.lineWidth = size * 0.34;
      ctx.strokeStyle = alpha(mix(base, black, 0.5), 0.13);
      ctx.stroke();
      ctx.lineWidth = size * 0.12;
      ctx.strokeStyle = alpha(white, 0.32);
      ctx.stroke();
      ctx.restore();

      // The label bends with the block: squash, stretch and turn.
      const c = Math.cos(b.turn), s = Math.sin(b.turn);
      let sx = 0, sy = 0, nx = 0, ny = 0;
      for (let i = 0; i < POINTS; i++) {
        const x = (b.x[i] - b.cx) * c + (b.y[i] - b.cy) * s, y = (b.y[i] - b.cy) * c - (b.x[i] - b.cx) * s;
        sx += x * b.rx[i];
        nx += b.rx[i] ** 2;
        sy += y * b.ry[i];
        ny += b.ry[i] ** 2;
      }
      ctx.save();
      ctx.translate(b.cx, b.cy);
      ctx.rotate(b.turn);
      ctx.scale(clamp(sx / nx, 0.6, 1.5), clamp(sy / ny, 0.5, 1.6));
      ctx.font = `600 ${size}px ${f.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const light = bright < 0.52;
      ctx.fillStyle = alpha(light ? white : mix(base, black, 0.9), 0.96);
      ctx.fillText(b.label, 0, size * 0.04);
      ctx.restore();

      // Wet highlight along whichever edge faces the light: one sliver, thickest in the middle.
      const lit: number[] = [];
      for (let i = 0; i < POINTS; i++) {
        const p = (i + POINTS - 1) % POINTS, q = (i + 1) % POINTS;
        const ex = b.y[q] - b.y[p], ey = b.x[p] - b.x[q], long = Math.hypot(ex, ey) || 1;
        out[i * 2] = ex / long;
        out[i * 2 + 1] = ey / long;
        lit[i] = clamp((-(ex * 0.45 + ey * 0.89) / long - 0.62) / 0.3);
      }
      const top0 = lit.reduce((m, v, i) => (v + lit[(i + 1) % POINTS] > lit[m] + lit[(m + 1) % POINTS] ? i : m), 0);
      let from = top0, to = top0;
      while (lit[(from - 1 + POINTS) % POINTS] > 0 && top0 - from < POINTS / 2) from--;
      while (lit[(to + 1) % POINTS] > 0 && to - top0 < POINTS / 2) to++;
      const rim = (i: number, thick: number): [number, number] => {
        const k = (i + POINTS) % POINTS, inset = size * (0.24 + thick * 0.17);
        return [b.x[k] - out[k * 2] * inset, b.y[k] - out[k * 2 + 1] * inset];
      };
      if (to - from > 1) {
        const ring: [number, number][] = [];
        for (let i = from; i <= to; i++) ring.push(rim(i, 0));
        for (let i = to; i >= from; i--) ring.push(rim(i, lit[(i + POINTS) % POINTS] * (i === from || i === to ? 0.4 : 1)));
        ctx.beginPath();
        ring.forEach(([x, y], i) => {
          const [x2, y2] = ring[(i + 1) % ring.length];
          if (i) ctx.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2);
          else ctx.moveTo((x + x2) / 2, (y + y2) / 2);
        });
        ctx.closePath();
        ctx.fillStyle = alpha(white, b.tone === "primary" || f.colors.background.rgb[0] < 0.4 ? 0.5 : 0.82);
        ctx.fill();
      }
    };

    return {
      draw(f) {
        if (!blobs.length || Math.abs(f.width - width) > 1 || Math.abs(f.height - height) > 1) {
          build(f);
          // A resize, or motion off: straight to the settled pile.
          if (f.still || drawn) for (let i = 0; i < 2600 && calm < 0.2; i++) step();
        }
        if (painted && painted.background !== f.colors.background) drawn = "";
        if (shaken) {
          shaken = false;
          calm = 0;
          const random = seeded(Math.round(clock * 1000) + 3);
          for (const b of blobs) {
            const vx = (random() - 0.5) * 6, vy = 3 + random() * 3.4, turn = (random() - 0.5) * 0.05;
            for (let i = 0; i < POINTS; i++) {
              b.px[i] = b.x[i] - vx + (b.y[i] - b.cy) * turn;
              b.py[i] = b.y[i] + vy - (b.x[i] - b.cx) * turn;
            }
          }
          if (f.still) for (let i = 0; i < 1400 && calm < 0.2; i++) step();
        }
        if (!f.still && calm < 0.6) {
          spare = Math.min(spare + f.dt, 0.034);
          for (; spare >= STEP; spare -= STEP) step();
        }
        const key = `${canvas.width},${canvas.height}`;
        if (calm >= 0.6 && key === drawn && painted === f.colors && !f.still) return;
        [drawn, painted] = [key, f.colors];
        begin2d(ctx, f);
        for (const b of [...blobs].sort((p, q) => +(p === held?.blob) - +(q === held?.blob))) paint(f, b);
      },
      dispose: () => events.abort(),
    };
  };
  return {
    setup,
    shake() {
      shaken = true;
      redraw();
    },
  };
}

export function JellyPile({ label, items, wobble = 0.5, className }: JellyPileProps) {
  // Keyed by content, so passing the same words again doesn't drop them again.
  const json = JSON.stringify(items);
  const pile = React.useMemo(() => createPile(json, wobble), [json, wobble]);
  return (
    <div className={cn("@container w-full text-foreground", className)}>
      <Scene label={label} setup={pile.setup} className="aspect-square w-full select-none @lg:aspect-[16/10]">
        <ul className="sr-only">
          {items.map((it) => {
            const text = typeof it === "string" ? it : it.label;
            return <li key={text}>{text}</li>;
          })}
        </ul>
        <button
          type="button"
          onClick={pile.shake}
          className="absolute top-3 right-3 z-10 h-9 cursor-pointer rounded-control border border-border bg-surface px-3.5 text-sm font-medium text-foreground shadow-ui transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
        >
          Shake
        </button>
      </Scene>
    </div>
  );
}
