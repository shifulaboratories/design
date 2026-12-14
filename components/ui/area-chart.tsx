"use client";
/**
 * AreaChart: a KPI card with a big value, a delta chip, period pills and a smooth area + line chart with a hover crosshair and tooltip.
 *
 * Use when: a dashboard needs one headline metric over time (revenue, signups, requests), optionally against a previous period.
 *
 * Usage:
 * ```tsx
 * <AreaChart
 *   label="Monthly recurring revenue"
 *   value="$84,210"
 *   delta={{ value: "12.4%", direction: "up" }}
 *   periods={["7d", "30d", "90d"]}
 *   points={[{ label: "Mon", value: 1200, compare: 980 }, { label: "Tue", value: 1640, compare: 1100 }]}
 *   prefix="$"
 * />
 * ```
 */
import * as React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type AreaPoint = {
  /** X-axis label, also shown in the tooltip. */
  label: string;
  value: number;
  /** Optional comparison value (e.g. previous period), drawn as a dashed line. */
  compare?: number;
};

export type AreaDelta = {
  value: string;
  direction: "up" | "down";
  /** Whether the change is good news. Defaults to true for "up", false for "down". */
  positive?: boolean;
  /** Muted text after the chip, e.g. "vs last month". */
  hint?: string;
};

export type AreaChartProps = {
  label: string;
  value: string;
  points: AreaPoint[];
  delta?: AreaDelta;
  /** Period pills, e.g. ["7d", "30d", "90d"]. */
  periods?: string[];
  defaultPeriod?: string;
  onPeriodChange?: (period: string) => void;
  /** Name of the main series in the tooltip. */
  seriesLabel?: string;
  /** Name of the comparison series in the tooltip and legend. */
  compareLabel?: string;
  /** Prefix and suffix for numbers on the axis and in the tooltip. */
  prefix?: string;
  suffix?: string;
  /** Show at most this many x labels (evenly spaced). Defaults to 6. */
  maxXLabels?: number;
  /** Plot height in px. Defaults to 180. */
  height?: number;
  className?: string;
};

const fmtFull = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const fmtCompact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function niceMax(max: number, ticks: number) {
  if (max <= 0) return { top: ticks, step: 1 };
  const raw = max / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  return { top: step * ticks, step };
}

/** Monotone cubic path (Fritsch–Carlson), so the curve never overshoots the data. */
function smoothPath(pts: [number, number][]) {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    m.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1));
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      t[i] = k * a * m[i];
      t[i + 1] = k * b * m[i];
    }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

export function AreaChart({
  label,
  value,
  points,
  delta,
  periods,
  defaultPeriod,
  onPeriodChange,
  seriesLabel = "This period",
  compareLabel = "Previous period",
  prefix = "",
  suffix = "",
  maxXLabels = 6,
  height = 180,
  className,
}: AreaChartProps) {
  const id = React.useId();
  const [period, setPeriod] = React.useState(defaultPeriod ?? periods?.[0]);
  const [active, setActive] = React.useState<number | null>(null);

  const n = points.length;
  const hasCompare = points.some((p) => p.compare !== undefined);
  const max = Math.max(0, ...points.map((p) => Math.max(p.value, p.compare ?? 0)));
  const { top, step } = niceMax(max, 4);
  const xAt = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const yAt = (v: number) => 100 - (Math.max(0, v) / top) * 100;

  const main = points.map((p, i) => [xAt(i), yAt(p.value)] as [number, number]);
  const linePath = smoothPath(main);
  const areaPath = n > 1 ? `${linePath} L100,100 L0,100 Z` : "";
  const comparePath = hasCompare
    ? smoothPath(points.map((p, i) => [xAt(i), yAt(p.compare ?? 0)] as [number, number]))
    : "";

  const ticks = Array.from({ length: 5 }, (_, i) => i * step);
  const every = Math.max(1, Math.ceil(n / Math.max(1, maxXLabels)));
  const xLabels = points.map((p, i) => ({ i, label: p.label })).filter(({ i }) => i % every === 0 || i === n - 1);
  if (xLabels.length > 1 && xLabels[xLabels.length - 1].i - xLabels[xLabels.length - 2].i < every * 0.6) {
    xLabels.splice(xLabels.length - 2, 1);
  }

  const fmt = (v: number) => `${prefix}${fmtFull.format(v)}${suffix}`;
  const positive = delta ? (delta.positive ?? delta.direction === "up") : true;
  const first = points[0];
  const last = points[n - 1];
  const summary =
    n > 0
      ? `${label}: ${seriesLabel.toLowerCase()} from ${fmt(first.value)} (${first.label}) to ${fmt(last.value)} (${last.label}), peak ${fmt(Math.max(...points.map((p) => p.value)))}.`
      : `${label}: no data.`;

  const pick = (clientX: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || n === 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    setActive(Math.round(ratio * (n - 1)));
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (n === 0) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const d = e.key === "ArrowRight" ? 1 : -1;
      setActive((a) => Math.min(n - 1, Math.max(0, (a ?? (d > 0 ? -1 : n)) + d)));
    } else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(n - 1);
    else if (e.key === "Escape") setActive(null);
  };

  const ap = active !== null ? points[active] : null;
  const ax = active !== null ? xAt(active) : 0;

  return (
    <section
      aria-label={label}
      className={cn("flex w-full min-w-0 flex-col gap-4 rounded-ui border border-border bg-surface p-4 shadow-ui", className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted">{label}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="display text-[28px] leading-none text-foreground tabular-nums sm:text-3xl">{value}</p>
            {delta && (
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                    positive ? "bg-success/12 text-success" : "bg-danger/10 text-danger",
                  )}
                >
                  {delta.direction === "up" ? (
                    <ArrowUpRight aria-hidden className="size-3" />
                  ) : (
                    <ArrowDownRight aria-hidden className="size-3" />
                  )}
                  <span className="sr-only">{delta.direction === "up" ? "Up" : "Down"}</span>
                  {delta.value}
                </span>
                {delta.hint}
              </span>
            )}
          </div>
        </div>
        {periods && periods.length > 0 && (
          <div role="group" aria-label="Period" className="flex shrink-0 gap-0.5 rounded-pill bg-surface-2 p-0.5">
            {periods.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={period === p}
                onClick={() => {
                  setPeriod(p);
                  onPeriodChange?.(p);
                }}
                className={cn(
                  "rounded-pill px-2.5 py-1 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                  period === p ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
                )}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="flex gap-2">
        {/* Y axis labels */}
        <div className="relative w-9 shrink-0 text-right text-[11px] text-muted tabular-nums" style={{ height }} aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2 leading-none" style={{ top: `${100 - (t / top) * 100}%` }}>
              {prefix}
              {fmtCompact.format(t)}
              {suffix}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div
            role="img"
            aria-label={summary}
            tabIndex={0}
            onKeyDown={onKey}
            onBlur={() => setActive(null)}
            onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
            onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
            onPointerLeave={() => setActive(null)}
            className="relative w-full cursor-crosshair touch-pan-y rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            style={{ height }}
          >
            {/* Gridlines */}
            {ticks.map((t) => (
              <span
                key={t}
                aria-hidden
                className={cn("absolute inset-x-0 border-t", t === 0 ? "border-border" : "border-dashed border-border/70")}
                style={{ top: `${100 - (t / top) * 100}%` }}
              />
            ))}

            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible text-accent"
              aria-hidden
            >
              <defs>
                <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              {comparePath && (
                <path
                  d={comparePath}
                  fill="none"
                  className="text-muted"
                  stroke="currentColor"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {areaPath && <path d={areaPath} fill={`url(#${id}-fill)`} />}
              <path
                d={linePath}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {ap && (
              <>
                <span aria-hidden className="absolute inset-y-0 w-px bg-foreground/20" style={{ left: `${ax}%` }} />
                {ap.compare !== undefined && (
                  <span
                    aria-hidden
                    className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-muted"
                    style={{ left: `${ax}%`, top: `${yAt(ap.compare)}%` }}
                  />
                )}
                <span
                  aria-hidden
                  className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow-ui"
                  style={{ left: `${ax}%`, top: `${yAt(ap.value)}%` }}
                />
                <div
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute top-0 z-10 min-w-32 rounded-control border border-border bg-surface px-2.5 py-2 text-xs shadow-ui",
                    ax > 60 ? "-translate-x-[calc(100%+10px)]" : "translate-x-2.5",
                  )}
                  style={{ left: `${ax}%` }}
                >
                  <p className="mb-1 font-medium text-foreground">{ap.label}</p>
                  <p className="flex items-center justify-between gap-3 text-muted">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-accent" />
                      {seriesLabel}
                    </span>
                    <span className="font-medium text-foreground tabular-nums">{fmt(ap.value)}</span>
                  </p>
                  {ap.compare !== undefined && (
                    <p className="mt-0.5 flex items-center justify-between gap-3 text-muted">
                      <span className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-muted/60" />
                        {compareLabel}
                      </span>
                      <span className="tabular-nums">{fmt(ap.compare)}</span>
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* X axis labels */}
          <div className="relative mt-2 h-4 text-[11px] text-muted tabular-nums" aria-hidden>
            {xLabels.map(({ i, label: l }) => (
              <span
                key={i}
                className={cn(
                  "absolute top-0 whitespace-nowrap leading-none",
                  i === 0 ? "" : i === n - 1 ? "-translate-x-full" : "-translate-x-1/2",
                )}
                style={{ left: `${xAt(i)}%` }}
              >
                {l}
              </span>
            ))}
          </div>
        </div>
      </div>

      {hasCompare && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-3 rounded-pill bg-accent" />
            {seriesLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="w-3 border-t-2 border-dashed border-muted/60" />
            {compareLabel}
          </span>
        </div>
      )}
    </section>
  );
}
