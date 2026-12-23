"use client";
/**
 * YearTowers: a year of days as a stadium of towers that unrolls into a flat calendar.
 *
 * Use when: a year in review, activity or contribution page deserves more than a grid of squares.
 *
 * Usage:
 * ```tsx
 * // One number per day, starting on `start`. Up to 371 days.
 * <YearTowers title="Orders in 2026" start="2026-01-01" days={[12, 18, 9, 30, 41]} noun="orders" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, mix, type SceneSetup } from "@/lib/scene";
import { createSolids, isDark, pick, spin, view, type Solid, type Vec3 } from "@/lib/solids";

export type YearTowersProps = {
  title: string;
  /** The first day, as YYYY-MM-DD. */
  start: string;
  /** One number per day. */
  days: number[];
  /** What is counted, like "orders". */
  noun?: string;
  className?: string;
};

const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL_TURN = Math.PI * 2 * 0.955;

function createYear(onPick: (day: number) => void) {
  let days: number[] = [];
  let first = 0;
  let weeks = 53;
  let flat = false;
  let redraw = () => {};

  const setup: SceneSetup = (canvas, root, again) => {
    const solids = createSolids(canvas, { steps: 2 });
    if (!solids) return null;
    redraw = again;
    let open = flat ? 1 : 0;
    let age = 0;
    const tall: number[] = [];
    const lift: number[] = [];
    let chosen = -1;
    let last = "";
    const choose = (day: number) => {
      if (day === chosen) return;
      chosen = day;
      onPick(day);
    };

    return {
      draw(f) {
        if (!days.length) return;
        age += f.dt;
        const ease = (from: number, to: number, speed: number) => (f.still ? to : damp(from, to, speed, f.dt));
        open = ease(open, flat ? 1 : 0, 2.6);
        if (Math.abs(open - (flat ? 1 : 0)) < 0.0005) open = flat ? 1 : 0;
        const t = open * open * (3 - 2 * open);
        const max = Math.max(...days, 1e-9);

        // The strip of weeks bends into a ring: same length, more or less curve.
        const bend = lerp(FULL_TURN, 0.0004, t);
        const R = weeks / bend;
        const R0 = weeks / FULL_TURN;
        const shift = R - R0 * (1 - t);
        const place = (week: number, weekday: number): { x: number; z: number; a: number; r: number } => {
          const a = ((week + 0.5) / weeks - 0.5) * bend;
          const r = R + 3 - weekday;
          return { x: r * Math.sin(a), z: shift - r * Math.cos(a), a, r };
        };
        const high = lerp(5.4, 4.2, t);
        const front = Math.round(f.yaw / (Math.PI * 2)) * Math.PI * 2;
        const yaw = lerp(f.yaw, front, t);
        const pitch = lerp(clamp(f.pitch, 0.25, 1.4), 0.8, t);
        const rim = R0 + 5.4;
        const fit: Vec3[] = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + yaw;
          fit.push([lerp(Math.cos(a) * rim, Math.sign(Math.cos(a) + 0.001) * (weeks / 2 + 0.6), t), 0, lerp(Math.sin(a) * rim, Math.sign(Math.sin(a) + 0.001) * 5, t)], [0, high * t, -3 * t]);
        }
        const camera = view(f, { target: [0, lerp(1.1, 0.3, t), 0], fit, lens: 28, yaw, pitch });

        const { accent, background, foreground } = f.colors;
        const dark = isDark(f);
        const empty = mix(background, foreground, dark ? 0.16 : 0.1);
        const boxes: Solid[] = days.map((value, i) => {
          const n = first + i;
          const { x, z, a, r } = place(Math.floor(n / 7), n % 7);
          const share = clamp(value / max);
          // Towers go up like a wave running round the ring.
          const grow = f.still ? 1 : clamp((age - 0.2 - (i / days.length) * 1.3) / 0.7);
          const goal = share * (1 - (1 - grow) ** 3);
          tall[i] = tall[i] === undefined || f.still ? goal : damp(tall[i], goal, 12, f.dt);
          lift[i] = ease(lift[i] ?? 0, i === chosen ? 1 : 0, 14);
          const h = 0.18 + tall[i] * high + lift[i] * 0.35;
          const heat = Math.min(1, tall[i] * 1.15);
          const paint = mix(mix(empty, accent, heat ** 0.65), foreground, Math.max(0, heat - 0.8) * 0.5 + lift[i] * 0.45);
          return {
            at: [x, h / 2, z],
            size: [0.84 * lerp(r / R, 1, t), h, 0.84],
            round: 0.09,
            turn: spin([0, 1, 0], -a),
            color: paint.rgb,
            glow: lift[i] * 0.5 + (i === days.length - 1 ? 0.6 : 0.06),
            metal: 0.1,
          };
        });
        tall.length = lift.length = days.length;
        solids.draw(f, camera, boxes, { center: [0, 0.4, 0], reach: lerp(R0 + 6, weeks / 2 + 2, t), floor: 0, shadow: dark ? 0.5 : 0.16 });

        const at = f.pointer.inside ? `${Math.round(f.pointer.x)},${Math.round(f.pointer.y)}` : "";
        if (at !== last) {
          choose(at ? pick(camera, f.pointer.x, f.pointer.y, boxes) : -1);
          last = at;
        }

        // Month names follow the outer edge of the ring, then the lower edge of the calendar.
        root.querySelectorAll<HTMLElement>("[data-month]").forEach((el) => {
          const n = first + Number(el.dataset.month);
          const p = place(Math.floor(n / 7) + 1.6, lerp(-1.6, 8.1, t));
          // On the far side they float over the towers in front of them.
          const away = clamp((camera.project([p.x, 0, p.z])[2] / camera.project([0, 0, 0])[2] - 1) * 6) * (1 - t);
          const [x, y] = camera.project([p.x, away * high * 0.75, p.z]);
          el.style.transform = `translate(${clamp(x, 13, f.width - 13).toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
          // Hidden while the two edges swap, and where a phone has no room.
          const tight = t > 0.5 && f.width < 460 && Number(el.dataset.index) % 2 === 1;
          el.style.opacity = tight ? "0" : clamp(Math.abs(t - 0.5) * 6 - 1.6).toFixed(2);
        });
        const middle = root.querySelector<HTMLElement>("[data-middle]")!;
        const [mx, my] = camera.project([0, 0, 0]);
        // Shrinks to stay inside the hole.
        const unit = Math.hypot(camera.project([1, 0, 0])[0] - mx, camera.project([0, 0, 1])[0] - mx);
        const hole = 2 * (R0 - 3.6) * unit;
        const fits = Math.min(1, (hole * 0.8) / (middle.offsetWidth || 1), (hole * Math.sin(pitch) * 0.6) / (middle.offsetHeight || 1));
        middle.style.transform = `translate(${mx.toFixed(1)}px, ${my.toFixed(1)}px) translate(-50%, -64%) scale(${fits.toFixed(3)})`;
        middle.style.opacity = clamp(1 - t * 3).toFixed(2);
        const tip = root.querySelector<HTMLElement>("[data-tip]")!;
        if (chosen >= 0 && boxes[chosen]) {
          const b = boxes[chosen];
          const [x, y] = camera.project([b.at[0], b.size[1], b.at[2]]);
          const half = tip.offsetWidth / 2 + 4;
          tip.style.transform = `translate(${clamp(x, half, f.width - half).toFixed(1)}px, ${Math.max(y - 10, tip.offsetHeight + 4).toFixed(1)}px) translate(-50%, -100%)`;
        }
      },
      key(key) {
        const by = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[key];
        if (key === "Escape") choose(-1);
        else if (by) choose(chosen < 0 ? days.length - 1 : clamp(chosen + by, 0, days.length - 1));
        else return false;
        return true;
      },
      dispose: solids.dispose,
    };
  };
  return {
    setup,
    set(next: number[], weekday: number) {
      days = next;
      first = weekday;
      weeks = Math.max(8, Math.ceil((next.length + weekday) / 7));
      redraw();
    },
    lay(down: boolean) {
      flat = down;
      redraw();
    },
  };
}

export function YearTowers({ title, start, days, noun = "", className }: YearTowersProps) {
  const [chosen, setChosen] = React.useState(-1);
  const [flat, setFlat] = React.useState(false);
  const [year] = React.useState(() => createYear(setChosen));
  const from = Date.parse(`${start}T00:00:00Z`);
  const weekday = new Date(from).getUTCDay();
  React.useEffect(() => year.set(days, weekday), [year, days, weekday]);
  const lay = (down: boolean) => {
    setFlat(down);
    year.lay(down);
  };
  const date = (i: number) => new Date(from + i * DAY);
  const spell = (i: number) => {
    const d = date(i);
    return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  };
  const total = days.reduce((a, b) => a + b, 0);
  const best = days.indexOf(Math.max(...days));
  const months = days.flatMap((_, i) => (date(i).getUTCDate() === 1 ? [i] : []));
  const count = (n: number) => `${Math.round(n).toLocaleString("en-US")} ${noun}`.trim();

  return (
    <figure className={cn("@container w-full max-w-4xl text-foreground", className)}>
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-lg font-semibold tracking-tight">{title}</span>
          <span className="block text-sm text-muted tabular-nums">{days.length ? `Best day: ${spell(best)}, with ${count(days[best])}` : "No days yet"}</span>
        </span>
        <span role="group" aria-label="View" className="flex gap-1 rounded-control border border-border bg-surface-2 p-1">
          {["Stadium", "Calendar"].map((name, i) => (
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
        label={`${title}. Drag to turn. Use the arrow keys to read each day.`}
        setup={year.setup}
        drag
        spin={0.09}
        yaw={0.5}
        pitch={0.62}
        maxPitch={1.4}
        className="mt-2 aspect-square w-full @lg:aspect-[16/9]"
      >
        <div aria-hidden className="pointer-events-none whitespace-nowrap">
          <div data-middle className="absolute top-0 left-0 text-center">
            <span className="display block text-2xl leading-none tabular-nums @lg:text-4xl">{Math.round(total).toLocaleString("en-US")}</span>
            <span className="mt-1 block text-xs text-muted @lg:text-sm">{noun}</span>
          </div>
          {months.map((i, k) => (
            <span key={i} data-month={i} data-index={k} className="absolute top-0 left-0 text-xs text-muted">{MONTHS[date(i).getUTCMonth()]}</span>
          ))}
        </div>
        <div data-tip role="status" className={cn("pointer-events-none absolute top-0 left-0 z-10 rounded-[calc(var(--radius)*0.6)] border border-border bg-surface px-3 py-1.5 text-center whitespace-nowrap shadow-ui", chosen < 0 && "invisible")}>
          {chosen >= 0 && chosen < days.length && (
            <>
              <span className="block text-sm font-semibold tabular-nums">{count(days[chosen])}</span>
              <span className="block text-xs text-muted">{spell(chosen)}</span>
            </>
          )}
        </div>
      </Scene>
    </figure>
  );
}
