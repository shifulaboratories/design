"use client";
/**
 * FutureFan: hundreds of possible futures fan out from today. Pull them up or down and see the odds of reaching your goal.
 *
 * Use when: a forecast, pricing or planning page should let people try a what-if and see how sure it is.
 *
 * Usage:
 * ```tsx
 * <FutureFan
 *   title="Monthly revenue"
 *   history={[42, 45, 47, 52, 55, 61]}
 *   steps={12}
 *   goal={100}
 *   prefix="$"
 *   suffix="k"
 *   stepName="month"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, seeded, type SceneSetup } from "@/lib/scene";

export type FutureFanProps = {
  title: string;
  /** What happened so far, oldest first. The last one is today. */
  history: number[];
  /** How many steps ahead to look. */
  steps?: number;
  /** The number people hope to reach by the end. */
  goal: number;
  /** Expected growth per step, in percent, to start with. */
  defaultGrowth?: number;
  /** How much each step can surprise, in percent, to start with. */
  defaultRisk?: number;
  /** One step, like "month" or "week". */
  stepName?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
};

const FUTURES = 260;
const GROWTH = { min: -6, max: 14 };
const RISK = { min: 1, max: 16 };

/** Fixed luck for every future, so moving a control bends the same paths instead of dealing new ones. */
function dealLuck(steps: number) {
  const random = seeded(11);
  const bell = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  return Array.from({ length: FUTURES }, () => {
    let sum = 0;
    return Array.from({ length: steps + 1 }, (_, k) => (k ? (sum += bell()) : 0));
  });
}

/** Where one future is after k steps, given growth and risk in percent per step. */
const futureAt = (today: number, luck: number, k: number, growth: number, risk: number) => {
  const r = risk / 100;
  return today * Math.exp((Math.log(1 + growth / 100) - (r * r) / 2) * k + r * luck);
};

/** The share of futures at or above the goal in the end. */
const oddsOf = (luck: number[][], today: number, steps: number, goal: number, growth: number, risk: number) =>
  luck.filter((path) => futureAt(today, path[steps], steps, growth, risk) >= goal).length / luck.length;

type Settings = { history: number[]; steps: number; goal: number; growth: number; risk: number; luck: number[][]; write: (n: number) => string };

function createFan(onPull: (growth: number) => void) {
  let now: Settings | null = null;
  let redraw = () => {};

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const tags = { goal: root.querySelector<HTMLElement>("[data-goal]")!, grip: root.querySelector<HTMLElement>("[data-grip]")!, today: root.querySelector<HTMLElement>("[data-today]")! };
    let growth: number[] = [];
    let speed: number[] = [];
    let risk = 0;
    let top = 0;
    let age = 0;
    /** Reads the growth that would put the middle path under a point on screen. */
    let growthAt = (y: number) => y;
    let holding = false;

    const pull = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      onPull(clamp(growthAt(e.clientY - box.top), GROWTH.min, GROWTH.max));
    };
    const events = new AbortController();
    const { signal } = events;
    tags.grip.addEventListener("pointerdown", (e) => {
      holding = true;
      tags.grip.setPointerCapture(e.pointerId);
      e.stopPropagation();
    }, { signal });
    tags.grip.addEventListener("pointermove", (e) => holding && pull(e), { signal });
    for (const type of ["pointerup", "pointercancel"] as const) tags.grip.addEventListener(type, () => (holding = false), { signal });

    return {
      draw(f) {
        begin2d(ctx, f);
        if (!now) return;
        const { history, steps, goal, luck } = now;
        const today = history[history.length - 1];
        age += f.dt;
        // Each later step has its own spring, so a pull runs down the fan like a wave along a rope.
        if (growth.length !== steps + 1 || f.still) {
          growth = Array(steps + 1).fill(now.growth);
          speed = Array(steps + 1).fill(0);
          risk = now.risk;
        }
        for (let sub = 0; sub < 3; sub++)
          for (let k = 0; k <= steps; k++) {
            const h = f.dt / 3;
            speed[k] += ((now.growth - growth[k]) * lerp(70, 190, k / steps) - speed[k] * 13) * h;
            growth[k] += speed[k] * h;
          }
        risk = f.still ? now.risk : damp(risk, now.risk, 8, f.dt);

        const { accent, background, foreground, muted } = f.colors;
        const right = f.width - clamp(f.width * 0.13, 46, 92);
        const start = right * (f.width < 480 ? 0.24 : 0.34);
        const low = f.height - 30, high = 26;
        // Room for the goal, the past and most of the fan. Runaway paths leave through the top.
        const reach = futureAt(today, Math.sqrt(steps) * 1.35, steps, now.growth, now.risk);
        const want = Math.max(goal * 1.22, ...history, Math.min(reach, goal * 2.6)) * 1.04;
        // Hold the scale still while someone pulls, or the handle would run away from the hand.
        if (!holding) top = !top || f.still ? want : damp(top, want, 3.5, f.dt);
        const Y = (v: number) => low - (v / top) * (low - high);
        const X = (k: number) => start + (k / steps) * (right - start);
        const open = f.still ? 1 : clamp((age - 0.15) / 1.5);
        const shown = steps * (1 - (1 - open) ** 3);
        growthAt = (y) => ((Math.max(0.01, ((low - y) / (low - high)) * top) / today) ** (1 / steps) - 1) * 100;

        // The goal.
        const gy = Y(goal);
        ctx.strokeStyle = alpha(foreground, 0.55);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([2, 6]);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(f.width, gy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = alpha(muted, 0.5);
        ctx.fillRect(0, low, right, 1);
        ctx.fillRect(start - 0.5, high, 1, low - high);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, f.width, low);
        ctx.clip();
        // Every future: bright if it makes the goal, quiet if it doesn't.
        const made = new Path2D(), missed = new Path2D();
        const bins = Array<number>(Math.max(10, Math.round((low - high) / 9))).fill(0), hits = [...bins];
        const size = (low - high) / bins.length;
        const pulses: [number, number, boolean][] = [];
        luck.forEach((path, i) => {
          const end = futureAt(today, path[steps], steps, growth[steps], risk);
          const wins = end >= goal;
          const line = wins ? made : missed;
          line.moveTo(start, Y(today));
          let y0 = Y(today);
          for (let k = 1; k <= steps; k++) {
            const y1 = Y(futureAt(today, path[k], k, growth[k], risk));
            if (k - 1 >= shown) break;
            const part = Math.min(1, shown - (k - 1));
            line.lineTo(lerp(X(k - 1), X(k), part), lerp(y0, y1, part));
            y0 = y1;
          }
          const bin = Math.floor((low - Y(end)) / size);
          if (bin >= 0 && bin < bins.length) {
            bins[bin]++;
            if (wins) hits[bin]++;
          }
          // A few futures carry a spark along them.
          if (i % 13 === 0 && open === 1 && !f.still) {
            const at = ((f.time * 0.16 + (i * 0.618) % 1) % 1) * steps, k = Math.min(steps - 1, Math.floor(at));
            const a = Y(futureAt(today, path[k], k, growth[k], risk)), b = Y(futureAt(today, path[k + 1], k + 1, growth[k + 1], risk));
            pulses.push([lerp(X(k), X(k + 1), at - k), lerp(a, b, at - k), wins]);
          }
        });
        ctx.lineJoin = "round";
        ctx.lineWidth = 1;
        ctx.strokeStyle = alpha(mix(muted, foreground, 0.2), 0.2);
        ctx.stroke(missed);
        ctx.strokeStyle = alpha(accent, 0.34);
        ctx.stroke(made);
        for (const [x, y, wins] of pulses) {
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = wins ? accent.css : alpha(foreground, 0.55);
          ctx.fill();
        }

        // Where they end up, piled against the right edge.
        const most = Math.max(...bins, 1), room = f.width - right - 10;
        bins.forEach((n, i) => {
          if (!n) return;
          const long = (n / most) * room * clamp(open * 3 - 2);
          const y = low - (i + 1) * size + 1;
          ctx.beginPath();
          ctx.roundRect(right + 6, y, Math.max(2, long), size - 2, 2);
          ctx.fillStyle = hits[i] * 2 >= n ? accent.css : mix(background, foreground, 0.3).css;
          ctx.fill();
        });

        // The middle path.
        const middle = (k: number) => futureAt(today, 0, k, growth[k], 0);
        ctx.beginPath();
        for (let k = 0; k <= Math.min(steps, shown); k++) ctx.lineTo(X(k), Y(middle(k)));
        ctx.lineCap = "round";
        ctx.lineWidth = 7;
        ctx.strokeStyle = background.css;
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = foreground.css;
        ctx.stroke();
        ctx.restore();

        // The past.
        const px = (i: number) => (i / (history.length - 1 || 1)) * start;
        const fill = ctx.createLinearGradient(0, high, 0, low);
        fill.addColorStop(0, alpha(foreground, 0.16));
        fill.addColorStop(1, alpha(foreground, 0));
        ctx.beginPath();
        history.forEach((v, i) => ctx.lineTo(px(i), Y(v)));
        ctx.lineWidth = 3;
        ctx.strokeStyle = foreground.css;
        ctx.stroke();
        ctx.lineTo(start, low);
        ctx.lineTo(0, low);
        ctx.fillStyle = fill;
        ctx.fill();
        const beat = f.still ? 0 : (f.time * 0.6) % 1;
        ctx.beginPath();
        ctx.arc(start, Y(today), 5 + beat * 18, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(foreground, (1 - beat) * 0.5);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(start, Y(today), 5, 0, Math.PI * 2);
        ctx.fillStyle = foreground.css;
        ctx.fill();

        const gripY = clamp(Y(middle(steps)), high, low);
        tags.grip.style.transform = `translate(${right.toFixed(1)}px, ${gripY.toFixed(1)}px) translate(-50%, -50%)`;
        tags.goal.style.transform = `translate(0px, ${(gy - 6).toFixed(1)}px) translateY(-100%)`;
        tags.today.style.transform = `translate(${start.toFixed(1)}px, ${(low + 6).toFixed(1)}px) translateX(-50%)`;
      },
      dispose: () => events.abort(),
    };
  };
  return {
    setup,
    set(next: Settings) {
      now = next;
      redraw();
    },
  };
}

export function FutureFan({ title, history, steps = 12, goal, defaultGrowth = 4, defaultRisk = 6, stepName = "month", prefix = "", suffix = "", className }: FutureFanProps) {
  const [growth, setGrowth] = React.useState(defaultGrowth);
  const [risk, setRisk] = React.useState(defaultRisk);
  const [fan] = React.useState(() => createFan((g) => setGrowth(Math.round(g * 10) / 10)));
  const luck = React.useMemo(() => dealLuck(steps), [steps]);
  const write = React.useCallback((n: number) => `${prefix}${Math.round(n).toLocaleString("en-US")}${suffix}`, [prefix, suffix]);
  React.useEffect(() => fan.set({ history, steps, goal, growth, risk, luck, write }), [fan, history, steps, goal, growth, risk, luck, write]);
  const today = history[history.length - 1] ?? 0;
  const odds = Math.round(oddsOf(luck, today, steps, goal, growth, risk) * 100);
  const likely = futureAt(today, 0, steps, growth, 0);

  const controls = [
    { name: `Growth per ${stepName}`, value: growth, set: setGrowth, ...GROWTH, step: 0.1, text: `${growth > 0 ? "+" : ""}${growth.toFixed(1)}%` },
    { name: "Uncertainty", value: risk, set: setRisk, ...RISK, step: 0.5, text: `${risk.toFixed(1)}%` },
  ];

  return (
    <figure className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <figcaption className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <span className="min-w-0">
          <span className="block text-sm font-medium text-muted">{`Chance ${title.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())} reaches ${write(goal)}`}</span>
          <span className="display block text-5xl leading-none tabular-nums @lg:text-6xl">{odds}%</span>
        </span>
        <span className="text-sm text-muted tabular-nums">
          {`Most likely ${write(likely)} in ${steps} ${stepName}s`}
        </span>
      </figcaption>
      <Scene setup={fan.setup} className="mt-3 aspect-square w-full @lg:aspect-[16/9]">
        <div aria-hidden className="text-xs whitespace-nowrap">
          <span data-goal className="pointer-events-none absolute top-0 left-0 rounded-[calc(var(--radius)*0.4)] bg-foreground px-1.5 py-0.5 font-medium text-background tabular-nums">{`Goal ${write(goal)}`}</span>
          <span data-today className="pointer-events-none absolute top-0 left-0 text-muted">Today</span>
          <span data-grip className="group absolute top-0 left-0 z-10 grid size-12 cursor-ns-resize touch-none place-items-center">
            <span className="grid h-8 w-5 place-items-center rounded-pill border-2 border-background bg-foreground text-background shadow-ui transition-transform group-hover:scale-115 motion-reduce:transition-none">
              <svg viewBox="0 0 10 18" className="h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 6l3-3 3 3M2 12l3 3 3-3" />
              </svg>
            </span>
          </span>
        </div>
      </Scene>
      <div className="mt-4 grid gap-x-8 gap-y-4 @md:grid-cols-2">
        {controls.map((c) => (
          <label key={c.name} className="block">
            <span className="flex justify-between gap-3 text-sm">
              <span className="text-muted">{c.name}</span>
              <span className="font-medium tabular-nums">{c.text}</span>
            </span>
            <input
              type="range"
              min={c.min}
              max={c.max}
              step={c.step}
              value={c.value}
              aria-valuetext={`${c.text}. ${odds}% chance of reaching the goal`}
              onChange={(e) => c.set(Number(e.target.value))}
              style={{ "--done": `${((c.value - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties}
              className="sd-fan-slider mt-1 block h-8 w-full cursor-pointer appearance-none rounded-pill bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </label>
        ))}
      </div>
      <style href="sd-future-fan" precedence="default">{`
        .sd-fan-slider::-webkit-slider-runnable-track { height: 6px; border-radius: 99px; background: linear-gradient(to right, var(--accent) var(--done), var(--border) 0); }
        .sd-fan-slider::-moz-range-track { height: 6px; border-radius: 99px; background: linear-gradient(to right, var(--accent) var(--done), var(--border) 0); }
        .sd-fan-slider::-webkit-slider-thumb { appearance: none; width: 20px; height: 20px; margin-top: -7px; border-radius: 99px; background: var(--foreground); border: 3px solid var(--background); box-shadow: 0 0 0 1px var(--border), 0 2px 6px rgb(0 0 0 / 0.25); }
        .sd-fan-slider::-moz-range-thumb { width: 16px; height: 16px; border-radius: 99px; background: var(--foreground); border: 3px solid var(--background); box-shadow: 0 0 0 1px var(--border); }
      `}</style>
    </figure>
  );
}
