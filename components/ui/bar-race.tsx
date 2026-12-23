"use client";
/**
 * BarRace: solid bars that grow and overtake each other through the years, with a timeline to play or drag.
 *
 * Use when: a ranking changed over time and the overtaking is the story.
 *
 * Usage:
 * ```tsx
 * <BarRace
 *   title="Most used tools"
 *   moments={["2023", "2024", "2025"]}
 *   racers={[
 *     { name: "Email", values: [80, 82, 79] },
 *     { name: "Chat", values: [35, 66, 91], highlight: true },
 *   ]}
 *   suffix="%"
 * />
 * ```
 */
import * as React from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp, useFrame, useReducedMotion } from "@/lib/motion";

export type Racer = {
  name: string;
  /** One number per moment. */
  values: number[];
  /** Paint this one in the accent colour. */
  highlight?: boolean;
};

export type BarRaceProps = {
  title: string;
  /** Names of the steps in time, like years. */
  moments: string[];
  racers: Racer[];
  /** How many bars fit on the track. The rest wait below. */
  show?: number;
  /** Seconds from one moment to the next. */
  pace?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
};

const ROW = 46;
const BAR = 26;
const DEPTH = 9;

export function BarRace({ title, moments, racers, show = 8, pace = 1.6, prefix = "", suffix = "", className }: BarRaceProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const slider = React.useRef<HTMLInputElement>(null);
  const clock = React.useRef<HTMLSpanElement>(null);
  const last = moments.length - 1;
  const reduced = useReducedMotion();
  const [playing, setPlaying] = React.useState(true);
  const [ended, setEnded] = React.useState(false);
  /** Where the race is, in moments, and where each bar is on the track. */
  const race = React.useRef({ time: 0, hold: 0, lanes: null as null | { y: number; lift: number; rank: number }[], top: 0, room: 0, names: [] as number[] });
  const count = Math.min(show, racers.length);

  const paint = React.useCallback(
    (dt: number, jump = false) => {
      const el = root.current;
      if (!el) return;
      const r = race.current;
      const from = Math.min(last, Math.floor(r.time)), to = Math.min(last, from + 1), part = r.time - from;
      const values = racers.map((x) => lerp(x.values[from] ?? 0, x.values[to] ?? 0, part));
      const order = values.map((_, i) => i).sort((a, b) => values[b] - values[a] || a - b);
      const best = Math.max(values[order[0]], 1e-9);
      r.top = !r.top || jump ? best : damp(r.top, best, 6, dt);
      const first = !r.lanes;
      r.lanes ??= racers.map((_, i) => ({ y: order.indexOf(i), lift: 0, rank: order.indexOf(i) }));
      const rows = el.querySelectorAll<HTMLElement>("[data-racer]");
      // Measured only when something may have changed size, never while the race runs.
      if (jump || !r.names.length) {
        r.room = el.clientWidth - DEPTH - 74;
        r.names = [...el.querySelectorAll<HTMLElement>("[data-name]")].map((x) => x.offsetWidth);
      }
      const room = r.room;
      rows.forEach((row, i) => {
        const lane = r.lanes![i];
        const rank = order.indexOf(i);
        // Climbing past someone lifts the bar off the track for a moment.
        if (rank < lane.rank && !jump) lane.lift = 1;
        lane.rank = rank;
        lane.y = jump || first ? rank : damp(lane.y, rank, 7, dt);
        lane.lift = jump ? 0 : damp(lane.lift, 0, 2.6, dt);
        const rise = Math.sin(Math.min(1, lane.lift) * Math.PI) * 0.5 + lane.lift * 0.5;
        const long = Math.max(3, (values[i] / r.top) * room);
        row.style.transform = `translateY(${(6 + lane.y * ROW - rise * 5).toFixed(2)}px)`;
        row.style.zIndex = lane.lift > 0.15 ? "2" : "1";
        row.style.opacity = clamp((count - lane.y) * 1.6).toFixed(2);
        row.style.visibility = lane.y >= count ? "hidden" : "visible";
        // A short bar's number waits beside the name instead of sitting on it.
        const name = row.querySelector<HTMLElement>("[data-name]")!;
        const wide = r.names[i];
        const out = long < wide + 20;
        row.dataset.out = String(out);
        name.style.transform = `translateX(${(out ? long + DEPTH + 8 : 10).toFixed(1)}px)`;
        row.style.setProperty("--at", (long + DEPTH + 8 + (out ? wide + 8 : 0)).toFixed(1));
        row.style.setProperty("--long", long.toFixed(1));
        row.style.setProperty("--rise", rise.toFixed(3));
        const number = row.querySelector<HTMLElement>("[data-value]")!;
        const text = `${prefix}${Math.round(values[i]).toLocaleString("en-US")}${suffix}`;
        if (number.textContent !== text) number.textContent = text;
      });
      const moment = moments[Math.min(last, Math.round(r.time))];
      if (clock.current && clock.current.textContent !== moment) clock.current.textContent = moment;
      if (slider.current) {
        slider.current.value = String(r.time);
        slider.current.setAttribute("aria-valuetext", moment);
        slider.current.style.setProperty("--done", `${(r.time / Math.max(1, last)) * 100}%`);
      }
    },
    [racers, moments, last, count, prefix, suffix],
  );

  // The still version is the finish line.
  React.useLayoutEffect(() => {
    if (reduced && race.current.time === 0) race.current.time = last;
    paint(0, true);
  }, [paint, reduced, last]);
  React.useEffect(() => {
    const sized = new ResizeObserver(() => paint(0, true));
    sized.observe(root.current!);
    return () => sized.disconnect();
  }, [paint]);

  useFrame(root, (dt) => {
    const r = race.current;
    if (playing && !ended) {
      r.time = Math.min(last, r.time + dt / pace);
      if (r.time === last) setEnded(true);
    }
    paint(dt);
  });

  const go = (time: number, jump = reduced) => {
    race.current.time = time;
    setEnded(time >= last);
    paint(0, jump);
  };
  const press = () => {
    if (ended) {
      go(0);
      setPlaying(true);
    } else setPlaying(!playing);
  };
  const Icon = ended ? RotateCcw : playing ? Pause : Play;
  const ticks = Math.max(1, Math.ceil(moments.length / 6));

  return (
    <figure className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <figcaption className="flex items-end justify-between gap-4">
        <span className="min-w-0 text-lg font-semibold tracking-tight">{title}</span>
        <span ref={clock} aria-hidden className="display text-4xl leading-none text-foreground tabular-nums @lg:text-6xl">{moments[0]}</span>
      </figcaption>
      <div ref={root} aria-hidden className="relative mt-3 overflow-clip" style={{ height: count * ROW + 12 }}>
        {racers.map((racer) => (
          <div key={racer.name} data-racer className="group/row absolute inset-x-0 top-0 will-change-transform" style={{ height: ROW, "--long": 3, "--rise": 0 } as React.CSSProperties}>
            <Bar highlight={racer.highlight} />
            <span
              className="pointer-events-none absolute left-0 text-sm font-semibold whitespace-nowrap tabular-nums"
              style={{ top: DEPTH + BAR / 2, transform: "translate(calc(var(--at) * 1px), -55%)" }}
              data-value
            />
            <span
              data-name
              className={cn(
                "pointer-events-none absolute left-0 max-w-[60%] truncate text-sm font-medium group-data-[out=true]/row:text-foreground",
                racer.highlight ? "text-accent-foreground" : "text-background",
              )}
              style={{ top: DEPTH, lineHeight: `${BAR}px` }}
            >
              {racer.name}
            </span>
          </div>
        ))}
      </div>
      {!reduced || last > 0 ? (
        <div className="mt-4 flex items-start gap-3">
          {!reduced && (
            <button
              type="button"
              onClick={press}
              aria-label={ended ? "Play again" : playing ? "Pause" : "Play"}
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-control bg-primary text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
            >
              <Icon aria-hidden className="size-4" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <input
              ref={slider}
              type="range"
              min={0}
              max={last}
              step={0.01}
              defaultValue={0}
              aria-label={`${title}, moment`}
              onPointerDown={() => setPlaying(false)}
              onChange={(e) => {
                setPlaying(false);
                go(Number(e.target.value));
              }}
              onKeyDown={(e) => {
                const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
                if (!by) return;
                e.preventDefault();
                setPlaying(false);
                go(clamp(Math.round(race.current.time) + by, 0, last));
              }}
              className="sd-race-slider block h-10 w-full cursor-pointer appearance-none rounded-pill bg-transparent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
            />
            <div aria-hidden className="relative mx-2 h-4 text-xs text-muted tabular-nums">
              {moments.map((m, i) => (
                <span
                  key={m}
                  className={cn("absolute whitespace-nowrap", i % ticks !== 0 && "hidden", i === 0 ? "" : i === last ? "-translate-x-full" : "-translate-x-1/2")}
                  style={{ left: `${(i / Math.max(1, last)) * 100}%` }}
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <td />
              {moments.map((m) => <th key={m} scope="col">{m}</th>)}
            </tr>
          </thead>
          <tbody>
            {racers.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                {r.values.map((v, i) => <td key={i}>{`${prefix}${v.toLocaleString("en-US")}${suffix}`}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <style href="sd-bar-race" precedence="default">{`
        .sd-race-slider::-webkit-slider-runnable-track { height: 6px; border-radius: 99px; background: linear-gradient(to right, var(--accent) var(--done, 0%), var(--border) 0); }
        .sd-race-slider::-moz-range-track { height: 6px; border-radius: 99px; background: linear-gradient(to right, var(--accent) var(--done, 0%), var(--border) 0); }
        .sd-race-slider::-webkit-slider-thumb { appearance: none; width: 20px; height: 20px; margin-top: -7px; border-radius: 99px; background: var(--foreground); border: 3px solid var(--background); box-shadow: 0 0 0 1px var(--border), 0 2px 6px rgb(0 0 0 / 0.25); }
        .sd-race-slider::-moz-range-thumb { width: 16px; height: 16px; border-radius: 99px; background: var(--foreground); border: 3px solid var(--background); box-shadow: 0 0 0 1px var(--border); }
      `}</style>
    </figure>
  );
}

/** A solid block: front, top and end. Lengthened with transforms only. */
function Bar({ highlight }: { highlight?: boolean }) {
  const paint = highlight ? "var(--accent)" : "color-mix(in oklab, var(--foreground) 78%, var(--background))";
  const face = (light: string, amount: number) => `color-mix(in oklab, ${paint}, ${light} ${amount}%)`;
  return (
    <>
      <span
        className="absolute left-0 w-px origin-left rounded-full bg-foreground blur-[5px]"
        style={{ top: DEPTH + BAR + 1, height: 6, opacity: "calc(0.14 + var(--rise) * 0.2)", transform: "translateY(calc(var(--rise) * 9px)) scaleX(var(--long))" }}
      />
      <span
        className="absolute left-0 w-px"
        style={{ top: 0, height: DEPTH, transformOrigin: "0 100%", transform: "skewX(-45deg) scaleX(var(--long))", background: face("white", 38) }}
      />
      <span
        className="absolute left-0"
        style={{ top: DEPTH, width: DEPTH, height: BAR, transformOrigin: "0 0", transform: "translateX(calc(var(--long) * 1px)) skewY(-45deg)", background: face("black", 30) }}
      />
      <span className="absolute left-0 w-px origin-left" style={{ top: DEPTH, height: BAR, transform: "scaleX(var(--long))", background: `linear-gradient(${face("white", 7)}, ${paint} 40%)` }} />
    </>
  );
}
