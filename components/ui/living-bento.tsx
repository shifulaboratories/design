"use client";
/**
 * LivingBento: a grid of feature tiles that each run their own small animation, with a glow that follows the cursor from tile to tile.
 *
 * Use when: a product page has four to eight features and each deserves a picture that shows it working.
 *
 * Usage:
 * ```tsx
 * <LivingBento
 *   tiles={[
 *     { title: "Live numbers", description: "Updated as they happen.", visual: <BentoSignal />, wide: true },
 *     { title: "Sorted for you", description: "Urgent rises to the top.", visual: <BentoStack items={["Refund", "Demo call", "Invoice"]} /> },
 *     { title: "Keyboard first", description: "Your hands stay put.", visual: <BentoKeys keys={["⌘", "K"]} /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, damp, useFrame, useInView, useReducedMotion } from "@/lib/motion";

export type BentoTile = {
  title: string;
  description?: string;
  /** One of the visuals below, or your own. Treated as a picture. */
  visual: React.ReactNode;
  /** Two columns across. */
  wide?: boolean;
  /** Two rows down. */
  tall?: boolean;
};

export type LivingBentoProps = { tiles: BentoTile[]; className?: string };

/** Whether the visuals should run: on screen, not paused and motion allowed. */
const Running = React.createContext(true);

/** Moves on by one every `seconds` while the grid is running. */
function useBeat(seconds: number, start = 0) {
  const running = React.useContext(Running);
  const [beat, setBeat] = React.useState(start);
  React.useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setBeat((b) => b + 1), seconds * 1000);
    return () => clearInterval(timer);
  }, [running, seconds]);
  return beat;
}

export function LivingBento({ tiles, className }: LivingBentoProps) {
  const grid = React.useRef<HTMLUListElement>(null);
  const seen = useInView(grid);
  const reduced = useReducedMotion();
  const [paused, setPaused] = React.useState(false);
  const running = seen && !paused && !reduced;

  return (
    <div className={cn("@container w-full max-w-5xl text-foreground", className)}>
      <style href="sd-living-bento" precedence="default">{`
        @keyframes sd-bento-float { 50% { transform: translateY(-6px) rotate(1.2deg); } }
        @keyframes sd-bento-ring { from { transform: scale(0.4); opacity: 0.9; } to { transform: scale(1); opacity: 0; } }
        @keyframes sd-bento-run { from { stroke-dashoffset: 100; } to { stroke-dashoffset: -30; } }
        .sd-bento[data-running="false"] * { animation-play-state: paused !important; }
        @media (prefers-reduced-motion: reduce) { .sd-bento * { animation: none !important; transition: none !important; } }
      `}</style>
      <Running value={running}>
        <ul
          ref={grid}
          data-running={running}
          onPointerMove={(e) => {
            for (const tile of grid.current!.children as unknown as HTMLElement[]) {
              const box = tile.getBoundingClientRect();
              tile.style.setProperty("--x", `${e.clientX - box.left}px`);
              tile.style.setProperty("--y", `${e.clientY - box.top}px`);
            }
          }}
          className="sd-bento group/bento grid auto-rows-[17rem] gap-3 @xl:grid-cols-2 @4xl:grid-cols-3"
        >
          {tiles.map((tile) => (
            <li
              key={tile.title}
              className={cn(
                "group/tile relative isolate flex flex-col overflow-hidden rounded-ui border border-border bg-surface shadow-ui",
                // One light shared by the whole grid: it shines through each tile's edge and face.
                "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(420px_circle_at_var(--x,50%)_var(--y,50%),color-mix(in_oklab,var(--accent)_16%,transparent),transparent_70%)] before:opacity-0 before:transition-opacity before:duration-500 group-hover/bento:before:opacity-100",
                "after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:p-px after:opacity-0 after:transition-opacity after:duration-500 group-hover/bento:after:opacity-100 after:bg-[radial-gradient(260px_circle_at_var(--x,50%)_var(--y,50%),var(--accent),transparent_70%)] after:mask-exclude after:[mask-image:linear-gradient(#000,#000),linear-gradient(#000,#000)] after:[mask-clip:content-box,border-box]",
                tile.wide && "@xl:col-span-2",
                tile.tall && "row-span-2",
              )}
            >
              <div aria-hidden inert className="relative min-h-0 flex-1 overflow-hidden">{tile.visual}</div>
              <div className="px-5 pb-5">
                <h3 className="font-semibold tracking-tight">{tile.title}</h3>
                {tile.description && <p className="mt-0.5 text-sm text-muted">{tile.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      </Running>
      {!reduced && (
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          className="mt-3 ml-auto flex h-9 cursor-pointer items-center gap-2 rounded-control border border-border bg-surface px-3 text-sm font-medium transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
          {paused ? "Play" : "Pause"}
        </button>
      )}
    </div>
  );
}

const wave = (x: number) => 0.5 + Math.sin(x * 0.9) * 0.16 + Math.sin(x * 2.3 + 1) * 0.1 + Math.sin(x * 0.37) * 0.17;

/** A line of live readings that scrolls past, with the latest number riding on its tip. */
export function BentoSignal({ base = 1240, unit = "orders today" }: { base?: number; unit?: string }) {
  const running = React.useContext(Running);
  const box = React.useRef<HTMLDivElement>(null);
  const count = React.useRef<HTMLSpanElement>(null);
  const draw = (time: number) => {
    const el = box.current!;
    const spots = Array.from({ length: 61 }, (_, i) => [i * 5, (1 - wave(i * 0.16 + time * 0.55)) * 100]);
    const path = `M${spots.map(([x, y]) => `${x} ${y.toFixed(2)}`).join("L")}`;
    const [area, line] = el.querySelectorAll("path");
    line.setAttribute("d", path);
    area.setAttribute("d", `${path}L300 100L0 100Z`);
    (el.querySelector("[data-tip]") as HTMLElement).style.top = `${spots[60][1]}%`;
    count.current!.textContent = Math.floor(base + time * 1.7).toLocaleString("en-US");
  };
  useFrame(box, (_, time) => draw(time), running);
  const still = Array.from({ length: 61 }, (_, i) => `${i * 5} ${((1 - wave(i * 0.16)) * 100).toFixed(2)}`).join("L");
  return (
    <div className="absolute inset-0 flex flex-col">
      <p className="flex items-baseline gap-2 px-5 pt-5">
        <span ref={count} className="display text-4xl tabular-nums">{base.toLocaleString("en-US")}</span>
        <span className="text-sm text-muted">{unit}</span>
      </p>
      <div ref={box} className="relative mr-16 mb-4 flex-1 text-accent">
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <path d={`M${still}L300 100L0 100Z`} className="fill-accent/12" />
          <path d={`M${still}`} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
        <span data-tip style={{ top: `${(1 - wave(9.6)) * 100}%` }} className="absolute left-full size-3 -translate-1/2 rounded-full bg-accent ring-4 ring-surface">
          <span className="absolute -inset-4 rounded-full border border-accent" style={{ animation: "sd-bento-ring 1.8s ease-out infinite" }} />
        </span>
      </div>
    </div>
  );
}

/** A pile of cards in depth. The front one leaves and the next steps up. */
export function BentoStack({ items }: { items: string[] }) {
  const beat = useBeat(1.9);
  const shown = Math.min(items.length, 4);
  return (
    <div className="absolute inset-0 grid place-items-center perspective-[700px]">
      <div className="relative h-14 w-[68%] max-w-64 transform-3d rotate-x-[14deg]">
        {items.map((item, i) => {
          const place = (((i - beat) % items.length) + items.length) % items.length;
          const gone = place === items.length - 1;
          return (
            <div
              key={item}
              style={{
                transform: gone ? "translate3d(0, 46px, 90px) rotateX(-38deg)" : `translate3d(0, ${place * -34 + 34}px, ${place * -60}px)`,
                opacity: gone || place >= shown ? 0 : 1,
                zIndex: items.length - place,
              }}
              className="absolute inset-0 flex items-center gap-3 rounded-[calc(var(--radius)*0.8)] border border-border bg-surface px-4 text-sm font-medium shadow-ui transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.3,1.2,0.4,1)]"
            >
              <span className={cn("size-2.5 rounded-full transition-colors duration-500", place === 0 ? "bg-accent" : "bg-foreground/25")} />
              {item}
              <span className="ml-auto h-1.5 w-10 rounded-full bg-foreground/10" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Solid keycaps that press themselves in order. */
export function BentoKeys({ keys }: { keys: string[] }) {
  const beat = useBeat(0.42, 1);
  const cycle = keys.length + 4;
  const now = beat % cycle;
  return (
    <div className="absolute inset-0 grid place-items-center perspective-[600px]">
      <div className="flex gap-3 transform-3d rotate-x-[38deg] rotate-z-[-8deg]">
        {keys.map((key, i) => {
          const down = now >= i && now <= keys.length;
          return (
            <span key={`${key}${i}`} className="relative grid h-18 min-w-18 place-items-center rounded-[calc(var(--radius)*0.9)] bg-[color-mix(in_oklab,var(--foreground)_30%,var(--background))] px-1">
              <span
                style={{ transform: `translateY(${down ? -3 : -13}px)` }}
                className={cn(
                  "grid h-full min-w-16 place-items-center rounded-[inherit] border px-4 text-xl font-semibold transition-[transform,background-color,color] duration-150",
                  down ? "border-transparent bg-accent text-accent-foreground" : "border-border bg-surface text-foreground",
                )}
              >
                {key}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Lines of light running from many sources into one. */
export function BentoConnect({ sources, hub }: { sources: React.ReactNode[]; hub: React.ReactNode }) {
  const gap = 100 / sources.length;
  return (
    <div className="absolute inset-0">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        {sources.map((_, i) => {
          const y = gap * (i + 0.5);
          const d = `M18 ${y}C52 ${y} 44 50 78 50`;
          return (
            <g key={i} fill="none" strokeLinecap="round">
              <path d={d} className="stroke-foreground/15" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <path d={d} pathLength={100} className="stroke-accent" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeDasharray="14 200" style={{ animation: `sd-bento-run ${1.9 + (i % 3) * 0.35}s ${i * -0.7}s linear infinite` }} />
            </g>
          );
        })}
      </svg>
      {sources.map((source, i) => (
        <span key={i} style={{ top: `${gap * (i + 0.5)}%` }} className="absolute left-[18%] grid size-10 -translate-1/2 place-items-center rounded-[calc(var(--radius)*0.7)] border border-border bg-surface shadow-ui [&_svg]:size-4">
          {source}
        </span>
      ))}
      <span className="absolute top-1/2 left-[78%] size-18 -translate-1/2">
        <span className="absolute -inset-7 rounded-full border-2 border-accent" style={{ animation: "sd-bento-ring 1.9s ease-out infinite" }} />
        <span className="absolute inset-0 grid place-items-center rounded-ui bg-primary text-primary-foreground shadow-ui [&_svg]:size-7">{hub}</span>
      </span>
    </div>
  );
}

const lock = ["..xxxxx..", ".xx...xx.", ".x.....x.", ".x.....x.", "xxxxxxxxx", "xxxx.xxxx", "xxx...xxx", "xxxx.xxxx", "xxxx.xxxx", "xxxxxxxxx"];

/** A field of dots that ripples, then settles into a padlock. */
export function BentoVault({ speed = 1 }: { /** How fast the ripple crosses, 1 is normal. */ speed?: number }) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const running = React.useContext(Running);
  const paint = React.useCallback((time: number) => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (el.width !== Math.round(w * dpr)) Object.assign(el, { width: Math.round(w * dpr), height: Math.round(h * dpr) });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const style = getComputedStyle(el);
    const step = 13;
    const across = Math.ceil(w / step), down = Math.ceil(h / step);
    const left = Math.floor((across - 9) / 2), top = Math.floor((down - 10) / 2);
    // Six seconds: a ripple crosses, the lock shows, then fades.
    const t = time % 6;
    const shown = clamp((t - 0.8) / 0.9) * clamp((5.6 - t) / 0.7);
    const front = t * 260;
    const middle = [(left + 4) * step, (top + 5) * step];
    for (const on of [false, true]) {
      ctx.fillStyle = on ? style.color : style.borderColor;
      for (let y = 0; y <= down; y++)
        for (let x = 0; x <= across; x++) {
          const part = lock[y - top]?.[x - left] === "x";
          const lit = part ? shown : 0;
          if (on !== part) continue;
          const far = Math.hypot(x * step - middle[0], y * step - middle[1]);
          const swell = Math.exp(-(((far - front) / 34) ** 2));
          ctx.globalAlpha = on ? 0.25 + lit * 0.75 : 0.22 + swell * 0.6;
          ctx.beginPath();
          ctx.arc(x * step + 6, y * step + 6, 1.6 + lit * 3 + swell * 2.2, 0, 7);
          ctx.fill();
        }
    }
    ctx.globalAlpha = 1;
  }, []);
  useFrame(canvas, (_, time) => paint(time * speed), running);
  // Drawn once more when it stops, sized or recoloured, so it never shows a blank tile.
  React.useEffect(() => {
    if (running) return;
    const el = canvas.current!;
    const draw = () => paint(3);
    const size = new ResizeObserver(draw);
    size.observe(el);
    const theme = new MutationObserver(draw);
    const scope = el.closest("[data-theme]");
    if (scope) theme.observe(scope, { attributes: true });
    return () => {
      size.disconnect();
      theme.disconnect();
    };
  }, [running, paint]);
  return <canvas ref={canvas} className="absolute inset-0 size-full border-0 border-foreground text-accent mask-[radial-gradient(closest-side,#000_55%,transparent)]" />;
}

/** A dial that sweeps to a new reading every few seconds. */
export function BentoDial({ readings, unit }: { readings: number[]; unit: string }) {
  const beat = useBeat(2.2);
  const running = React.useContext(Running);
  const needle = React.useRef<HTMLSpanElement>(null);
  const number = React.useRef<HTMLSpanElement>(null);
  const goal = readings[beat % readings.length];
  const max = Math.max(...readings) * 1.15;
  const now = React.useRef({ value: readings[0], speed: 0 });
  useFrame(
    needle,
    (dt) => {
      const n = now.current;
      n.speed = damp(n.speed + (goal - n.value) * dt * 60, 0, 7, dt);
      n.value += n.speed * dt;
      needle.current!.style.rotate = `${(clamp(n.value / max) * 240 - 120).toFixed(2)}deg`;
      number.current!.textContent = String(Math.max(0, Math.round(n.value)));
    },
    running,
  );
  const ticks = 41;
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="relative size-52 translate-y-4">
        {Array.from({ length: ticks }, (_, i) => (
          <span key={i} style={{ rotate: `${(i / (ticks - 1)) * 240 - 120}deg` }} className="absolute inset-x-0 mx-auto h-full w-0.5">
            <span className={cn("block w-full rounded-full transition-colors duration-500", i % 5 ? "h-2" : "h-4", (i / (ticks - 1)) * max <= goal ? "bg-accent" : "bg-foreground/20")} />
          </span>
        ))}
        <span ref={needle} style={{ rotate: `${(readings[0] / max) * 240 - 120}deg` }} className="absolute inset-x-0 mx-auto h-full w-1">
          <span className="absolute top-6 h-10 w-full rounded-full bg-foreground" />
        </span>
        <span className="absolute inset-0 grid place-content-center text-center">
          <span ref={number} className="display text-4xl tabular-nums">{readings[0]}</span>
          <span className="text-sm text-muted">{unit}</span>
        </span>
      </div>
    </div>
  );
}
