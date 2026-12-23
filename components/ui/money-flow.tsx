"use client";
/**
 * MoneyFlow: streams of light that run from where money comes in to where it goes. Point at one to follow it all the way.
 *
 * Use when: explaining how a total splits and joins, like revenue into costs, traffic into sign-ups or energy into uses.
 *
 * Usage:
 * ```tsx
 * <MoneyFlow
 *   title="Where the money goes"
 *   flows={[
 *     { from: "Subscriptions", to: "Revenue", value: 640 },
 *     { from: "Services", to: "Revenue", value: 210 },
 *     { from: "Revenue", to: "Payroll", value: 480 },
 *     { from: "Revenue", to: "Profit", value: 370 },
 *   ]}
 *   highlight="Profit"
 *   prefix="$"
 *   suffix="k"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, type SceneSetup } from "@/lib/scene";

export type Flow = { from: string; to: string; value: number };

export type MoneyFlowProps = {
  title: string;
  /** Each stream, from one name to another. Names become the blocks, in columns by how far they are from the start. */
  flows: Flow[];
  /** The block people should notice. It gets the accent colour. */
  highlight?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
};

type Block = { name: string; column: number; value: number; top: number; tall: number; ins: number[]; outs: number[] };
type Stream = Flow & { a: number; b: number; y0: number; y1: number; tall: number };

/** The share of each block's money that ends up in, or came out of, the named one. */
function shareOf(plan: { blocks: Block[]; streams: Stream[] }, name: string) {
  const { blocks, streams } = plan;
  const order = blocks.map((_, i) => i).sort((a, b) => blocks[b].column - blocks[a].column);
  const share: number[] = blocks.map((b) => (b.name === name ? 1 : 0));
  for (const i of order) {
    const out = blocks[i].outs.reduce((sum, s) => sum + streams[s].value, 0);
    if (!share[i] && out) share[i] = blocks[i].outs.reduce((sum, s) => sum + streams[s].value * share[streams[s].b], 0) / out;
  }
  return share;
}

/** Places blocks in columns and streams between them, in shares of the height. */
function layOut(flows: Flow[], gap: number) {
  const names = [...new Set(flows.flatMap((f) => [f.from, f.to]))];
  const blocks: Block[] = names.map((name) => ({ name, column: 0, value: 0, top: 0, tall: 0, ins: [], outs: [] }));
  const find = new Map(names.map((n, i) => [n, i]));
  const streams: Stream[] = flows.map((f) => ({ ...f, a: find.get(f.from)!, b: find.get(f.to)!, y0: 0, y1: 0, tall: 0 }));
  streams.forEach((s, i) => {
    blocks[s.a].outs.push(i);
    blocks[s.b].ins.push(i);
  });
  for (let pass = 0; pass < names.length; pass++) for (const s of streams) blocks[s.b].column = Math.min(names.length, Math.max(blocks[s.b].column, blocks[s.a].column + 1));
  const sum = (list: number[]) => list.reduce((t, i) => t + streams[i].value, 0);
  for (const b of blocks) b.value = Math.max(sum(b.ins), sum(b.outs));
  const last = Math.max(...blocks.map((b) => b.column), 1);
  const columns = Array.from({ length: last + 1 }, (_, c) => blocks.filter((b) => b.column === c));
  const scale = Math.min(...columns.map((list) => (1 - gap * (list.length - 1)) / (list.reduce((t, b) => t + b.value, 0) || 1)));
  for (const list of columns) {
    let y = (1 - list.reduce((t, b) => t + b.value * scale, 0) - gap * (list.length - 1)) / 2;
    for (const b of list) {
      b.top = y;
      b.tall = b.value * scale;
      y += b.tall + gap;
    }
  }
  // Streams leave and arrive in the order of the blocks at their other end, so they cross as little as possible.
  for (const b of blocks) {
    let y = b.top;
    for (const i of [...b.outs].sort((p, q) => blocks[streams[p].b].top - blocks[streams[q].b].top)) {
      streams[i].y0 = y;
      streams[i].tall = streams[i].value * scale;
      y += streams[i].tall;
    }
    y = b.top;
    for (const i of [...b.ins].sort((p, q) => blocks[streams[p].a].top - blocks[streams[q].a].top)) {
      streams[i].y1 = y;
      y += streams[i].value * scale;
    }
  }
  return { blocks, streams, last };
}

/** Everything upstream and downstream of a block. */
function trace(plan: ReturnType<typeof layOut>, name: string) {
  const start = plan.blocks.findIndex((b) => b.name === name);
  const streams = new Set<number>(), blocks = new Set<number>([start]);
  const walk = (at: number, down: boolean) => {
    for (const i of down ? plan.blocks[at].outs : plan.blocks[at].ins) {
      if (streams.has(i)) continue;
      streams.add(i);
      const next = down ? plan.streams[i].b : plan.streams[i].a;
      blocks.add(next);
      walk(next, down);
    }
  };
  if (start >= 0) {
    walk(start, true);
    walk(start, false);
  }
  return { streams, blocks };
}

const BLOCK = 10;

function createFlow() {
  let plan: ReturnType<typeof layOut> | null = null;
  let gold = "";
  let share: number[] = [];
  let traced: ReturnType<typeof trace> | null = null;
  let redraw = () => {};

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    let shine: number[] = [];
    let travel: number[] = [];
    let age = 0;
    return {
      draw(f) {
        begin2d(ctx, f);
        if (!plan) return;
        const { blocks, streams, last } = plan;
        const { accent, foreground, background, muted } = f.colors;
        age += f.dt;
        if (shine.length !== streams.length) {
          shine = streams.map(() => 0.5);
          travel = streams.map((_, i) => i * 37);
        }
        const top = 10, high = f.height - 20;
        const left = 0, right = f.width - BLOCK;
        const X = (c: number) => left + (c / last) * (right - left);
        const golden = blocks.findIndex((b) => b.name === gold);
        const open = f.still ? 1 : clamp(age / 1.6);

        streams.forEach((s, i) => {
          const on = traced ? traced.streams.has(i) : null;
          const want = on === null ? 0.5 : on ? 1 : 0.06;
          shine[i] = f.still ? want : damp(shine[i], want, 9, f.dt);
          travel[i] += f.dt * (26 + shine[i] * 74);
          const bright = shine[i];
          const hot = s.b === golden || s.a === golden;
          const x0 = X(blocks[s.a].column) + BLOCK + 2, x1 = X(blocks[s.b].column) - 2;
          const y0 = top + s.y0 * high, y1 = top + s.y1 * high, tall = Math.max(1, s.tall * high);
          const mid = (x0 + x1) / 2;
          // Streams pour in from the left when the chart first appears.
          const poured = clamp(open * (last + 0.6) - blocks[s.a].column);
          if (!poured) return;
          ctx.save();
          if (poured < 1) {
            ctx.beginPath();
            ctx.rect(x0, 0, (x1 - x0) * (1 - (1 - poured) ** 2), f.height);
            ctx.clip();
          }
          const tint = hot ? accent : muted;
          const g = ctx.createLinearGradient(x0, 0, x1, 0);
          g.addColorStop(0, alpha(tint, 0.06 + bright * 0.12));
          g.addColorStop(0.5, alpha(tint, 0.03 + bright * 0.08));
          g.addColorStop(1, alpha(tint, 0.06 + bright * (hot ? 0.3 : 0.16)));
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.bezierCurveTo(mid, y0, mid, y1, x1, y1);
          ctx.lineTo(x1, y1 + tall);
          ctx.bezierCurveTo(mid, y1 + tall, mid, y0 + tall, x0, y0 + tall);
          ctx.closePath();
          ctx.fillStyle = g;
          ctx.fill();

          // Lanes of light inside the stream. More money, more lanes.
          const lanes = Math.max(1, Math.round(tall / 5));
          ctx.lineCap = "round";
          for (let k = 0; k < lanes; k++) {
            const off = ((k + 0.5) / lanes) * tall;
            const seed = (i * 13 + k * 29) % 17;
            const dash = 14 + (seed % 5) * 9, rest = 40 + seed * 6;
            // Lanes that end in the highlighted block are lit from the very start.
            const lit = ((k + 0.5) * 0.618034) % 1 < share[s.b];
            ctx.beginPath();
            ctx.moveTo(x0, y0 + off);
            ctx.bezierCurveTo(mid, y0 + off, mid, y1 + off, x1, y1 + off);
            ctx.setLineDash([dash, rest]);
            ctx.lineDashOffset = -travel[i] * (0.75 + (seed % 4) * 0.16) - seed * 21;
            ctx.lineWidth = Math.min(lit ? 2.2 : 1.5, tall * 0.7);
            ctx.strokeStyle = alpha(lit ? accent : foreground, lit ? 0.4 + bright * 0.6 : 0.08 + bright * 0.3);
            if (bright < 0.12) ctx.globalAlpha = 0.25;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          ctx.setLineDash([]);
          ctx.restore();
        });

        blocks.forEach((b, i) => {
          const dim = traced && !traced.blocks.has(i);
          const x = X(b.column), y = top + b.top * high, tall = Math.max(3, b.tall * high);
          ctx.beginPath();
          ctx.roundRect(x, y, BLOCK, tall, 3);
          ctx.fillStyle = (i === golden ? accent : mix(background, foreground, dim ? 0.3 : 0.82)).css;
          ctx.fill();
        });
        root.querySelectorAll<HTMLElement>("[data-block]").forEach((el) => {
          const b = blocks.find((x) => x.name === el.dataset.block);
          if (!b) return;
          const end = b.column === last;
          // With little room, names in the middle columns sit on their block, clear of both neighbours.
          const tight = f.width < 560 && b.column > 0 && !end;
          const x = X(b.column) + (tight ? BLOCK / 2 : end ? -8 : BLOCK + 8);
          const y = clamp(top + (b.top + b.tall / 2) * high, el.offsetHeight / 2, f.height - el.offsetHeight / 2);
          el.style.maxWidth = `${((right - left) / last) * (f.width < 560 ? 0.86 : 0.62)}px`;
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${tight ? "-50%" : end ? "-100%" : "0"}, -50%)`;
          el.style.visibility = "visible";
        });
      },
    };
  };
  return {
    setup,
    set(next: ReturnType<typeof layOut>, name: string) {
      plan = next;
      gold = name;
      share = shareOf(next, name);
      redraw();
    },
    follow(name: string | null) {
      traced = plan && name ? trace(plan, name) : null;
      redraw();
    },
  };
}

export function MoneyFlow({ title, flows, highlight = "", prefix = "", suffix = "", className }: MoneyFlowProps) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const [pinned, setPinned] = React.useState<string | null>(null);
  const [chart] = React.useState(createFlow);
  const plan = React.useMemo(() => layOut(flows, 0.07), [flows]);
  React.useEffect(() => chart.set(plan, highlight), [chart, plan, highlight]);
  const active = picked ?? pinned;
  React.useEffect(() => chart.follow(active), [chart, active, plan]);
  const write = (n: number) => `${prefix}${n.toLocaleString("en-US")}${suffix}`;
  const total = plan.blocks.filter((b) => !b.ins.length).reduce((sum, b) => sum + b.value, 0) || 1;
  const block = plan.blocks.find((b) => b.name === active);

  return (
    <figure className={cn("@container w-full max-w-4xl text-foreground", className)}>
      <figcaption>
        <span className="block text-lg font-semibold tracking-tight">{title}</span>
        <span aria-live="polite" className="block text-sm text-muted tabular-nums">
          {block ? `${block.name}: ${write(block.value)}, ${Math.round((block.value / total) * 100)}% of the total` : `${write(total)} in total. Pick a name to follow it.`}
        </span>
      </figcaption>
      <Scene setup={chart.setup} className="mt-4 aspect-[3/4] w-full @lg:aspect-[4/3] @2xl:aspect-[16/9]">
        <ul>
          {plan.blocks.map((b) => (
            <li key={b.name} data-block={b.name} className={cn("invisible absolute top-0 left-0 w-max", active === b.name && "z-10")}>
              <button
                type="button"
                aria-pressed={pinned === b.name}
                onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(b.name)}
                onPointerLeave={() => setPicked(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPicked(b.name)}
                onBlur={() => setPicked(null)}
                onClick={() => setPinned(pinned === b.name ? null : b.name)}
                className={cn(
                  "block max-w-full cursor-pointer rounded-[calc(var(--radius)*0.4)] border px-1.5 py-1 text-left text-[11px] leading-tight shadow-ui transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none @lg:px-2 @lg:text-[13px]",
                  active === b.name ? "border-foreground bg-foreground text-background" : "border-border bg-surface hover:border-foreground",
                )}
              >
                <span className="block font-medium wrap-break-word">{b.name}</span>
                <span className="block tabular-nums">{write(b.value)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Scene>
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {flows.map((x) => (
              <tr key={`${x.from}>${x.to}`}>
                <td>{x.from}</td>
                <td>{x.to}</td>
                <td>{write(x.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
