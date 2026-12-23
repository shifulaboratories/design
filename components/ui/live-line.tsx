"use client";
/**
 * LiveLine: a line that streams in as numbers arrive, with a glowing head, sparks on every new high and a scrubber that reads the past.
 *
 * Use when: one number changes every second or so and people want to watch it, like a price, orders or active users.
 *
 * Usage:
 * ```tsx
 * // Add each new number to the end of `data`; the line glides to it.
 * <LiveLine title="Orders per minute" data={[312, 318, 325, 321, 340]} every={1} />
 * <LiveLine title="Share price" data={prices} prefix="$" decimals={2} every={2} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, drawLabel, type SceneSetup } from "@/lib/scene";

export type LiveLineProps = {
  title: string;
  /** Readings, oldest first. Pass a longer or shifted list when a new one arrives. 40 to 120 read best. */
  data: number[];
  /** Seconds between readings. The line scrolls at this pace. */
  every?: number;
  /** Put before each number, like "$". */
  prefix?: string;
  /** Put after each number, like "%". */
  suffix?: string;
  decimals?: number;
  className?: string;
};

type Spark = { x: number; y: number; vx: number; vy: number; life: number };
type Ring = { x: number; y: number; age: number };

/** A round step that gives about `count` lines over a range. */
function niceStep(range: number, count: number) {
  const rough = Math.max(range, 1e-9) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 2.5, 5, 10].find((s) => s * power >= rough)! * power;
}

const ago = (seconds: number) => (seconds < 0.5 ? "Now" : seconds < 90 ? `${Math.round(seconds)}s ago` : `${Math.round(seconds / 60)} min ago`);

function createLine(onRead: (index: number) => void) {
  let data: number[] = [];
  let every = 1;
  let write: (n: number) => string = String;
  /** How far the newest reading has slid in, 0 to 1. */
  let slide = 1;
  let redraw = () => {};
  let reading = -1;

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const tag = root.querySelector<HTMLElement>("[data-head]")!;
    const big = root.querySelector<HTMLElement>("[data-big]")!;
    const ticks = [...root.querySelectorAll<HTMLElement>("[data-tick]")];
    const header = root.querySelector<HTMLElement>("[data-top]")!;
    let low = NaN, high = NaN;
    let sparks: Spark[] = [];
    let rings: Ring[] = [];
    let cheered = -1;
    let scrub = 0;
    let keyed = -1;

    const read = (index: number) => {
      if (index === reading) return;
      reading = index;
      onRead(index);
    };

    return {
      draw(f) {
        begin2d(ctx, f);
        const n = data.length;
        if (n < 2) return;
        slide = f.still ? 1 : Math.min(1, slide + f.dt / every);
        const { accent, background, muted, foreground } = f.colors;
        const right = f.width - Math.min(84, f.width * 0.2);
        const top = header.offsetHeight + 34;
        const bottom = f.height - 34;
        const step = right / (n - 2);
        const head = lerp(data[n - 2], data[n - 1], slide);

        // Points on screen: x position and value. The last one is still travelling.
        const px = data.map((_, i) => (i === n - 1 ? right : right - (n - 2 - i + slide) * step));
        const pv = data.map((v, i) => (i === n - 1 ? head : v));

        let min = Infinity, max = -Infinity;
        for (const v of pv) [min, max] = [Math.min(min, v), Math.max(max, v)];
        const room = (max - min || Math.abs(max) || 1) * 0.12;
        const first = Number.isNaN(low) || f.still;
        low = first ? min - room : damp(low, min - room, 3, f.dt);
        high = first ? max + room : damp(high, max + room, 3, f.dt);
        const Y = (v: number) => bottom - ((v - low) / (high - low)) * (bottom - top);

        // A smooth curve through the points that never overshoots them.
        const slope = pv.map((_, i) => {
          if (!i || i === n - 1) return 0;
          const a = (pv[i] - pv[i - 1]) / (px[i] - px[i - 1] || 1), b = (pv[i + 1] - pv[i]) / (px[i + 1] - px[i] || 1);
          return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
        });
        let seg = 0;
        /** The curve's height at x. Call with x going up. */
        const at = (x: number) => {
          if (x < px[seg]) seg = 0;
          while (seg < n - 2 && x > px[seg + 1]) seg++;
          const w = px[seg + 1] - px[seg] || 1, t = clamp((x - px[seg]) / w), s = 1 - t;
          return Y(pv[seg] * s * s * (1 + 2 * t) + slope[seg] * w * s * s * t + pv[seg + 1] * t * t * (3 - 2 * t) - slope[seg + 1] * w * t * t * s);
        };

        // Value lines.
        const gap = niceStep(high - low, 4);
        ctx.fillStyle = alpha(muted, 0.22);
        ticks.forEach((el, i) => {
          const v = (Math.ceil(low / gap) + i) * gap;
          const y = Y(v);
          const shown = v < high && y > top - 4;
          el.style.visibility = shown && Math.abs(y - Y(head)) > 22 ? "visible" : "hidden";
          if (!shown) return;
          for (let x = 0; x < right; x += 8) ctx.fillRect(x, Math.round(y), 2, 1);
          el.style.transform = `translate(${(right + 14).toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`;
          const text = write(v);
          if (el.textContent !== text) el.textContent = text;
        });

        // The body: a screen of dots, thick under the line and near the head, thinning out below.
        const cell = f.width < 480 ? 7 : 9;
        const shades = Array.from({ length: 8 }, () => new Path2D());
        for (let x = right % cell; x <= right; x += cell) {
          const y0 = at(x) + 5;
          const near = (x / right) ** 1.6;
          for (let y = Math.ceil(y0 / cell) * cell; y < bottom; y += cell) {
            const fade = (1 - (y - y0) / (bottom - top)) ** 2.4 * (0.25 + near * 0.75);
            const shade = Math.min(7, Math.floor(fade * 8));
            const r = 0.7 + fade * 1.5;
            shades[shade].rect(x - r, y - r, r * 2, r * 2);
          }
        }
        shades.forEach((path, i) => {
          ctx.fillStyle = alpha(accent, 0.05 + i * 0.095);
          ctx.fill(path);
        });

        // The line, brighter towards now.
        const line = new Path2D();
        for (let x = 0; x < right; x += 3) line.lineTo(x, at(x));
        const hx = right, hy = Y(head);
        line.lineTo(hx, hy);
        const paint = (from: number, to: number) => {
          const g = ctx.createLinearGradient(0, 0, right, 0);
          g.addColorStop(0, alpha(accent, from));
          g.addColorStop(0.75, alpha(accent, to));
          return g;
        };
        ctx.lineJoin = ctx.lineCap = "round";
        ctx.lineWidth = 9;
        ctx.strokeStyle = paint(0, 0.14);
        ctx.stroke(line);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = paint(0.35, 1);
        ctx.stroke(line);

        // The head.
        const beat = f.still ? 0.5 : 0.5 + Math.sin(f.time * 4) * 0.5;
        const R = 30 + beat * 8;
        const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, R);
        halo.addColorStop(0, alpha(accent, 0.5));
        halo.addColorStop(1, alpha(accent, 0));
        ctx.fillStyle = halo;
        ctx.fillRect(hx - R, hy - R, R * 2, R * 2);

        // A new high rings out and throws sparks.
        if (!f.still && slide === 1 && cheered !== n && data[n - 1] >= max) {
          cheered = n;
          if (f.time > 1) {
            rings.push({ x: hx, y: hy, age: 0 });
            for (let i = 0; i < 16; i++) {
              const a = -Math.PI / 2 + (i / 15 - 0.5) * 2.6;
              const speed = 90 + ((i * 53) % 7) * 22;
              sparks.push({ x: hx, y: hy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 1 });
            }
          }
        }
        if (slide < 1) cheered = -1;
        rings = rings.filter((r) => (r.age += f.dt) < 1.2);
        for (const r of rings) {
          const t = r.age / 1.2;
          ctx.beginPath();
          ctx.arc(r.x, r.y, 6 + 54 * (1 - (1 - t) ** 3), 0, Math.PI * 2);
          ctx.lineWidth = 2 * (1 - t);
          ctx.strokeStyle = alpha(accent, 1 - t);
          ctx.stroke();
        }
        sparks = sparks.filter((s) => (s.life -= f.dt * 1.3) > 0);
        for (const s of sparks) {
          s.vy += 260 * f.dt;
          s.x += s.vx * f.dt;
          s.y += s.vy * f.dt;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 0.04, s.y - s.vy * 0.04);
          ctx.lineWidth = 2 * s.life;
          ctx.strokeStyle = alpha(accent, s.life);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(hx, hy, 6, 0, Math.PI * 2);
        ctx.fillStyle = accent.css;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = background.css;
        ctx.stroke();
        tag.style.transform = `translate(${(right + 14).toFixed(1)}px, ${hy.toFixed(1)}px) translateY(-50%)`;

        // Reading the past: everything after the cursor dims.
        const live = f.pointer.inside && f.pointer.y > header.offsetHeight - 8 && f.pointer.x < right + 10;
        if (f.pointer.inside) keyed = -1;
        const wanted = keyed >= 0 ? clamp(keyed, 0, n - 1) : live ? px.reduce((best, x, i) => (Math.abs(x - f.pointer.x) < Math.abs(px[best] - f.pointer.x) ? i : best), 0) : -1;
        scrub = f.still ? (wanted < 0 ? 0 : 1) : damp(scrub, wanted < 0 ? 0 : 1, 12, f.dt);
        read(wanted);
        if (wanted >= 0) {
          const x = px[wanted], y = Y(pv[wanted]);
          ctx.fillStyle = alpha(background, 0.68 * scrub);
          ctx.fillRect(x, top - 20, right - x - 9, bottom - top + 20);
          ctx.fillStyle = alpha(foreground, 0.5 * scrub);
          ctx.fillRect(x - 0.5, top - 8, 1, bottom - top + 8);
          ctx.beginPath();
          ctx.arc(x, y, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = background.css;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = accent.css;
          ctx.stroke();
          drawLabel(ctx, f, ago((n - 1 - wanted) * every), x, bottom + 28, scrub);
        }
        const now = write(wanted >= 0 ? pv[wanted] : head);
        if (big.textContent !== now) big.textContent = now;
        const latest = write(head);
        if (tag.textContent !== latest) tag.textContent = latest;
      },
      key(key) {
        const n = data.length;
        if (key === "Escape") keyed = -1;
        else if (key === "ArrowLeft") keyed = Math.max(0, (keyed < 0 ? n - 1 : keyed) - 1);
        else if (key === "ArrowRight") keyed = keyed < 0 || keyed >= n - 2 ? -1 : keyed + 1;
        else if (key === "Home") keyed = 0;
        else if (key === "End") keyed = -1;
        else return false;
        return true;
      },
    };
  };

  return {
    setup,
    set(next: number[], pace: number, format: (n: number) => string) {
      if (data.length && next !== data && next.length > 1) slide = 0;
      data = next;
      every = pace;
      write = format;
      redraw();
    },
  };
}

export function LiveLine({ title, data, every = 1, prefix = "", suffix = "", decimals = 0, className }: LiveLineProps) {
  const [reading, setReading] = React.useState(-1);
  const [line] = React.useState(() => createLine(setReading));
  const write = React.useCallback(
    (n: number) => `${prefix}${n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`,
    [prefix, suffix, decimals],
  );
  React.useEffect(() => line.set(data, every, write), [line, data, every, write]);

  const last = data[data.length - 1] ?? 0;
  const shown = reading >= 0 ? (data[reading] ?? last) : last;
  const first = data[0] ?? 0;
  const change = first ? ((shown - first) / Math.abs(first)) * 100 : 0;

  return (
    <figure className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <Scene
        label={`${title}. Use the left and right arrow keys to read earlier values.`}
        setup={line.setup}
        drag
        className="aspect-[4/5] w-full cursor-crosshair active:cursor-crosshair @lg:aspect-[16/10]"
      >
        <figcaption data-top className="pointer-events-none absolute inset-x-0 top-0 pt-1">
          <span className="block text-sm font-medium text-muted">{title}</span>
          <span className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span data-big className="display text-4xl leading-tight tabular-nums @lg:text-5xl">{write(shown)}</span>
            <span className={cn("text-sm font-medium whitespace-nowrap tabular-nums", change >= 0 ? "text-success" : "text-danger")}>
              <span aria-hidden>{change >= 0 ? "▲" : "▼"}</span>
              <span className="sr-only">{change >= 0 ? "Up" : "Down"}</span> {Math.abs(change).toFixed(1)}%
            </span>
          </span>
        </figcaption>
        <div aria-hidden className="pointer-events-none text-xs tabular-nums">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} data-tick className="invisible absolute top-0 left-0 whitespace-nowrap text-muted" />
          ))}
          <span data-head className="absolute top-0 left-0 rounded-[calc(var(--radius)*0.4)] bg-accent px-1.5 py-0.5 font-semibold whitespace-nowrap text-accent-foreground">
            {write(last)}
          </span>
        </div>
      </Scene>
    </figure>
  );
}
