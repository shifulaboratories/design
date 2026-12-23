"use client";
/**
 * MetroMap: a site or process as an underground map. Pick a stop and a train rides there along the
 * tracks, changing lines on the way. On narrow screens the map turns on its side.
 *
 * Use when: a site map, product tour or process branches and crosses, and a plain list hides how it connects.
 *
 * Usage:
 * ```tsx
 * <MetroMap
 *   label="Site map"
 *   stops={{
 *     home: { label: "Home", x: 0, y: 1, href: "/" },
 *     pricing: { label: "Pricing", x: 2, y: 1, href: "/pricing" },
 *     docs: { label: "Docs", x: 4, y: 0, href: "/docs" },
 *   }}
 *   lines={[{ name: "Visitors", stops: ["home", "pricing", "docs"] }]}
 *   defaultStop="home"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, useReducedMotion } from "@/lib/motion";

export type MetroStop = {
  label: string;
  /** Place on the grid, in stops from the left and from the top. */
  x: number;
  y: number;
  /** Which side of the dot the name goes. */
  side?: "above" | "below";
  /** Makes it a link. Without it, the stop is a button. */
  href?: string;
};

export type MetroLine = {
  name: string;
  /** Stop ids in order. Tracks run straight or at 45°. */
  stops: string[];
  /** Any CSS colour. The first three lines have theme colours. */
  color?: string;
};

export type MetroMapProps = {
  /** Names the map for screen readers. */
  label: string;
  stops: Record<string, MetroStop>;
  lines: MetroLine[];
  defaultStop?: string;
  /** Called when a stop is picked, before the train sets off. */
  onSelect?: (id: string) => void;
  /** Called when the train pulls in. */
  onArrive?: (id: string) => void;
  /** How fast the train goes, in stops per second. */
  speed?: number;
  className?: string;
};

type Point = { x: number; y: number };
const COLORS = ["var(--accent)", "color-mix(in oklab, var(--foreground), var(--background) 12%)", "var(--success)", "var(--warning)", "var(--danger)"];
const CARS = 3;

/** The track between two stops: diagonal first, then straight, with the corner rounded off. */
function track(a: Point, b: Point) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const slant = Math.min(Math.abs(dx), Math.abs(dy));
  if (!slant || Math.abs(dx) === Math.abs(dy)) return `L${b.x} ${b.y}`;
  const long = Math.max(Math.abs(dx), Math.abs(dy)) - slant;
  const wide = Math.abs(dx) > Math.abs(dy);
  // Half the straight part on each side, so the slope sits in the middle.
  const step = { x: wide ? (Math.sign(dx) * long) / 2 : 0, y: wide ? 0 : (Math.sign(dy) * long) / 2 };
  const p = { x: a.x + step.x, y: a.y + step.y };
  const q = { x: b.x - step.x, y: b.y - step.y };
  const r = Math.min(26, long / 2, slant / 2);
  const flat = { x: Math.sign(step.x) * r, y: Math.sign(step.y) * r };
  const lean = { x: Math.sign(dx) * r * 0.707, y: Math.sign(dy) * r * 0.707 };
  return `L${p.x - flat.x} ${p.y - flat.y}Q${p.x} ${p.y} ${p.x + lean.x} ${p.y + lean.y}L${q.x - lean.x} ${q.y - lean.y}Q${q.x} ${q.y} ${q.x + flat.x} ${q.y + flat.y}L${b.x} ${b.y}`;
}

export function MetroMap({ label, stops, lines, defaultStop, onSelect, onArrive, speed = 4.5, className }: MetroMapProps) {
  const reduced = useReducedMotion();
  const glow = `beam${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const ids = Object.keys(stops);
  const start = defaultStop ?? ids[0];
  /** Width of the box in pixels. Everything is laid out from it. */
  const [room, setRoom] = React.useState(1000);
  const [goal, setGoal] = React.useState(start);
  const [trip, setTrip] = React.useState<string[]>([]);
  const [arrived, setArrived] = React.useState(start);
  const box = React.useRef<HTMLDivElement>(null);
  const route = React.useRef<SVGPathElement>(null);
  const wake = React.useRef<SVGPathElement>(null);
  const cars = React.useRef<(SVGGElement | null)[]>([]);
  const dots = React.useRef<Record<string, HTMLSpanElement | null>>({});
  const flash = React.useRef<HTMLSpanElement>(null);
  const beam = React.useRef<SVGPathElement>(null);
  // The way it came, so the parked cars have track to stand on.
  const [came, setCame] = React.useState(() => {
    const line = lines.find((l) => l.stops.includes(start))?.stops ?? [];
    const i = line.indexOf(start);
    const from = line[i - 1] ?? line[i + 1];
    return from ? [from, start] : [start];
  });
  const ride = React.useRef<{ loop: ReturnType<typeof createLoop> | null; near: string }>({ loop: null, near: start });

  const upright = room < 620;
  const wide = Math.max(1, ...ids.map((id) => stops[id].x));
  const tall = Math.max(1, ...ids.map((id) => stops[id].y));
  const [cols, rows] = upright ? [tall, wide] : [wide, tall];
  // Room around the outside for names and round ends.
  const pad = upright ? { left: 32, right: 112, y: 30 } : { left: 58, right: 58, y: 54 };
  const cell = { x: Math.floor(Math.min((room - pad.left - pad.right) / cols, upright ? 100 : 190)), y: upright ? 64 : 104 };
  const at = (id: string): Point => {
    const { x, y } = stops[id];
    return upright ? { x: y * cell.x, y: x * cell.y } : { x: x * cell.x, y: y * cell.y };
  };
  const colorOf = (i: number) => lines[i].color ?? COLORS[i % COLORS.length];
  const draw = (list: string[]) => list.map((id, i) => (i ? track(at(list[i - 1]), at(id)) : `M${at(id).x} ${at(id).y}`)).join("");

  React.useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setRoom(el.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  /** Fewest stops from a to b, along any line. */
  const plan = (from: string, to: string) => {
    const cameFrom: Record<string, string | null> = { [from]: null };
    const queue = [from];
    while (queue.length && !(to in cameFrom)) {
      const here = queue.shift()!;
      for (const { stops: s } of lines)
        s.forEach((id, i) => {
          if (id !== here) return;
          for (const next of [s[i - 1], s[i + 1]])
            if (next && !(next in cameFrom)) {
              cameFrom[next] = here;
              queue.push(next);
            }
        });
    }
    const path: string[] = [];
    let id: string | null = cameFrom[to] === undefined ? null : to;
    while (id) {
      path.unshift(id);
      id = cameFrom[id];
    }
    return path;
  };

  /** Puts the cars along the drawn route, `done` of the way, and lights the track behind them. */
  const place = (done: number) => {
    const path = route.current;
    if (!path) return;
    const length = path.getTotalLength();
    cars.current.forEach((car, i) => {
      if (!car) return;
      const s = clamp(done * length - i * 25, 0, length);
      const [p, ahead, behind] = [path.getPointAtLength(s), path.getPointAtLength(Math.min(length, s + 4)), path.getPointAtLength(Math.max(0, s - 4))];
      const turn = length > 1 ? (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI : upright ? 90 : 0;
      car.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${turn.toFixed(1)})`);
    });
    beam.current?.setAttribute("opacity", done > 0 && done < 1 ? "1" : "0");
    if (wake.current) {
      wake.current.style.strokeDasharray = `${done * length} ${length + 10}`;
      wake.current.style.opacity = done > 0 && done < 1 ? "1" : "0";
    }
  };

  // Standing still, and again when the map turns on its side.
  React.useLayoutEffect(() => {
    if (ride.current.loop) return;
    route.current?.setAttribute("d", draw(came));
    place(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- place and at only change with these
  }, [came, room, stops]);
  React.useEffect(() => {
    const now = ride.current;
    return () => now.loop?.stop();
  }, []);

  const pulse = (id: string, last: boolean) =>
    dots.current[id]?.animate([{ transform: "scale(1)" }, { transform: `scale(${last ? 1.9 : 1.45})` }, { transform: "scale(1)" }], { duration: last ? 620 : 380, easing: "cubic-bezier(0.3, 1.6, 0.5, 1)" });

  const travel = (to: string) => {
    if (to === goal) return;
    setGoal(to);
    onSelect?.(to);
    const now = ride.current;
    now.loop?.stop();
    // Redirected on the way: set off again from the last stop it passed.
    const path = plan(now.loop ? now.near : arrived, to);
    setTrip(path);
    if (reduced || path.length < 2) {
      now.loop = null;
      if (path.length > 1) setCame(path);
      setArrived(to);
      onArrive?.(to);
      return;
    }
    const d = draw(path);
    route.current?.setAttribute("d", d);
    wake.current?.setAttribute("d", d);
    const probe = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const marks = path.map((_, i) => {
      probe.setAttribute("d", draw(path.slice(0, i + 1)));
      return probe.getTotalLength();
    });
    const length = marks[marks.length - 1];
    const time = 0.5 + (path.length - 1) / speed;
    let t = 0;
    let passed = 0;
    now.near = path[0];
    now.loop = createLoop((dt) => {
      t = Math.min(1, t + dt / time);
      // Pulls away, cruises and brakes.
      const eased = t < 0.5 ? 4 * t ** 3 * 0.35 + (2 * t * t) * 0.65 : 1 - (4 * (1 - t) ** 3 * 0.35 + 2 * (1 - t) ** 2 * 0.65);
      place(eased);
      while (passed + 1 < marks.length && eased * length >= marks[passed + 1] - 0.5) {
        passed++;
        now.near = path[passed];
        pulse(path[passed], passed === marks.length - 1);
      }
      if (t < 1) return true;
      now.loop = null;
      setCame(path);
      setArrived(to);
      onArrive?.(to);
      flash.current?.animate([{ transform: "scale(0.4)", opacity: 0.9 }, { transform: "scale(3.4)", opacity: 0 }], { duration: 900, easing: "ease-out" });
      return false;
    });
    now.loop.start();
  };

  /** The lines a trip uses, staying on each for as long as it can. */
  const legs = () => {
    const found: { line: MetroLine; from: string }[] = [];
    const joins = (line: MetroLine, i: number) => Math.abs(line.stops.indexOf(trip[i]) - line.stops.indexOf(trip[i + 1])) === 1 && line.stops.includes(trip[i]) && line.stops.includes(trip[i + 1]);
    for (let i = 0; i < trip.length - 1; ) {
      const best = lines.map((line) => {
        let end = i;
        while (end < trip.length - 1 && joins(line, end)) end++;
        return { line, end };
      }).sort((a, b) => b.end - a.end)[0];
      if (!best || best.end === i) break;
      found.push({ line: best.line, from: trip[i] });
      i = best.end;
    }
    return found;
  };
  const riding = goal !== arrived;
  const changes = legs().slice(1);
  const on = (id: string) => lines.map((line, i) => (line.stops.includes(id) ? i : -1)).filter((i) => i >= 0);

  return (
    <div ref={box} className={cn("w-full text-foreground", className)}>
      <nav aria-label={label}>
        <div className="mx-auto" style={{ width: cols * cell.x + pad.left + pad.right, padding: `${pad.y}px ${pad.right}px ${pad.y}px ${pad.left}px` }}>
          <div className="relative" style={{ height: rows * cell.y }}>
            <Tracks>
              {lines.map((line, i) => (
                <path key={line.name} d={draw(line.stops)} stroke={colorOf(i)} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
              ))}
              <path ref={wake} stroke="var(--background)" strokeWidth="4" strokeLinecap="round" opacity="0" />
              <path ref={route} stroke="none" />
            </Tracks>
            <ul className="absolute inset-0">
              {ids.map((id) => {
                const stop = stops[id];
                const p = at(id);
                const lit = goal === id;
                const Tag = stop.href ? "a" : "button";
                const serves = on(id);
                return (
                  <li key={id} className="absolute size-0" style={{ left: p.x, top: p.y }}>
                    <Tag
                      {...(stop.href ? { href: stop.href } : { type: "button" as const })}
                      aria-current={lit ? "location" : undefined}
                      onClick={() => travel(id)}
                      className="group absolute -top-5.5 -left-5.5 grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <span
                        ref={(el) => {
                          dots.current[id] = el;
                        }}
                        aria-hidden
                        className={cn("rounded-full border-foreground bg-background transition-[scale] duration-200 group-hover:scale-130 motion-reduce:transition-none", serves.length > 1 ? "size-6.5 border-4" : "size-4.5 border-3")}
                      />
                      <span
                        className={cn(
                          "absolute rounded-md px-1.5 py-0.5 text-sm whitespace-nowrap transition-colors",
                          lit ? "bg-foreground font-medium text-background" : "bg-background group-hover:bg-surface-2",
                          upright ? "top-1/2 left-full -translate-y-1/2" : stop.side === "above" ? "bottom-full left-1/2 -translate-x-1/2" : "top-full left-1/2 -translate-x-1/2",
                        )}
                      >
                        {stop.label}
                      </span>
                    </Tag>
                  </li>
                );
              })}
            </ul>
            <span ref={flash} aria-hidden className="pointer-events-none absolute size-10 rounded-full border-4 border-accent opacity-0" style={{ left: at(goal).x - 20, top: at(goal).y - 20 }} />
            <Tracks className="z-10">
              <linearGradient id={glow}>
                <stop stopColor="var(--accent)" stopOpacity="0.75" />
                <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
              {Array.from({ length: CARS }, (_, i) => CARS - 1 - i).map((i) => (
                <g
                  key={i}
                  ref={(el) => {
                    cars.current[i] = el;
                  }}
                  className="drop-shadow-[0_3px_3px_rgb(0_0_0/0.35)]"
                >
                  {!i && <path ref={beam} d="M10 -5L74 -26V26L10 5Z" fill={`url(#${glow})`} opacity="0" />}
                  <rect x="-11.5" y="-10" width="23" height="20" rx={i ? 5 : 8} fill="var(--foreground)" stroke="var(--background)" strokeWidth="2.5" />
                  <rect x={i ? -6.5 : 2} y="-5.5" width={i ? 13 : 5.5} height="11" rx="2" fill="var(--accent)" />
                </g>
              ))}
            </Tracks>
          </div>
        </div>
        <ul aria-label="Lines" className="flex flex-wrap justify-center gap-x-6 gap-y-2 pt-1 text-sm">
          {lines.map((line, i) => (
            <li key={line.name} className="flex items-center gap-2">
              <span aria-hidden className="h-2 w-6 rounded-full" style={{ background: colorOf(i) }} />
              {line.name}
            </li>
          ))}
        </ul>
      </nav>
      {/* The board on the platform. */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-1 rounded-ui bg-primary px-5 py-4 text-primary-foreground">
        <p role="status" className="min-w-0 text-lg font-semibold">
          <span className="font-normal">{riding ? "This train is for" : "You are at"}</span> {stops[goal].label}
        </p>
        <p className="text-sm">
          {riding || trip.length > 1
            ? changes.length
              ? changes.map((leg) => `Change at ${stops[leg.from].label} for ${leg.line.name}`).join(", ")
              : `${legs()[0]?.line.name ?? ""} line, ${trip.length - 1} ${trip.length === 2 ? "stop" : "stops"}`
            : "Pick a stop to ride there"}
        </p>
      </div>
    </div>
  );
}

function Tracks({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg aria-hidden fill="none" className={cn("pointer-events-none absolute inset-0 size-full overflow-visible", className)}>
      {children}
    </svg>
  );
}
