"use client";
/**
 * InstrumentGauge: a dial whose ticks light up in a wave behind the needle, with an alert limit you can drag.
 *
 * Use when: a dashboard has one live reading with a safe range, like load, speed, temperature or spend.
 *
 * Usage:
 * ```tsx
 * <InstrumentGauge label="Server load" value={64} unit="%" defaultLimit={80} />
 * <InstrumentGauge label="Requests" value={8420} max={12000} unit="per second" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, usePointer } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type InstrumentGaugeProps = {
  /** What is measured. */
  label: string;
  /** The reading. Change it and the needle swings over. */
  value: number;
  min?: number;
  max?: number;
  /** Small text under the number, like "%" or "per second". */
  unit?: string;
  decimals?: number;
  /** Where the alert limit starts. Leave out for a gauge without one. People can drag it. */
  defaultLimit?: number;
  /** Called when someone moves the limit. */
  onLimitChange?: (limit: number) => void;
  className?: string;
};

const SWEEP = 250;
const TICKS = 101;
const SIZE = 400;
const MID = 200;
const RIM = 150;
const angleAt = (share: number) => (share - 0.5) * SWEEP;
const spot = (share: number, r: number) => {
  const a = (angleAt(share) * Math.PI) / 180;
  return [+(MID + Math.sin(a) * r).toFixed(2), +(MID - Math.cos(a) * r).toFixed(2)];
};
const arc = (from: number, to: number, r: number) => {
  const [x0, y0] = spot(from, r), [x1, y1] = spot(to, r);
  return `M${x0} ${y0}A${r} ${r} 0 ${(to - from) * SWEEP > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};

export function InstrumentGauge({ label, value, min = 0, max = 100, unit, decimals = 0, defaultLimit, onLimitChange, className }: InstrumentGaugeProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const plate = React.useRef<HTMLDivElement>(null);
  const [limit, setLimit] = React.useState(defaultLimit);
  const span = max - min || 1;
  const share = clamp((value - min) / span);
  const stop = limit === undefined ? 1.01 : clamp((limit - min) / span);
  const over = share > stop;
  const write = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const draw = React.useCallback(
    ({ at, stop, peak }: { at: number; stop: number; peak: number }, speed = 0) => {
      const el = root.current;
      if (!el) return;
      el.style.setProperty("--at", clamp(at, -0.01, 1.01).toFixed(4));
      el.style.setProperty("--stop", stop.toFixed(4));
      el.style.setProperty("--peak", clamp(peak).toFixed(4));
      const swell = 1 + Math.min(1, Math.abs(speed) * 0.7);
      el.querySelectorAll<SVGLineElement>("[data-tick]").forEach((tick, i) => {
        const s = i / (TICKS - 1);
        const lit = s <= at + 0.002;
        // The wave: ticks beside the needle stretch towards it, taller the faster it moves.
        const near = Math.exp(-(((s - at) / 0.05) ** 2));
        const long = (i % 10 === 0 ? 1.25 : 0.8) + near * 0.9 * swell;
        tick.style.transform = `rotate(${angleAt(s).toFixed(2)}deg) translateY(-${RIM}px) scaleY(${long.toFixed(3)})`;
        tick.style.stroke = lit ? (s > stop ? "var(--danger)" : "var(--accent)") : s > stop ? "color-mix(in oklab, var(--danger) 45%, var(--border))" : "color-mix(in oklab, var(--foreground) 26%, var(--border))";
        tick.style.opacity = lit ? (0.45 + 0.55 * Math.max(near, s / Math.max(at, 0.01))).toFixed(3) : "1";
      });
      const number = el.querySelector<HTMLElement>("[data-number]")!;
      const text = (min + clamp(at) * (max - min)).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
      if (number.textContent !== text) number.textContent = text;
    },
    [min, max, decimals],
  );
  const needle = useSpring({ at: share, stop, peak: share }, (values, speeds) => draw(values, speeds.at), {
    stiffness: 90,
    damping: 11,
    perValue: { stop: { stiffness: 500, damping: 40 }, peak: { stiffness: 40, damping: 14 } },
  });

  const wound = React.useRef(false);
  const high = React.useRef(share);
  React.useEffect(() => {
    // Sweeps up from empty the first time it is seen.
    if (!wound.current) {
      wound.current = true;
      needle.jump({ at: 0, peak: 0, stop });
    }
    // The peak marker stays at the highest recent reading and sinks back slowly.
    high.current = Math.max(share, high.current - 0.04);
    needle.to({ at: share, stop, peak: high.current });
  }, [needle, share, stop]);

  usePointer(root, ({ x, y, active }) => {
    if (!plate.current) return;
    // Layers lift only while the dial is tipped, so text is sharp at rest.
    plate.current.style.setProperty("--lift", active.toFixed(3));
    plate.current.style.transform = `rotateX(${((0.5 - y) * 16 * active).toFixed(2)}deg) rotateY(${((x - 0.5) * 16 * active).toFixed(2)}deg)`;
  });

  const move = (next: number) => {
    const digits = 10 ** decimals;
    const rounded = clamp(Math.round(next * digits) / digits, min, max);
    if (rounded === limit) return;
    setLimit(rounded);
    onLimitChange?.(rounded);
  };
  const drag = (e: React.PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = root.current!.getBoundingClientRect();
    const scale = box.width / SIZE;
    const a = (Math.atan2(e.clientX - box.left - MID * scale, -(e.clientY - box.top - MID * scale)) * 180) / Math.PI;
    move(min + clamp(a / SWEEP + 0.5) * span);
  };
  const turn = "rotate(calc((var(--at) - 0.5) * 250deg))";

  return (
    <div className={cn("@container w-full max-w-md overflow-x-clip text-foreground", className)}>
      <div ref={root} role="group" aria-label={label} className="relative aspect-[400/345] w-full perspective-[900px]">
        <div ref={plate} className="absolute inset-x-0 top-0 aspect-square w-full transform-3d">
          {/* The housing. */}
          <div aria-hidden className="absolute inset-[3%] rounded-full border border-border bg-surface shadow-ui" style={{ maskImage: "linear-gradient(#000 74%, transparent 88%)" }} />
          <div
            aria-hidden
            className="absolute inset-[9%] rounded-full"
            style={{ background: "radial-gradient(circle at 50% 30%, var(--surface-2), var(--surface) 68%)", maskImage: "linear-gradient(#000 60%, transparent 86%)" }}
          />
          {/* Light swept up behind the needle. */}
          <div
            aria-hidden
            className="absolute inset-[15%] rounded-full"
            style={{
              background: `conic-gradient(from -125deg, transparent 0, color-mix(in oklab, ${over ? "var(--danger)" : "var(--accent)"} 58%, transparent) calc(var(--at) * 250deg), transparent 0)`,
              maskImage: "radial-gradient(closest-side, transparent 62%, #000 100%)",
            }}
          />
          <svg aria-hidden viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full overflow-visible">
            {limit !== undefined && <path d={arc(clamp(stop, 0, 0.999), 1, 180)} fill="none" stroke="var(--danger)" strokeWidth="4" strokeLinecap="round" />}
            <g transform={`translate(${MID} ${MID})`} strokeLinecap="round">
              {Array.from({ length: TICKS }, (_, i) => (
                <line key={i} data-tick x1="0" y1="0" x2="0" y2="15" strokeWidth={i % 10 === 0 ? 3 : 2} style={{ transform: `rotate(${angleAt(i / (TICKS - 1)).toFixed(2)}deg) translateY(-${RIM}px)` }} />
              ))}
            </g>
          </svg>
          {/* Scale. */}
          <div aria-hidden className="hidden text-xs text-muted tabular-nums @xs:block">
            {[0, 0.25, 0.5, 0.75, 1].map((s) => {
              const [x, y] = spot(s, 113);
              const n = min + s * span;
              return (
                <span key={s} className="absolute -translate-1/2" style={{ left: `${x / 4}%`, top: `${y / 4}%` }}>
                  {Math.abs(n) >= 1000 ? `${+(n / 1000).toFixed(1)}k` : +n.toFixed(decimals)}
                </span>
              );
            })}
          </div>
          {/* Highest recent reading. */}
          <div aria-hidden className="absolute inset-0" style={{ transform: "translateZ(calc(var(--lift, 0) * 8px)) rotate(calc((var(--peak) - 0.5) * 250deg))" }}>
            <span className="absolute top-[10.5%] left-1/2 size-[1.8%] -translate-x-1/2 rounded-full bg-foreground" />
          </div>
          {/* Needle, floating over the ticks. */}
          <div aria-hidden className="absolute inset-0" style={{ transform: `translateZ(calc(var(--lift, 0) * 30px)) ${turn}` }}>
            <span
              className={cn("absolute top-[11%] left-1/2 h-[14%] w-[1.6%] -translate-x-1/2 rounded-pill", over ? "bg-danger" : "bg-accent")}
              style={{ boxShadow: "0 0 0 2px var(--surface), 0 0 18px 2px currentColor", color: over ? "var(--danger)" : "var(--accent)" }}
            />
          </div>
          <div className="absolute inset-x-[24%] top-[35%] text-center" style={{ transform: "translateZ(calc(var(--lift, 0) * 20px))" }}>
            <span data-number aria-hidden className="display block text-[length:16cqi] leading-none tabular-nums">{write(value)}</span>
            <span className="sr-only">{`${write(value)} ${unit ?? ""}${over ? ", over the limit" : ""}`}</span>
            {unit && <span aria-hidden className="mt-[2%] block truncate text-[length:clamp(11px,4.2cqi,16px)] text-muted">{unit}</span>}
          </div>
          {limit !== undefined && (
            <div className="pointer-events-none absolute inset-0" style={{ transform: "translateZ(calc(var(--lift, 0) * 16px)) rotate(calc((var(--stop) - 0.5) * 250deg))" }}>
              <span
                role="slider"
                tabIndex={0}
                aria-label={`${label} limit`}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuenow={limit}
                aria-valuetext={`${write(limit)} ${unit ?? ""}`}
                onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerMove={drag}
                onKeyDown={(e) => {
                  const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
                  if (e.key === "Home") move(min);
                  else if (e.key === "End") move(max);
                  else if (by) move(limit + (by * span) / 100);
                  else return;
                  e.preventDefault();
                }}
                className="group pointer-events-auto absolute top-[5%] left-1/2 grid size-10 -translate-1/2 cursor-grab touch-none place-items-center rounded-full outline-none active:cursor-grabbing"
              >
                <span className="block size-4 rounded-full border-[3px] border-danger bg-surface shadow-ui transition-transform group-hover:scale-125 group-focus-visible:scale-125 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent group-active:scale-110 motion-reduce:transition-none" />
              </span>
            </div>
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <span className="block truncate text-[length:clamp(13px,4.6cqi,18px)] leading-tight font-semibold">{label}</span>
          {limit !== undefined && (
            <span className={cn("block truncate text-[length:clamp(11px,3.6cqi,14px)] tabular-nums", over ? "font-medium text-danger" : "text-muted")}>
              {over ? `Over the ${write(limit)} limit` : `Limit ${write(limit)}`}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
