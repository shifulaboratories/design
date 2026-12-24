"use client";
/**
 * RidgeStream: a landscape of readings that rolls away from you in 3D, and tips over into a flat heatmap at the press of a button.
 *
 * Use when: a whole spread of values changes over time, like response times, sound or traffic by hour.
 *
 * Usage:
 * ```tsx
 * // Newest row first. Put each new row at the front and the rest roll back.
 * <RidgeStream
 *   title="Response times"
 *   columns={["10 ms", "20 ms", "50 ms", "100 ms", "200 ms"]}
 *   rows={[[4, 18, 42, 12, 3], [5, 20, 39, 11, 2], [3, 16, 44, 15, 6]]}
 *   every={1}
 *   unit="requests"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, type SceneSetup } from "@/lib/scene";
import { view, type Vec3 } from "@/lib/solids";

export type RidgeStreamProps = {
  title: string;
  /** Name of each value in a row, left to right. 24 to 64 make smooth ridges. */
  columns: string[];
  /** One list of numbers per moment, newest first. 20 to 48 rows read best. */
  rows: number[][];
  /** Seconds between rows. The landscape rolls at this pace. */
  every?: number;
  /** What is counted, like "requests". */
  unit?: string;
  className?: string;
};

type Reading = { row: number; column: number } | null;

const WIDE = 1.7;
const NEAR = 1.25;
const DEEP = 3;
const TALL = 1.05;

function createRidges(onRead: (reading: Reading) => void) {
  let rows: number[][] = [];
  let every = 1;
  let slide = 1;
  let flat = false;
  let redraw = () => {};

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const names = [...root.querySelectorAll<HTMLElement>("[data-column]")];
    const times = [...root.querySelectorAll<HTMLElement>("[data-time]")];
    let tip = flat ? 1 : 0;
    let max = 0;
    let picked = -1;
    let keyed = -1;
    let told = "";

    return {
      draw(f) {
        begin2d(ctx, f);
        const count = rows.length;
        const wide = rows[0]?.length ?? 0;
        if (count < 2 || wide < 2) return;
        const ease = (from: number, to: number, speed: number) => (f.still ? to : damp(from, to, speed, f.dt));
        slide = f.still ? 1 : Math.min(1, slide + f.dt / every);
        tip = ease(tip, flat ? 1 : 0, 4.5);
        const t = tip * tip * (3 - 2 * tip);
        max = max ? ease(max, Math.max(...rows.flat(), 1e-9), 3) : Math.max(...rows.flat(), 1e-9);

        const { accent, background, foreground, border } = f.colors;
        const yaw = lerp(Math.sin(f.yaw) * 0.8, 0, t);
        const pitch = lerp(clamp(f.pitch, 0.3, 0.95), Math.PI / 2, t);
        const tall = lerp(TALL, 0.0001, t);
        // The heatmap widens to use the frame.
        const half = lerp(WIDE, Math.max(WIDE, ((DEEP / 2) * f.width * 0.8) / f.height), t);
        const back = NEAR - DEEP;
        const fit: Vec3[] = [];
        for (const x of [-1, 1]) for (const z of [NEAR + lerp(0.32, 0.2, t), back]) fit.push([x * (half + lerp(0.08, 0.34, t)), 0, z], [x * half, tall * 0.7, z]);
        const camera = view(f, { target: [0, tall * 0.2, NEAR - DEEP / 2], fit, lens: 30, yaw, pitch });

        // Every row as points on screen. Row 0 is growing out of the front edge.
        const gap = DEEP / (count - 1);
        const spots = rows.map((row, i) => {
          const z = i === 0 ? NEAR : NEAR - (i - 1 + slide) * gap;
          const grow = i === 0 ? slide : 1;
          return row.map((v, j) => camera.project([lerp(-half, half, j / (wide - 1)), (v / max) * tall * grow, z]));
        });

        // Which row is under the cursor: the frontmost whose ridge sits above it.
        if (f.pointer.inside) keyed = -1;
        let hit = keyed >= 0 ? Math.min(keyed, count - 1) : -1;
        let column = -1;
        if (hit < 0 && f.pointer.inside) {
          const { x, y } = f.pointer;
          for (let i = 0; i < count && hit < 0; i++) {
            const line = spots[i];
            const j = clamp(Math.round(((x - line[0][0]) / (line[wide - 1][0] - line[0][0])) * (wide - 1)), 0, wide - 1);
            if (x > line[0][0] - 8 && x < line[wide - 1][0] + 8 && y > line[j][1] - 3 && y < spots[0][j][1] + 60) [hit, column] = [i, j];
          }
        }
        if (hit >= 0 && (column < 0 || t < 0.5)) column = rows[hit].indexOf(Math.max(...rows[hit]));
        picked = hit;
        const said = `${hit},${column}`;
        if (said !== told) {
          told = said;
          onRead(hit < 0 ? null : { row: hit, column });
        }

        const low = mix(background, accent, 0.05);
        const tone = (v: number) => {
          const s = clamp(v / max);
          return s < 0.7 ? mix(low, accent, (s / 0.7) ** lerp(1.1, 0.75, t)) : mix(accent, foreground, (s - 0.7) * 0.9);
        };
        ctx.lineJoin = "round";
        for (let i = count - 1; i >= 0; i--) {
          const line = spots[i];
          const next = spots[i + 1];
          const far = (i / count) ** 1.5 * (1 - t);
          const [x0] = line[0], [x1] = line[wide - 1];
          const shade = (fade: number, lift: number) => {
            const g = ctx.createLinearGradient(x0, 0, x1, 0);
            const every = Math.max(1, Math.floor(wide / 28));
            for (let j = 0; j < wide; j += every) g.addColorStop(j / (wide - 1), alpha(mix(mix(tone(rows[i][j]), foreground, lift), background, fade), 1));
            return g;
          };
          if (next) {
            ctx.beginPath();
            line.forEach(([x, y]) => ctx.lineTo(x, y));
            for (let j = wide - 1; j >= 0; j--) ctx.lineTo(next[j][0], next[j][1]);
            ctx.closePath();
            ctx.fillStyle = shade(lerp(0.28, 0, t) + far * 0.6, 0);
            ctx.fill();
            // Covers the hairline between two strips.
            ctx.lineWidth = 1;
            ctx.strokeStyle = ctx.fillStyle;
            ctx.stroke();
          }
          if (i === 0) {
            // The cut face at the front.
            const floor = camera.project([-half, 0, NEAR]), end = camera.project([half, 0, NEAR]);
            ctx.beginPath();
            ctx.moveTo(floor[0], floor[1]);
            line.forEach(([x, y]) => ctx.lineTo(x, y));
            ctx.lineTo(end[0], end[1]);
            ctx.closePath();
            ctx.fillStyle = shade(0.45, 0);
            ctx.fill();
          }
          const chosen = i === picked;
          const strength = chosen ? 1 : (1 - far) * (1 - t);
          if (strength < 0.02) continue;
          ctx.beginPath();
          line.forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.globalAlpha = strength;
          ctx.lineWidth = chosen ? 3 : i === 0 ? 2.5 : 1.3;
          ctx.strokeStyle = chosen ? foreground.css : shade(far * 0.5, 0.28);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        if (hit >= 0) {
          const [x, y] = spots[hit][column];
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fillStyle = accent.css;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = background.css;
          ctx.stroke();
        }
        ctx.strokeStyle = border.css;

        const put = (el: HTMLElement, p: Vec3, align: number, drop: number) => {
          const [x, y] = camera.project(p);
          el.style.transform = `translate(${x.toFixed(1)}px, ${(y + drop).toFixed(1)}px) translate(${align}%, -50%)`;
        };
        const room = camera.project([half, 0, NEAR])[0] - camera.project([-half, 0, NEAR])[0];
        const skip = Math.ceil(64 / (room / Math.max(1, names.length - 1)));
        names.forEach((el, i) => {
          const share = Number(el.dataset.column);
          put(el, [lerp(-half, half, share), 0, NEAR], share === 0 ? 0 : share === 1 ? -100 : -50, 16);
          el.style.visibility = i % skip === 0 ? "visible" : "hidden";
        });
        times.forEach((el, i) => {
          put(el, [half, 0, NEAR - (i / (times.length - 1)) * DEEP * 0.96], 0, 0);
          el.style.opacity = String(clamp(t * 4 - 3));
        });
      },
      key(key) {
        const by = { ArrowUp: 1, ArrowDown: -1 }[key];
        if (key === "Escape") keyed = -1;
        else if (by) keyed = clamp(keyed < 0 ? 0 : keyed + by, 0, rows.length - 1);
        else return false;
        return true;
      },
    };
  };

  return {
    setup,
    set(next: number[][], pace: number) {
      if (rows.length && next !== rows) slide = 0;
      rows = next;
      every = pace;
      redraw();
    },
    lay(down: boolean) {
      flat = down;
      redraw();
    },
  };
}

export function RidgeStream({ title, columns, rows, every = 1, unit = "", className }: RidgeStreamProps) {
  const [reading, setReading] = React.useState<Reading>(null);
  const [flat, setFlat] = React.useState(false);
  const [ridges] = React.useState(() => createRidges(setReading));
  React.useEffect(() => ridges.set(rows, every), [ridges, rows, every]);
  const lay = (down: boolean) => {
    setFlat(down);
    ridges.lay(down);
  };
  const row = reading ? rows[reading.row] : undefined;
  const when = (i: number) => (i * every < 0.5 ? "Now" : `${Math.round(i * every)}s ago`);
  const marks = [0, 1, 2, 3, 4, 5, 6].map((i) => i / 6);

  return (
    <figure className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-lg font-semibold tracking-tight">{title}</span>
          <span className="block text-sm text-muted tabular-nums">
            {reading && row ? (
              <>
                <span className="font-medium text-foreground">{`${Math.round(row[reading.column]).toLocaleString("en-US")} ${unit}`.trim()}</span>
                {` at ${columns[reading.column]}, ${when(reading.row).toLowerCase()}`}
              </>
            ) : (
              `Last ${Math.round(rows.length * every)} seconds, newest in front`
            )}
          </span>
        </span>
        <span role="group" aria-label="View" className="flex gap-1 rounded-control border border-border bg-surface-2 p-1">
          {["Landscape", "Heatmap"].map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={flat === (i === 1)}
              onClick={() => lay(i === 1)}
              className={cn(
                "h-8 cursor-pointer rounded-control px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                flat === (i === 1) ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {name}
            </button>
          ))}
        </span>
      </figcaption>
      <Scene
        label={`${title}. Drag to turn. Use the up and down arrow keys to read each moment.`}
        setup={ridges.setup}
        drag
        yaw={-0.42}
        pitch={0.52}
        maxPitch={0.95}
        className="mt-3 aspect-square w-full @lg:aspect-[16/10]"
      >
        <div aria-hidden className="pointer-events-none text-xs whitespace-nowrap text-muted tabular-nums">
          {marks.map((share) => (
            <span key={share} data-column={share} className="invisible absolute top-0 left-0">{columns[Math.round(share * (columns.length - 1))]}</span>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <span key={i} data-time className="absolute top-0 left-0 pl-2 opacity-0">{i ? `${Math.round((i / 3) * rows.length * every)}s` : "Now"}</span>
          ))}
        </div>
      </Scene>
    </figure>
  );
}
