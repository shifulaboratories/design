"use client";
/**
 * DotCrowd: one dot per customer. Change the question and the whole crowd runs to its new groups.
 *
 * Use when: a report or landing page breaks the same 200 to 3,000 people, orders or accounts down in several ways.
 *
 * Usage:
 * ```tsx
 * <DotCrowd
 *   title="Where do people cancel?"
 *   items={[{ plan: "Free", size: "1 to 10", left: true }, { plan: "Pro", size: "11 to 50" }]}
 *   views={[
 *     { label: "Everyone" },
 *     { label: "By plan", by: "plan" },
 *     { label: "By team size", by: "size", as: "columns", order: ["1 to 10", "11 to 50"] },
 *   ]}
 *   highlight={{ by: "left", label: "cancelled" }}
 *   noun="customers"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, seeded, type SceneSetup } from "@/lib/scene";

export type CrowdItem = Record<string, string | boolean | undefined>;

export type CrowdView = {
  label: string;
  /** The field to group by. Leave out to show everyone together. */
  by?: string;
  /** Round huddles, or stacks side by side for groups with an order, like sizes or months. */
  as?: "huddles" | "columns";
  /** Order of the groups. By default the biggest comes first. */
  order?: string[];
};

export type DotCrowdProps = {
  title: string;
  /** One entry per dot. */
  items: CrowdItem[];
  /** The questions people can ask, in order. The first shows at the start. */
  views: CrowdView[];
  /** Dots to pick out in the accent colour: those where the field `by` is true. */
  highlight?: { by: string; label: string };
  /** What a dot is, like "customers". */
  noun?: string;
  className?: string;
};

type Group = { name: string; members: number[]; marked: number };
type Dot = { x: number; y: number; vx: number; vy: number; tx: number; ty: number; wait: number; mark: boolean; luck: number };

const LABEL = 46;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function groupItems(items: CrowdItem[], view: CrowdView, mark: string | undefined, noun: string): Group[] {
  const groups = new Map<string, Group>((view.by ? view.order ?? [] : []).map((name) => [name, { name, members: [], marked: 0 }]));
  items.forEach((item, i) => {
    const name = view.by ? String(item[view.by] ?? "Other") : `All ${noun}`;
    if (!groups.has(name)) groups.set(name, { name, members: [], marked: 0 });
    const group = groups.get(name)!;
    // Picked-out dots come first, so they gather in the middle or at the bottom.
    if (mark && item[mark]) group.members.splice(group.marked++, 0, i);
    else group.members.push(i);
  });
  const list = [...groups.values()].filter((g) => g.members.length);
  return view.order || view.as === "columns" ? list : list.sort((a, b) => b.members.length - a.members.length);
}

/** Finds the largest spacing that fits, then gives every dot its place. */
function arrange(groups: Group[], columns: boolean, width: number, height: number) {
  const most = Math.max(...groups.map((g) => g.members.length));
  const places: { dot: number; x: number; y: number }[] = [];
  const labels: { x: number; y: number; width: number }[] = [];
  const count = groups.length;
  if (columns) {
    const cell = width / count, tall = height - LABEL - 4;
    let across = 1, gap = 0;
    for (let m = 1; m <= 40; m++) {
      const s = Math.min((cell * 0.8) / m, tall / Math.ceil(most / m), 15);
      if (s > gap) [across, gap] = [m, s];
    }
    groups.forEach((g, i) => {
      const middle = cell * (i + 0.5);
      g.members.forEach((dot, k) => places.push({ dot, x: middle + ((k % across) - (across - 1) / 2) * gap, y: tall - (Math.floor(k / across) + 0.5) * gap }));
      labels.push({ x: middle, y: tall + 8, width: cell - 6 });
    });
    return { places, labels, gap };
  }
  let wide = 1, gap = 0;
  for (let c = 1; c <= count; c++) {
    const room = Math.min(width / c, height / Math.ceil(count / c) - LABEL) / 2 - 5;
    const s = Math.min(room / (0.56 * Math.sqrt(most)), 15);
    if (s > gap) [wide, gap] = [c, s];
  }
  const lines = Math.ceil(count / wide), cell = height / lines;
  groups.forEach((g, i) => {
    const line = Math.floor(i / wide);
    const inLine = line === lines - 1 ? count - line * wide : wide;
    const x = (width / inLine) * ((i % wide) + 0.5);
    const y = cell * line + (cell - LABEL) / 2;
    g.members.forEach((dot, k) => {
      const r = 0.56 * gap * Math.sqrt(k + 0.5);
      places.push({ dot, x: x + Math.cos(k * GOLDEN) * r, y: y + Math.sin(k * GOLDEN) * r });
    });
    labels.push({ x, y: y + 0.56 * gap * Math.sqrt(g.members.length) + 10, width: width / inLine - 8 });
  });
  return { places, labels, gap };
}

function createCrowd() {
  let groups: Group[] = [];
  let columns = false;
  let marks: boolean[] = [];
  let stale = true;
  let redraw = () => {};

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const random = seeded(7);
    let dots: Dot[] = [];
    let size = "";
    let gap = 8;
    let labels: ReturnType<typeof arrange>["labels"] = [];
    let since = 0;
    let shock = 0;

    return {
      press() {
        shock = 1;
      },
      draw(f) {
        begin2d(ctx, f);
        if (!groups.length) return;
        const now = `${f.width}x${f.height}`;
        if (stale || size !== now) {
          const resized = !stale;
          const opening = !dots.length;
          const plan = arrange(groups, columns, f.width, f.height);
          labels = plan.labels;
          if (dots.length !== marks.length)
            dots = marks.map((mark, i) => {
              const a = random() * Math.PI * 2, r = Math.sqrt(random()) * f.height * 0.75;
              return dots[i] ?? { x: f.width / 2 + Math.cos(a) * r, y: f.height / 2 + Math.sin(a) * r, vx: 0, vy: 0, tx: 0, ty: 0, wait: 0, mark, luck: random() };
            });
          marks.forEach((mark, i) => (dots[i].mark = mark));
          for (const p of plan.places) {
            const d = dots[p.dot];
            const dx = p.x - d.x, dy = p.y - d.y;
            d.tx = p.x;
            d.ty = p.y;
            // Dots leave one after another and swing out to one side, so the crowd streams instead of sliding.
            d.wait = resized ? 0 : d.luck * (opening ? 0.25 : 0.45);
            if (!resized && !f.still) {
              const swing = (d.luck - 0.25) * 2.4;
              d.vx += -dy * swing;
              d.vy += dx * swing;
            }
          }
          gap = plan.gap;
          size = now;
          if (!resized) since = 0;
          stale = false;
        }
        since += f.dt;

        const { accent, foreground, background } = f.colors;
        const plain = [new Path2D(), new Path2D(), new Path2D()];
        const picked = new Path2D();
        const reach = 74;
        const push = f.pointer.over * 5200;
        const drag = Math.exp(-9 * f.dt);
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          if (f.still) Object.assign(d, { x: d.tx, y: d.ty, vx: 0, vy: 0 });
          else if ((d.wait -= f.dt) <= 0) {
            const pull = 46 + d.luck * 34;
            d.vx = (d.vx + (d.tx - d.x) * pull * f.dt) * drag;
            d.vy = (d.vy + (d.ty - d.y) * pull * f.dt) * drag;
            const px = d.x - f.pointer.x, py = d.y - f.pointer.y;
            const away = Math.hypot(px, py) || 1;
            if (push > 40 && away < reach) {
              const force = (1 - away / reach) ** 1.5 * push * f.dt;
              d.vx += (px / away) * force;
              d.vy += (py / away) * force;
            }
            if (shock) {
              const force = (900 * (0.5 + d.luck)) / (1 + away / 90);
              d.vx += (px / away) * force;
              d.vy += (py / away) * force;
            }
            d.x += d.vx * f.dt;
            d.y += d.vy * f.dt;
          }
          const hurry = Math.min(0.55, Math.hypot(d.vx, d.vy) / 1600);
          const r = gap * (0.36 + hurry * 0.12);
          const path = d.mark ? picked : plain[Math.floor(d.luck * 3)];
          path.moveTo(d.x + r, d.y);
          path.arc(d.x, d.y, r, 0, Math.PI * 2);
        }
        shock = 0;
        plain.forEach((path, i) => {
          ctx.fillStyle = mix(background, foreground, 0.24 + i * 0.09).css;
          ctx.fill(path);
        });
        ctx.fillStyle = accent.css;
        ctx.fill(picked);
        ctx.strokeStyle = alpha(accent, 0.18);
        ctx.lineWidth = gap * 0.5;
        ctx.stroke(picked);

        const shown = f.still ? 1 : clamp((since - 0.45) / 0.35);
        root.querySelectorAll<HTMLElement>("[data-group]").forEach((el, i) => {
          const spot = labels[i];
          if (!spot) return;
          el.style.width = `${spot.width.toFixed(1)}px`;
          el.style.transform = `translate(${(spot.x - spot.width / 2).toFixed(1)}px, ${(spot.y + (1 - shown) * 8).toFixed(1)}px)`;
          el.style.visibility = shown > 0.02 ? "visible" : "hidden";
          el.style.opacity = shown.toFixed(2);
        });
      },
    };
  };
  return {
    setup,
    set(next: Group[], stacked: boolean, picked: boolean[]) {
      groups = next;
      columns = stacked;
      marks = picked;
      stale = true;
      redraw();
    },
  };
}

export function DotCrowd({ title, items, views, highlight, noun = "people", className }: DotCrowdProps) {
  const [chosen, setChosen] = React.useState(0);
  const [crowd] = React.useState(createCrowd);
  const view = views[chosen] ?? views[0];
  const mark = highlight?.by;
  const groups = React.useMemo(() => groupItems(items, view, mark, noun), [items, view, mark, noun]);
  const stacked = view.as === "columns";
  React.useEffect(() => crowd.set(groups, stacked, items.map((item) => !!mark && !!item[mark])), [crowd, groups, stacked, items, mark]);
  const marked = groups.reduce((sum, g) => sum + g.marked, 0);
  const percent = (part: number, whole: number) => {
    const share = (part / Math.max(1, whole)) * 100;
    return `${share < 10 && share > 0 ? share.toFixed(1) : Math.round(share)}%`;
  };

  return (
    <figure className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <figcaption className="flex flex-wrap items-end justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-lg font-semibold tracking-tight">{title}</span>
          <span className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
            <span>{`One dot is one of ${items.length.toLocaleString("en-US")} ${noun}.`}</span>
            {highlight && (
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2 rounded-full bg-accent" />
                {`${percent(marked, items.length)} ${highlight.label}`}
              </span>
            )}
          </span>
        </span>
        <span role="group" aria-label="Group the dots" className="flex max-w-full flex-wrap gap-1 rounded-control border border-border bg-surface-2 p-1">
          {views.map((v, i) => (
            <button
              key={v.label}
              type="button"
              aria-pressed={i === chosen}
              onClick={() => setChosen(i)}
              className={cn(
                "h-8 cursor-pointer rounded-control px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none",
                i === chosen ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {v.label}
            </button>
          ))}
        </span>
      </figcaption>
      <Scene setup={crowd.setup} className="mt-4 aspect-[4/5] w-full @lg:aspect-[16/10]">
        <ul key={view.label} aria-label={view.label} className="pointer-events-none">
          {groups.map((g) => (
            <li key={g.name} data-group className="absolute top-0 left-0 text-center">
              <span className="block truncate text-sm leading-5 font-medium">{g.name}</span>
              <span className="block truncate text-xs text-muted tabular-nums">
                {g.members.length.toLocaleString("en-US")}
                {highlight && (
                  <>
                    <span className="sr-only">, {percent(g.marked, g.members.length)} {highlight.label}</span>
                    <span aria-hidden> · <span className="font-medium text-accent">{percent(g.marked, g.members.length)}</span></span>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Scene>
    </figure>
  );
}
