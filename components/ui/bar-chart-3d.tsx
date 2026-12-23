"use client";
/**
 * BarChart3d: rows of solid bars that rise and turn. Pick one row and the camera swings round to a flat, readable chart of it.
 *
 * Use when: a landing page, report or launch wants numbers over time for a few groups to land with some weight.
 *
 * Usage:
 * ```tsx
 * <BarChart3d
 *   title="Orders shipped"
 *   columns={["Q1", "Q2", "Q3", "Q4"]}
 *   rows={[
 *     { label: "2025", values: [210, 260, 240, 330] },
 *     { label: "2026", values: [280, 340, 390, 460] },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp } from "@/lib/motion";
import { Scene, mix, type SceneSetup } from "@/lib/scene";
import { createSolids, isDark, pick, view, type Solid, type Vec3 } from "@/lib/solids";

export type BarRow = {
  label: string;
  /** One number per column. Below zero counts as zero. */
  values: number[];
};

export type BarChart3dProps = {
  title: string;
  /** Labels along the front, like months. */
  columns: string[];
  /** Front row first. Two to five read best. */
  rows: BarRow[];
  /** Put before each number, like "$". */
  prefix?: string;
  /** Put after each number, like "k". */
  suffix?: string;
  className?: string;
};

/** A round number at or above the largest value, and how many lines to draw up to it. */
function scaleFor(max: number) {
  const rough = Math.max(max, 1e-9) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= rough * 0.999)! * power;
  const lines = Math.ceil((max / step) * 0.999) || 1;
  return { step, lines, top: step * lines };
}

const DEEP = 1.15;
type Hover = { row: number; column: number } | null;

function createChart(columns: number, rows: number[][], onHover: (hover: Hover) => void) {
  const max = Math.max(...rows.flat(), 0);
  const { lines, top } = scaleFor(max);
  const wide = columns / 2;
  const deep = (rows.length * DEEP) / 2;
  const tall = Math.max(2.4, columns * 0.42);
  let chosen = -1;
  let redraw = () => {};

  const setup: SceneSetup = (canvas, root, again) => {
    const solids = createSolids(canvas);
    if (!solids) return null;
    redraw = again;
    const spots = [...root.querySelectorAll<HTMLElement>("[data-spot]")];
    const tip = root.querySelector<HTMLElement>("[data-tip]")!;
    const bars = rows.flatMap((values, row) => values.slice(0, columns).map((value, column) => ({ row, column, share: Math.max(0, value) / top, tall: 0, lift: 0 })));
    const show = rows.map(() => 1);
    let flat = chosen < 0 ? 0 : 1;
    let age = 0;
    let hover = -1;
    let last = "";
    const point = (i: number) => {
      if (i === hover) return;
      hover = i;
      onHover(i < 0 ? null : { row: bars[i].row, column: bars[i].column });
    };

    return {
      draw(f) {
        age += f.dt;
        const ease = (from: number, to: number, speed: number) => (f.still ? to : lerp(from, to, 1 - Math.exp(-speed * f.dt)));
        flat = ease(flat, chosen < 0 ? 0 : 1, 4.5);
        rows.forEach((_, r) => (show[r] = ease(show[r], chosen < 0 || chosen === r ? 1 : 0, 6)));
        // The nearest whole turn, so it never unwinds.
        const front = Math.round(f.yaw / (Math.PI * 2)) * Math.PI * 2;
        const yaw = lerp(f.yaw, front, flat);
        const pitch = lerp(clamp(f.pitch, 0.08, 1.2), 0.02, flat);
        const middle = lerp(0, chosen < 0 ? 0 : deep - (chosen + 0.5) * DEEP, flat);
        const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [-0.55, tall + 0.1].map((y): Vec3 => [x * (wide + lerp(0.55, 0.9, flat)), y, lerp(z * (deep + 0.6), middle, flat)])));
        const camera = view(f, {
          target: [0, tall * lerp(0.3, 0.44, flat), 0],
          fit: corners,
          lens: 24,
          yaw,
          pitch,
        });

        const { accent, surface, foreground, background, border } = f.colors;
        const pale = mix(mix(surface, foreground, isDark(f) ? 0.12 : 0.04), accent, 0.3);
        const boxes: Solid[] = bars.map((b, i) => {
          const wait = b.column * 0.06 + b.row * 0.12;
          const t = f.still ? 1 : clamp((age - wait) / 1.1);
          // Shoots a little past its height, then settles.
          const grow = t === 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
          b.tall = Math.max(0.03, b.share * tall * grow * show[b.row]);
          b.lift = ease(b.lift, i === hover ? 1 : 0, 14);
          const paint = mix(mix(pale, accent, b.share ** 1.3), foreground, b.lift * 0.15);
          return {
            at: [b.column - wide + 0.5, b.tall / 2, deep - (b.row + 0.5) * DEEP] as Vec3,
            size: [0.7, b.tall, 0.7] as Vec3,
            round: 0.07,
            color: paint.rgb,
            glow: b.lift * 0.5,
            metal: 0.12,
            opacity: show[b.row] < 0.02 ? 0 : 1,
          };
        });

        // Lines on whichever two walls are at the back.
        const back = Math.cos(yaw) >= 0 ? -1 : 1;
        const left = Math.sin(yaw) >= 0 ? 1 : -1;
        const line = mix(background, foreground, 0.34).rgb;
        const extra: Solid[] = [];
        for (let i = 0; i <= lines; i++) {
          const y = (i / lines) * tall;
          extra.push({ at: [0, y, back * (deep + 0.1)], size: [wide * 2 + 0.2, 0.014, 0.014], color: line, glow: 1, round: 0, opacity: 0.6 });
          extra.push({ at: [left * (wide + 0.1), y, 0], size: [0.014, 0.014, deep * 2 + 0.2], color: line, glow: 1, round: 0, opacity: 0.6 * (1 - flat) });
        }
        extra.push({ at: [0, -0.06, 0], size: [wide * 2 + 0.5, 0.1, deep * 2 + 0.5], color: mix(background, border, 0.5).rgb, round: 0.05 });
        solids.draw(f, camera, [...boxes, ...extra], { center: [0, tall * 0.3, 0], reach: Math.hypot(wide, deep, tall * 0.6) + 0.4, floor: -0.12 });

        // Read the pointer against this frame. Moving it takes over from the keyboard.
        const at = f.pointer.inside ? `${Math.round(f.pointer.x)},${Math.round(f.pointer.y)}` : "";
        if (at !== last) {
          const hit = at ? pick(camera, f.pointer.x, f.pointer.y, boxes) : -1;
          point(hit >= 0 && show[bars[hit].row] > 0.5 ? hit : -1);
          last = at;
        }

        const put = (el: HTMLElement, p: Vec3, align: number, opacity = 1) => {
          const [x, y] = camera.project(p);
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${align}%, -50%)`;
          el.style.visibility = opacity > 0.5 ? "visible" : "hidden";
        };
        const near = -back;
        // Skip column names when they would run into each other.
        const room = Math.hypot(camera.project([0.5, 0, near * deep])[0] - camera.project([-0.5, 0, near * deep])[0]);
        const every = Math.ceil(34 / Math.max(room, 1));
        for (const el of spots) {
          const [kind, index] = el.dataset.spot!.split("-");
          const i = Number(index);
          if (kind === "column") put(el, [i - wide + 0.5, lerp(-0.1, -0.4, flat), lerp(near * (deep + 0.55), middle, flat)], -50, i % every === 0 ? 1 : 0);
          else if (kind === "row") put(el, [-left * (wide + 0.35), -0.05, deep - (i + 0.5) * DEEP], left > 0 ? -100 : 0, 1 - flat);
          else if (i <= lines) put(el, flat > 0.5 ? [-wide - 0.2, (i / lines) * tall, back * deep] : [left * (wide + 0.25), (i / lines) * tall, near * deep], left > 0 && flat <= 0.5 ? 0 : -100);
        }
        if (hover >= 0) {
          const b = boxes[hover];
          const [x, y] = camera.project([b.at[0], b.size[1], b.at[2]]);
          tip.style.transform = `translate(${clamp(x, 76, f.width - 76).toFixed(1)}px, ${Math.max(y - 14, 50).toFixed(1)}px) translate(-50%, -100%)`;
        }
      },
      key(key) {
        if (key === "Escape" && hover >= 0) {
          point(-1);
          return true;
        }
        const by = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, 0], ArrowDown: [-1, 0] }[key];
        if (!by) return false;
        const from = hover < 0 ? { row: Math.max(0, chosen), column: -by[1] } : bars[hover];
        const row = chosen < 0 ? clamp(from.row + (hover < 0 ? 0 : by[0]), 0, rows.length - 1) : chosen;
        const column = clamp(from.column + by[1], 0, columns - 1);
        point(bars.findIndex((b) => b.row === row && b.column === column));
        return true;
      },
      dispose: solids.dispose,
    };
  };
  return {
    setup,
    choose(row: number) {
      chosen = row;
      redraw();
    },
  };
}

export function BarChart3d({ title, columns, rows, prefix = "", suffix = "", className }: BarChart3dProps) {
  const [chosen, setChosen] = React.useState(-1);
  const [hover, setHover] = React.useState<Hover>(null);
  // Keyed by content, so passing the same numbers again doesn't rebuild the chart.
  const json = JSON.stringify(rows.map((r) => r.values));
  const chart = React.useMemo(() => createChart(columns.length, JSON.parse(json) as number[][], setHover), [columns.length, json]);
  const { lines, step } = scaleFor(Math.max(...rows.flatMap((r) => r.values), 0));
  const write = (value: number) => `${prefix}${value.toLocaleString("en-US")}${suffix}`;
  const choose = (row: number) => {
    setChosen(row);
    setHover(null);
    chart.choose(row);
  };
  const spot = "pointer-events-none absolute top-0 left-0 text-xs whitespace-nowrap tabular-nums will-change-transform";

  return (
    <figure className={cn("w-full max-w-3xl text-foreground", className)}>
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-lg font-semibold tracking-tight">{title}</span>
        <span role="group" aria-label="Show" className="flex flex-wrap gap-1 rounded-control border border-border bg-surface-2 p-1">
          {["All", ...rows.map((r) => r.label)].map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={chosen === i - 1}
              onClick={() => choose(i - 1)}
              className={cn(
                "h-8 cursor-pointer rounded-control px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                chosen === i - 1 ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {name}
            </button>
          ))}
        </span>
      </figcaption>
      <Scene label={`${title}. Use the arrow keys to read each bar.`} setup={chart.setup} drag yaw={-0.62} pitch={0.42} maxPitch={1.1} className="mt-3 aspect-[4/3] w-full sm:aspect-[16/10]">
        <div aria-hidden>
          {columns.map((name, i) => (
            <span key={`c${name}`} data-spot={`column-${i}`} className={cn(spot, "text-foreground")}>{name}</span>
          ))}
          {rows.map((row, i) => (
            <span key={`r${row.label}`} data-spot={`row-${i}`} className={cn(spot, "font-medium text-foreground")}>{row.label}</span>
          ))}
          {Array.from({ length: lines + 1 }, (_, i) => (
            <span key={i} data-spot={`tick-${i}`} className={cn(spot, "text-muted")}>{write(+(i * step).toPrecision(6))}</span>
          ))}
        </div>
        <div data-tip role="status" className={cn("pointer-events-none absolute top-0 left-0 z-10 rounded-[calc(var(--radius)*0.6)] border border-border bg-surface px-3 py-2 text-center whitespace-nowrap shadow-ui", !hover && "invisible")}>
          {hover && (
            <>
              <span className="block text-base font-semibold tabular-nums">{write(rows[hover.row].values[hover.column])}</span>
              <span className="block text-xs text-muted">{`${columns[hover.column]}, ${rows[hover.row].label}`}</span>
            </>
          )}
        </div>
      </Scene>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <td />
            {columns.map((c) => <th key={c} scope="col">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              {columns.map((c, i) => <td key={c}>{write(r.values[i])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
