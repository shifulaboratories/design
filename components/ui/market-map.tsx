"use client";
/**
 * MarketMap: a treemap that breathes. Tiles grow, shrink and change colour as numbers move, and any group opens to fill the frame.
 *
 * Use when: comparing the size and the change of 10 to 60 things at once, like stocks, products or accounts.
 *
 * Usage:
 * ```tsx
 * <MarketMap
 *   title="Accounts by revenue"
 *   groups={[
 *     { name: "Software", items: [{ name: "Northwind", size: 840, change: 2.4 }, { name: "Acme", size: 310, change: -1.1 }] },
 *     { name: "Retail", items: [{ name: "Lumen", size: 520, change: 0.6, trend: [4, 5, 5, 7] }] },
 *   ]}
 *   prefix="$"
 *   suffix="k"
 * />
 * ```
 */
import * as React from "react";
import { Maximize2, Minimize2, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, damp, usePointer, useReducedMotion } from "@/lib/motion";

export type MarketItem = {
  /** Short name. It must be unique in its group. */
  name: string;
  /** Sets the tile's area. */
  size: number;
  /** Change in percent. Sets the colour. */
  change: number;
  /** Recent values, oldest first, drawn as a small line on large tiles. */
  trend?: number[];
};
export type MarketGroup = { name: string; items: MarketItem[] };

export type MarketMapProps = {
  title: string;
  groups: MarketGroup[];
  /** The change, in percent, that gets the strongest colour. */
  range?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
};

type Rect = { x: number; y: number; w: number; h: number };
const HEAD = 30;

/** Splits a box into tiles by size, as close to square as they go. Keeps the given order. */
function squarify(sizes: number[], box: Rect): Rect[] {
  const total = sizes.reduce((a, b) => a + b, 0) || 1;
  const areas = sizes.map((s) => (Math.max(s, total * 0.002) / total) * box.w * box.h);
  const out: Rect[] = [];
  let { x, y, w, h } = box;
  const worst = (row: number[], side: number) => {
    const sum = row.reduce((a, b) => a + b, 0);
    return Math.max(...row.map((a) => Math.max((side * side * a) / (sum * sum), (sum * sum) / (side * side * a))));
  };
  for (let i = 0; i < areas.length; ) {
    const side = Math.max(1, Math.min(w, h));
    const row = [areas[i++]];
    while (i < areas.length && worst([...row, areas[i]], side) <= worst(row, side)) row.push(areas[i++]);
    const thick = row.reduce((a, b) => a + b, 0) / side;
    let along = 0;
    for (const a of row) {
      const long = a / thick;
      out.push(w >= h ? { x, y: y + along, w: thick, h: long } : { x: x + along, y, w: long, h: thick });
      along += long;
    }
    if (w >= h) [x, w] = [x + thick, w - thick];
    else [y, h] = [y + thick, h - thick];
  }
  return out;
}

const inset = (r: Rect, by: number): Rect => ({ x: r.x + by, y: r.y + by, w: Math.max(0, r.w - by * 2), h: Math.max(0, r.h - by * 2) });

/** Positions from the largest to the smallest. */
const bySize = <T,>(list: T[], size: (t: T) => number) => list.map((_, i) => i).sort((a, b) => size(list[b]) - size(list[a]));

export function MarketMap({ title, groups, range = 4, prefix = "", suffix = "", className }: MarketMapProps) {
  const frame = React.useRef<HTMLDivElement>(null);
  const board = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [open, setOpen] = React.useState<string | null>(null);
  const [paused, setPaused] = React.useState(false);
  const [held, setHeld] = React.useState(groups);
  // While paused the picture stays as it was, and catches up afterwards.
  const shown = paused ? held : groups;

  // The order is decided once, by the first sizes, so tiles stay where people learned to find them.
  const [order] = React.useState(() => new Map(groups.map((g) => [g.name, bySize(g.items, (x) => x.size).map((i) => g.items[i].name)])));
  const [groupOrder] = React.useState(() => bySize(groups, (g) => g.items.reduce((a, x) => a + x.size, 0)).map((i) => groups[i].name));
  const tiles = React.useRef(new Map<string, Rect>());
  const seen = React.useRef(new Map<string, number>());

  const plan = React.useCallback(() => {
    const el = frame.current;
    const goals = new Map<string, Rect>();
    if (!el) return goals;
    const box = { x: 0, y: 0, w: el.clientWidth, h: el.clientHeight };
    const rank = (list: string[], name: string) => (list.indexOf(name) + list.length + 1) % (list.length + 1);
    const sorted = [...shown].sort((a, b) => rank(groupOrder, a.name) - rank(groupOrder, b.name));
    const flat = squarify(sorted.map((g) => g.items.reduce((a, x) => a + x.size, 0)), box);
    const target = sorted.findIndex((g) => g.name === open);
    // Opening a group moves a camera onto it: the others slide off the edges.
    const cam = target < 0 ? box : flat[target];
    sorted.forEach((g, i) => {
      const r = flat[i];
      const zoomed = { x: ((r.x - cam.x) / cam.w) * box.w, y: ((r.y - cam.y) / cam.h) * box.h, w: (r.w / cam.w) * box.w, h: (r.h / cam.h) * box.h };
      const outer = inset(zoomed, 3);
      goals.set(g.name, outer);
      const inner = { x: outer.x, y: outer.y + HEAD, w: outer.w, h: Math.max(4, outer.h - HEAD) };
      const names = order.get(g.name) ?? [];
      const items = [...g.items].sort((a, b) => rank(names, a.name) - rank(names, b.name));
      squarify(items.map((x) => x.size), inner).forEach((t, k) => goals.set(`${g.name}/${items[k].name}`, inset(t, 1.5)));
    });
    return goals;
  }, [shown, open, order, groupOrder]);

  React.useEffect(() => {
    const el = frame.current!;
    const nodes = [...el.querySelectorAll<HTMLElement>("[data-tile]")];
    let goals = plan();
    // Read once: measuring while tiles are being moved would lay the page out again for each one.
    let wide = el.clientWidth, tall = el.clientHeight;
    const place = (jump: boolean, dt: number) => {
      let moving = false;
      for (const node of nodes) {
        const id = node.dataset.tile!;
        const goal = goals.get(id);
        if (!goal) continue;
        const now = tiles.current.get(id) ?? { ...goal };
        for (const k of ["x", "y", "w", "h"] as const) {
          now[k] = jump ? goal[k] : damp(now[k], goal[k], 7, dt);
          if (Math.abs(now[k] - goal[k]) < 0.2) now[k] = goal[k];
          else moving = true;
        }
        tiles.current.set(id, now);
        node.style.translate = `${now.x.toFixed(1)}px ${now.y.toFixed(1)}px`;
        node.style.width = `${now.w.toFixed(1)}px`;
        node.style.height = `${now.h.toFixed(1)}px`;
        const off = now.x > wide || now.y > tall || now.x + now.w < 0 || now.y + now.h < 0;
        node.style.visibility = off ? "hidden" : "visible";
        if (node.dataset.name) {
          const letters = node.dataset.name.length;
          const size = Math.min(now.w / (letters * 0.64 + 0.6), now.h * 0.3, 44);
          node.style.fontSize = `${clamp(size, 11, 44).toFixed(1)}px`;
          node.dataset.room = size < 10 ? "none" : now.h < size * 3.1 || now.w < 52 ? "name" : now.h > 108 && now.w > 88 ? "all" : "both";
        }
      }
      return moving;
    };
    const loop = createLoop((dt) => place(false, dt));
    place(reduced || tiles.current.size === 0, 0);
    if (!reduced) loop.start();
    // Tiles whose number changed flash.
    for (const node of nodes) {
      const change = Number(node.dataset.change);
      const id = node.dataset.tile!;
      if (node.dataset.change === undefined) continue;
      const before = seen.current.get(id);
      seen.current.set(id, change);
      if (before === undefined || before === change || reduced) continue;
      node.querySelector("[data-flash]")?.animate([{ opacity: 0.3 }, { opacity: 0 }], { duration: 900, easing: "ease-out" });
    }
    const sized = new ResizeObserver(() => {
      // It also reports once on starting; jumping then would cut the movement short.
      if (el.clientWidth === wide && el.clientHeight === tall) return;
      goals = plan();
      [wide, tall] = [el.clientWidth, el.clientHeight];
      place(true, 0);
    });
    sized.observe(el);
    return () => {
      loop.stop();
      sized.disconnect();
    };
  }, [plan, reduced]);

  usePointer(frame, ({ x, y, active }) => {
    if (board.current) board.current.style.transform = `rotateX(${((0.5 - y) * 7 * active).toFixed(2)}deg) rotateY(${((x - 0.5) * 7 * active).toFixed(2)}deg)`;
  });

  const paint = (change: number) => {
    const strength = Math.min(1, Math.abs(change) / range) ** 0.8;
    return `color-mix(in oklab, var(${change >= 0 ? "--success" : "--danger"}) ${Math.round(strength * 38)}%, var(--surface-2))`;
  };
  const sign = (change: number) => `${change > 0 ? "+" : change < 0 ? "−" : ""}${Math.abs(change).toFixed(1)}%`;
  const write = (n: number) => `${prefix}${Math.round(n).toLocaleString("en-US")}${suffix}`;
  const Icon = paused ? Play : Pause;

  return (
    <section aria-label={title} className={cn("@container w-full max-w-4xl text-foreground", className)}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
        <div className="flex items-center gap-3 text-xs text-muted tabular-nums">
          <span>−{range}%</span>
          <span aria-hidden className="flex gap-0.5">
            {[-1, -0.6, -0.25, 0, 0.25, 0.6, 1].map((s) => (
              <span key={s} className="h-3 w-5 rounded-[3px]" style={{ background: paint(s * range) }} />
            ))}
          </span>
          <span>+{range}%</span>
          {!reduced && (
            <button
              type="button"
              aria-label={paused ? "Resume updates" : "Pause updates"}
              onClick={() => {
                setHeld(groups);
                setPaused(!paused);
              }}
              className="grid size-8 cursor-pointer place-items-center rounded-control border border-border bg-surface text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
            >
              <Icon aria-hidden className="size-3.5" />
            </button>
          )}
        </div>
      </header>
      <div
        ref={frame}
        className="mt-3 aspect-[3/5] w-full perspective-[1400px] @lg:aspect-square @2xl:aspect-[16/10]"
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(null);
        }}
      >
        <div ref={board} className="relative size-full overflow-clip rounded-ui">
          {shown.map((g) => {
            const opened = open === g.name;
            const total = g.items.reduce((a, x) => a + x.size, 0);
            const Grow = opened ? Minimize2 : Maximize2;
            return (
              <div key={g.name} role="group" aria-label={g.name} inert={open !== null && !opened}>
                <div data-tile={g.name} className="absolute top-0 left-0">
                  <button
                    type="button"
                    aria-expanded={opened}
                    onClick={() => setOpen(opened ? null : g.name)}
                    className="group flex w-full cursor-pointer items-center gap-2 rounded-control px-1.5 text-left text-xs font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                    style={{ height: HEAD - 2 }}
                  >
                    <span className="truncate">{g.name}</span>
                    <span className="truncate text-muted tabular-nums">{write(total)}</span>
                    <Grow aria-hidden className="ml-auto size-3 shrink-0 text-muted transition-colors group-hover:text-foreground motion-reduce:transition-none" />
                  </button>
                </div>
                {g.items.map((x) => (
                  <div
                    key={x.name}
                    data-tile={`${g.name}/${x.name}`}
                    data-name={x.name}
                    data-change={x.change}
                    title={`${x.name}: ${write(x.size)}, ${sign(x.change)}`}
                    className="group/tile absolute top-0 left-0 overflow-hidden rounded-[calc(var(--radius)*0.35)] transition-[background-color,scale,box-shadow] duration-500 hover:z-10 hover:scale-[1.025] hover:shadow-ui hover:duration-150 motion-reduce:transition-none"
                    style={{ background: paint(x.change) }}
                  >
                    <span data-flash aria-hidden className={cn("absolute inset-0 opacity-0", x.change >= 0 ? "bg-success" : "bg-danger")} />
                    {x.trend && x.trend.length > 1 && (
                      <svg
                        aria-hidden
                        viewBox="0 0 100 30"
                        preserveAspectRatio="none"
                        className={cn("absolute inset-x-0 bottom-0 h-1/3 w-full opacity-0 transition-opacity group-data-[room=all]/tile:opacity-100 motion-reduce:transition-none", x.change >= 0 ? "text-success" : "text-danger")}
                      >
                        <path d={`${trendPath(x.trend)}V32H0Z`} fill="currentColor" opacity="0.14" />
                        <path d={trendPath(x.trend)} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                      </svg>
                    )}
                    <span className="absolute inset-x-0 top-0 flex h-full flex-col items-center justify-center px-1 text-center leading-[1.12] group-data-[room=all]/tile:h-2/3">
                      <span className="max-w-full truncate font-semibold tracking-tight group-data-[room=none]/tile:sr-only">{x.name}</span>
                      <span className="mt-[0.15em] text-[max(11px,0.52em)] font-medium tabular-nums group-data-[room=name]/tile:sr-only group-data-[room=none]/tile:sr-only">{sign(x.change)}</span>
                      <span className="sr-only">{write(x.size)}</span>
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function trendPath(values: number[]) {
  const low = Math.min(...values), high = Math.max(...values);
  return values.map((v, i) => `${i ? "L" : "M"}${((i / (values.length - 1)) * 100).toFixed(1)} ${(25 - ((v - low) / (high - low || 1)) * 21).toFixed(1)}`).join("");
}
