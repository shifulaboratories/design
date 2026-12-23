"use client";
/**
 * ContextTank: what a model is holding in mind, as slabs stacked in a glass tank. Pull one out, squash one to a summary, or drop a file in and watch it land.
 *
 * Use when: people need to see what fills a model's context window, and make room in it.
 *
 * Usage:
 * ```tsx
 * <ContextTank
 *   limit={200_000}
 *   items={[
 *     { id: "rules", name: "Instructions", tokens: 12_000, locked: true },
 *     { id: "chat", name: "This chat", tokens: 64_000, squashed: 9_000 },
 *   ]}
 *   shelf={[{ id: "pdf", name: "Contract.pdf", tokens: 38_000 }]}
 *   onChange={(items) => save(items)}
 * />
 * ```
 */
import * as React from "react";
import { ArrowDownToLine, FoldVertical, Lock, Plus, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, useDragSpin } from "@/lib/motion";

export type ContextItem = {
  id: string;
  name: string;
  tokens: number;
  /** Size once summarised. Shows the squash button. */
  squashed?: number;
  /** Can't be taken out, like system instructions. */
  locked?: boolean;
};

export type ContextTankProps = {
  /** What is in the window to begin with, first in at the bottom. */
  items: ContextItem[];
  /** The most tokens the model can hold. */
  limit: number;
  /** Things that could be added. */
  shelf?: ContextItem[];
  onChange?: (items: ContextItem[]) => void;
  className?: string;
};

type Slab = ContextItem & { /** Degrees round the colour wheel from the accent. */ hue: number; leaving?: boolean; isFlat?: boolean };

const TALL = 340;
const WIDE = 220;
const DEEP = 150;

const short = (tokens: number) => (tokens >= 1000 ? `${(tokens / 1000).toFixed(tokens < 10_000 ? 1 : 0).replace(/\.0$/, "")}k` : String(tokens));
const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ContextTank({ items, limit, shelf = [], onChange, className }: ContextTankProps) {
  const [slabs, setSlabs] = React.useState<Slab[]>(() => items.map((item, i) => ({ ...item, hue: i * 68 })));
  const added = React.useRef(items.length);
  const [picked, setPicked] = React.useState<string | null>(null);
  const tank = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  useDragSpin(stage, ({ x, y }) => {
    if (tank.current) tank.current.style.transform = `rotateX(${clamp(-20 + x, -50, 0)}deg) rotateY(${y}deg)`;
  }, { initial: -32, tip: 25, sensitivity: 0.4 });

  const inside = slabs.filter((s) => !s.leaving);
  const used = inside.reduce((sum, s) => sum + s.tokens, 0);
  const share = used / limit;
  const tight = share > 0.85;

  const commit = (next: Slab[]) => {
    setSlabs(next);
    onChange?.(next.filter((s) => !s.leaving).map((s) => ({ id: s.id, name: s.name, tokens: s.tokens, squashed: s.squashed, locked: s.locked })));
  };
  /** Everything gets a small knock when something lands. */
  const knock = (delay: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    tank.current?.animate([{ translate: "0 0" }, { translate: "0 5px", offset: 0.25 }, { translate: "0 -2px", offset: 0.6 }, { translate: "0 0" }], { duration: 320, delay, easing: "ease-out" });
  };
  const add = (item: ContextItem) => {
    if (used + item.tokens > limit) return;
    commit([...slabs.filter((s) => s.id !== item.id), { ...item, hue: added.current++ * 68 }]);
    setPicked(null);
    knock(360);
  };
  const takeOut = (id: string) => {
    commit(slabs.map((s) => (s.id === id ? { ...s, leaving: true } : s)));
    setPicked(null);
    knock(420);
    setTimeout(() => setSlabs((all) => all.filter((s) => !(s.id === id && s.leaving))), 650);
  };
  const squash = (id: string) => {
    commit(slabs.map((s) => (s.id === id && s.squashed ? { ...s, tokens: s.squashed, squashed: undefined, isFlat: true } : s)));
    setPicked(null);
    knock(260);
  };

  const heights = slabs.map((s) => Math.max(7, (s.tokens / limit) * TALL));
  const floors = slabs.map((_, i) => slabs.reduce((sum, s, k) => (k < i && !s.leaving ? sum + heights[k] : sum), 0));

  return (
    <section aria-label="Context window" className={cn("@container w-full max-w-3xl text-foreground", className)}>
      <div className="grid items-center gap-x-8 gap-y-4 @xl:grid-cols-[minmax(0,1fr)_17rem]">
        <div ref={stage} className="relative mx-auto h-120 w-full max-w-sm cursor-grab touch-pan-y overflow-clip select-none active:cursor-grabbing" style={{ perspective: "1300px" }}>
          <div
            ref={tank}
            className="absolute top-[4.4rem] left-1/2 transform-3d"
            style={{ width: WIDE, height: TALL, marginLeft: -WIDE / 2, transform: "rotateX(-20deg) rotateY(-32deg)" }}
          >
            {/* The shadow it stands in, the base and the far walls. */}
            <i aria-hidden className="absolute left-1/2 block" style={{ width: WIDE * 1.7, height: DEEP * 2.1, top: TALL, marginLeft: -WIDE * 0.85, marginTop: -DEEP * 1.05, transform: "translateY(16px) rotateX(90deg)", background: "radial-gradient(closest-side, color-mix(in oklab, var(--foreground) 22%, transparent), transparent)" }} />
            <Box wide={WIDE + 20} tall={12} deep={DEEP + 20} style={{ left: -10, top: TALL }} className="sd-tank-base" />
            <i aria-hidden className="sd-tank-wall absolute inset-0 block" style={{ transform: `translateZ(${-DEEP / 2 - 4}px)` }} />

            {slabs.map((s, i) => {
              const out = picked === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={out}
                  disabled={s.leaving}
                  onClick={() => setPicked(out ? null : s.id)}
                  className={cn("sd-tank-slab group/slab absolute bottom-0 left-0 block cursor-pointer text-left outline-none transform-3d", s.leaving && "sd-tank-leaving", s.isFlat && "sd-tank-flat")}
                  style={{ width: WIDE, height: heights[i], transform: `translateY(${-floors[i]}px) translateZ(${out ? 78 : 0}px) translateX(${out ? -14 : 0}px)`, "--hue": s.hue, animationDelay: `${i * 90}ms` } as React.CSSProperties}
                >
                  <span className="sr-only">{`${s.name}, ${short(s.tokens)} tokens`}</span>
                  <Box wide={WIDE} tall={heights[i]} deep={DEEP} className="sd-tank-side">
                    {heights[i] >= 19 && (
                      <span aria-hidden className="flex h-full items-center justify-between gap-2 px-3 text-xs font-semibold whitespace-nowrap">
                        <span className="truncate">{s.name}</span>
                        <span className="font-medium tabular-nums">{short(s.tokens)}</span>
                      </span>
                    )}
                  </Box>
                </button>
              );
            })}

            {/* Near glass, with the level marks and a sheen. */}
            <i aria-hidden className="sd-tank-glass pointer-events-none absolute inset-0 block" style={{ transform: `translateZ(${DEEP / 2 + 4}px)` }} />
            <i aria-hidden className="sd-tank-wall pointer-events-none absolute top-0 block h-full" style={{ width: DEEP + 8, left: (WIDE - DEEP - 8) / 2, transform: `rotateY(90deg) translateZ(${WIDE / 2 + 4}px)` }} />
            <i aria-hidden className="sd-tank-wall pointer-events-none absolute top-0 block h-full" style={{ width: DEEP + 8, left: (WIDE - DEEP - 8) / 2, transform: `rotateY(-90deg) translateZ(${WIDE / 2 + 4}px)` }} />
            <i aria-hidden className={cn("pointer-events-none absolute left-1/2 block border-2 transition-colors motion-reduce:transition-none duration-500", tight ? "border-warning" : "border-foreground/40")} style={{ width: WIDE + 10, height: DEEP + 10, top: -(DEEP + 10) / 2, marginLeft: -(WIDE + 10) / 2, transform: "rotateX(90deg)", borderRadius: 4 }} />
          </div>
        </div>

        <div className="min-w-0">
          <p className="flex items-baseline gap-2">
            <span className="display text-4xl tabular-nums">{short(used)}</span>
            <span className="text-muted">of {short(limit)} tokens</span>
          </p>
          <p role="status" className="mt-1 flex min-h-6 items-center gap-1.5 text-sm text-muted">
            {tight && <TriangleAlert aria-hidden className="size-4 shrink-0 text-warning" />}
            {tight ? "Nearly full. Squash the chat or take something out." : `Room for ${short(limit - used)} more.`}
          </p>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {[...inside].reverse().map((s) => (
              <li key={s.id} className={cn("flex h-11 items-center gap-2 text-sm transition-colors motion-reduce:transition-none", picked === s.id && "bg-surface-2")}>
                <button type="button" aria-pressed={picked === s.id} onClick={() => setPicked(picked === s.id ? null : s.id)} className={cn("flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-control px-1.5 text-left hover:text-accent", ring)}>
                  <span className="min-w-0 truncate font-medium">{s.name}</span>
                  <span className="ml-auto text-muted tabular-nums">{short(s.tokens)}</span>
                </button>
                <span className="flex w-18 shrink-0 justify-end gap-1">
                  {s.locked && <Lock aria-label="Always kept" className="mr-2.5 size-3.5 text-muted" />}
                  {s.squashed && <IconButton label={`Squash ${s.name} to ${short(s.squashed)}`} onClick={() => squash(s.id)}><FoldVertical aria-hidden className="size-4" /></IconButton>}
                  {!s.locked && <IconButton label={`Take out ${s.name}`} onClick={() => takeOut(s.id)}><ArrowDownToLine aria-hidden className="size-4 -rotate-90" /></IconButton>}
                </span>
              </li>
            ))}
          </ul>
          {shelf.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {shelf.map((item) => {
                const present = inside.some((s) => s.id === item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={present || used + item.tokens > limit}
                    onClick={() => add(item)}
                    className={cn("inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-sm font-medium transition-colors motion-reduce:transition-none hover:border-accent disabled:cursor-default disabled:border-dashed disabled:text-muted", ring)}
                  >
                    <Plus aria-hidden className="size-3.5" />
                    {item.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <style href="sd-context-tank" precedence="default">{`
        .sd-tank-slab { --slab: var(--accent); transition: transform .6s linear(0, .02 6%, .09 13%, .37 27%, .85 41%, 1 46%, .95 52%, .93 57%, .95 63%, 1 71%, .985 78%, 1 88%, 1), height .4s cubic-bezier(.6,0,.2,1) }
        @supports (color: oklch(from red l c h)) { .sd-tank-slab { --slab: oklch(from var(--accent) l calc(c * .72) calc(h + var(--hue))) } }
        .sd-tank-side > * { backface-visibility: hidden; transition: height .4s cubic-bezier(.6,0,.2,1), background-color .2s; background: color-mix(in oklab, var(--slab) var(--tint, 34%), var(--surface)); border: 1px solid color-mix(in oklab, var(--slab) 70%, var(--surface)); opacity: var(--solid, 1) }
        .sd-tank-side > [data-face=top] { --tint: 18% }
        .sd-tank-side > [data-face=side] { --tint: 52% }
        .sd-tank-slab:hover .sd-tank-side > [data-face=front], .sd-tank-slab[aria-pressed=true] .sd-tank-side > [data-face=front] { --tint: 24% }
        .sd-tank-slab:focus-visible .sd-tank-side > [data-face=front] { outline: 2px solid var(--foreground); outline-offset: -4px }
        .sd-tank-base > * { background: color-mix(in oklab, var(--foreground) 82%, var(--background)) }
        .sd-tank-base > [data-face=side] { background: color-mix(in oklab, var(--foreground) 62%, var(--background)) }
        .sd-tank-wall, .sd-tank-glass { border: 1px solid color-mix(in oklab, var(--foreground) 26%, transparent) }
        .sd-tank-glass { background:
          linear-gradient(112deg, transparent 12%, color-mix(in oklab, var(--background) 34%, transparent) 13% 21%, transparent 22% 25%, color-mix(in oklab, var(--background) 22%, transparent) 26% 28%, transparent 29%),
          repeating-linear-gradient(0deg, color-mix(in oklab, var(--foreground) 45%, transparent) 0 1px, transparent 1px 25%) 100% 0 / 12px 100% no-repeat }
        @keyframes sd-tank-drop { from { transform: translateY(-460px); --solid: 0 } }
        @keyframes sd-tank-out { 40% { transform: translateY(var(--y, 0)) translateZ(150px) } to { transform: translate3d(-80px, 260px, 320px) rotateZ(-24deg); --solid: 0 } }
        .sd-tank-slab { animation: sd-tank-drop .75s linear(0, .02 6%, .09 13%, .37 27%, .85 41%, 1 46%, .95 52%, .93 57%, .95 63%, 1 71%, .985 78%, 1 88%, 1) backwards }
        .sd-tank-leaving { animation: sd-tank-out .6s cubic-bezier(.5,0,.8,.6) forwards; animation-delay: 0s !important; pointer-events: none }
        @media (prefers-reduced-motion: reduce) {
          .sd-tank-slab, .sd-tank-side > * { transition: none; animation: none }
          .sd-tank-leaving { display: none }
        }
      `}</style>
    </section>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={cn("grid size-8 cursor-pointer place-items-center rounded-control text-muted transition-colors motion-reduce:transition-none hover:bg-surface-2 hover:text-foreground", ring)}>
      {children}
    </button>
  );
}

/** Five faces of a box: the underside is never seen. */
function Box({ wide, tall, deep, className, style, children }: { wide: number; tall: number; deep: number; className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  const side = { width: deep, height: tall, left: (wide - deep) / 2, top: 0 };
  return (
    <span className={cn("absolute block transform-3d", className)} style={{ left: 0, top: 0, width: wide, height: tall, ...style }}>
      <span data-face="front" className="absolute inset-x-0 top-0 block" style={{ height: tall, transform: `translateZ(${deep / 2}px)` }}>{children}</span>
      <span data-face="back" aria-hidden className="absolute inset-x-0 top-0 block" style={{ height: tall, transform: `rotateY(180deg) translateZ(${deep / 2}px)` }} />
      <span data-face="side" aria-hidden className="absolute block" style={{ ...side, transform: `rotateY(90deg) translateZ(${wide / 2}px)` }} />
      <span data-face="side" aria-hidden className="absolute block" style={{ ...side, transform: `rotateY(-90deg) translateZ(${wide / 2}px)` }} />
      <span data-face="top" aria-hidden className="absolute inset-x-0 block" style={{ height: deep, top: -deep / 2, transform: "rotateX(90deg)" }} />
    </span>
  );
}
