"use client";
/**
 * LineChart: a card with a title, headline value and one or more lines over time, with a legend, hover/keyboard crosshair and a tooltip listing every series.
 *
 * Use when: you need to compare a few metrics over the same time axis (signups vs activations, plan revenue, response times by region). Use area-chart for one headline KPI.
 *
 * Usage:
 * ```tsx
 * <LineChart
 *   title="Signups vs activations"
 *   value="1,284"
 *   labels={["Mon", "Tue", "Wed"]}
 *   series={[
 *     { name: "Signups", values: [120, 164, 151] },
 *     { name: "Activated", values: [64, 90, 88], tone: "success" },
 *     { name: "Last week", values: [100, 120, 130], tone: "muted", dashed: true },
 *   ]}
 * />
 * <LineChart title="Revenue" labels={[]} series={[]} state="loading" />
 * ```
 */
import * as React from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, LineChart as LineIcon, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";


export type LineTone = "accent" | "success" | "warning" | "danger" | "muted";

export type LineSeries = {
  name: string;
  /** One value per label. Use null for a gap. */
  values: (number | null)[];
  /** Defaults to accent for the first series. */
  tone?: LineTone;
  /** Draw as a dashed line, e.g. for a target or previous period. */
  dashed?: boolean;
};

export type LineChartState = "ready" | "loading" | "empty" | "error";

export type LineChartProps = {
  /** X-axis labels, one per point. */
  labels: string[];
  series: LineSeries[];
  title?: string;
  /** Headline value under the title, pre-formatted. */
  value?: string;
  /** Muted text after the value. */
  caption?: string;
  prefix?: string;
  suffix?: string;
  /** Plot height in px. Defaults to 200. */
  height?: number;
  /** Most x-axis labels to print. Defaults to 6. */
  maxXLabels?: number;
  /** Smooth (monotone) curves or straight segments. Defaults to true. */
  smooth?: boolean;
  /** Shade the area under the first series. */
  area?: boolean;
  state?: LineChartState;
  /** Error message for state="error". */
  error?: string;
  /** Empty message for state="empty" or when there is no data. */
  empty?: string;
  onRetry?: () => void;
  className?: string;
};

const stroke: Record<LineTone, string> = {
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  muted: "text-muted",
};
const dot: Record<LineTone, string> = {
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  muted: "bg-muted",
};
const order: LineTone[] = ["accent", "success", "warning", "danger", "muted"];
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const fmtFull = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** Compact numbers by hand: Intl compact output differs between Node and browsers and breaks hydration. */
function compact(v: number) {
  const a = Math.abs(v);
  const r = (n: number, s: string) => `${(Math.round(n * 10) / 10).toString()}${s}`;
  if (a >= 1e9) return r(v / 1e9, "B");
  if (a >= 1e6) return r(v / 1e6, "M");
  if (a >= 1e3) return r(v / 1e3, "k");
  return fmtFull.format(v);
}

function niceScale(min: number, max: number, ticks: number) {
  const lo = Math.min(0, min);
  const span = Math.max(max - lo, 1e-9);
  const raw = span / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  const bottom = Math.floor(lo / step) * step;
  const steps = Math.max(1, Math.ceil((max - bottom) / step));
  return { bottom, top: bottom + steps * step, step };
}

/** Monotone cubic path (Fritsch–Carlson), so curves never overshoot the data. */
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

/** Split a series at null values into runs of [x, y] points. */
function runs(values: (number | null)[], x: (i: number) => number, y: (v: number) => number) {
  const out: [number, number][][] = [];
  let cur: [number, number][] = [];
  values.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) {
      if (cur.length) out.push(cur);
      cur = [];
    } else cur.push([x(i), y(v)]);
  });
  if (cur.length) out.push(cur);
  return out;
}

export function LineChart({
  labels,
  series,
  title,
  value,
  caption,
  prefix = "",
  suffix = "",
  height = 200,
  maxXLabels = 6,
  smooth = true,
  area = false,
  state = "ready",
  error = "The data didn't load. Check your connection and try again.",
  empty = "No data for this period yet.",
  onRetry,
  className,
}: LineChartProps) {
  const id = React.useId();
  const [active, setActive] = React.useState<number | null>(null);
  const n = labels.length;
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null && Number.isFinite(v)));
  const noData = n === 0 || all.length === 0;
  const shown = state === "ready" && noData ? "empty" : state;

  const { bottom, top, step } = niceScale(Math.min(0, ...all), Math.max(0, ...all), 4);
  const range = top - bottom || 1;
  const xAt = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const yAt = (v: number) => 100 - ((v - bottom) / range) * 100;
  const ticks: number[] = [];
  for (let t = bottom; t <= top + step / 2; t += step) ticks.push(Math.round(t * 1e6) / 1e6);

  const toneOf = (s: LineSeries, i: number) => s.tone ?? order[i % order.length];
  const fmt = (v: number) => `${prefix}${fmtFull.format(v)}${suffix}`;
  const path = (pts: [number, number][]) =>
    smooth ? smoothPath(pts) : pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");

  const every = Math.max(1, Math.ceil(n / Math.max(1, maxXLabels)));
  const xLabels = labels.map((l, i) => ({ i, l })).filter(({ i }) => i % every === 0 || i === n - 1);
  if (xLabels.length > 1 && xLabels[xLabels.length - 1].i - xLabels[xLabels.length - 2].i < every * 0.6) {
    xLabels.splice(xLabels.length - 2, 1);
  }

  const pick = (clientX: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || n === 0) return;
    setActive(Math.round(Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * (n - 1)));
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

  const summary = noData
    ? `${title ?? "Line chart"}: no data.`
    : `${title ?? "Line chart"}, ${labels[0]} to ${labels[n - 1]}. ` +
      series
        .map((s) => {
          const vals = s.values.filter((v): v is number => v !== null);
          const last = [...s.values].reverse().find((v): v is number => v !== null);
          return `${s.name}: latest ${last === undefined ? "none" : fmt(last)}, peak ${vals.length ? fmt(Math.max(...vals)) : "none"}`;
        })
        .join("; ") +
      ". Use arrow keys to read each point.";

  const ax = active !== null ? xAt(active) : 0;

  return (
    <section
      aria-label={title ?? "Line chart"}
      aria-busy={shown === "loading" || undefined}
      className={cn("relative flex w-full min-w-0 flex-col gap-4 rounded-ui border border-border bg-surface p-4 shadow-ui", className)}
    >
      {(title || value || series.length > 1) && (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h3 className="truncate text-xs text-muted">{title}</h3>}
            {value && shown !== "loading" && (
              <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                <span className="display text-[28px] leading-none text-foreground tabular-nums sm:text-3xl">{value}</span>
                {caption && <span className="text-xs text-muted">{caption}</span>}
              </p>
            )}
            {shown === "loading" && <span aria-hidden className="mt-2 block h-7 w-28 animate-pulse rounded-[6px] bg-surface-2 motion-reduce:animate-none" />}
          </div>
          {series.length > 1 && shown === "ready" && (
            <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              {series.map((s, i) => (
                <li key={s.name} className="flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className={cn(
                      "w-3",
                      s.dashed ? cn("border-t-2 border-dashed", stroke[toneOf(s, i)], "border-current") : cn("h-0.5 rounded-pill", dot[toneOf(s, i)]),
                    )}
                  />
                  {s.name}
                </li>
              ))}
            </ul>
          )}
        </header>
      )}

      {shown === "loading" && (
        <div className="relative overflow-hidden rounded-[6px]" style={{ height: height + 24 }}>
          <span className="sr-only">Loading chart</span>
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full text-surface-2">
            <path
              d="M0,70 C15,62 22,40 35,48 C48,56 55,30 68,34 C80,38 88,22 100,18"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="animate-pulse motion-reduce:animate-none"
            />
          </svg>
        </div>
      )}

      {(shown === "empty" || shown === "error") && (
        <div
          role={shown === "error" ? "alert" : undefined}
          className="flex flex-col items-center justify-center gap-2 rounded-[calc(var(--radius)*0.7)] border border-dashed border-border px-6 text-center"
          style={{ minHeight: height + 24 }}
        >
          <span
            aria-hidden
            className={cn(
              "flex size-9 items-center justify-center rounded-full",
              shown === "error" ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted",
            )}
          >
            {shown === "error" ? <AlertTriangle className="size-4" /> : <LineIcon className="size-4" />}
          </span>
          <p className={cn("max-w-xs text-[13px]", shown === "error" ? "text-foreground" : "text-muted")}>
            {shown === "error" ? error : empty}
          </p>
          {shown === "error" && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={cn(
                "mt-1 inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2",
                focus,
              )}
            >
              <RotateCw aria-hidden className="size-3.5" /> Try again
            </button>
          )}
        </div>
      )}

      {shown === "ready" && (
        <div className="flex gap-2">
          <div className="relative w-9 shrink-0 text-right text-[11px] text-muted tabular-nums" style={{ height }} aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2 leading-none" style={{ top: `${yAt(t)}%` }}>
                {prefix}
                {compact(t)}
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
              {ticks.map((t) => (
                <span
                  key={t}
                  aria-hidden
                  className={cn("absolute inset-x-0 border-t", t === 0 ? "border-border" : "border-dashed border-border/70")}
                  style={{ top: `${yAt(t)}%` }}
                />
              ))}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
                {area && series[0] && (
                  <>
                    <defs>
                      <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1" className={stroke[toneOf(series[0], 0)]}>
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {runs(series[0].values, xAt, yAt).map((r, k) =>
                      r.length > 1 ? (
                        <path
                          key={k}
                          className={stroke[toneOf(series[0], 0)]}
                          d={`${path(r)} L${r[r.length - 1][0]},${yAt(Math.max(bottom, 0))} L${r[0][0]},${yAt(Math.max(bottom, 0))} Z`}
                          fill={`url(#${id}-fill)`}
                        />
                      ) : null,
                    )}
                  </>
                )}
                {series.map((s, i) =>
                  runs(s.values, xAt, yAt).map((r, k) => (
                    <path
                      key={`${s.name}-${k}`}
                      d={path(r)}
                      fill="none"
                      className={stroke[toneOf(s, i)]}
                      stroke="currentColor"
                      strokeOpacity={s.dashed ? 0.7 : 1}
                      strokeWidth={s.dashed ? 1.5 : 2}
                      strokeDasharray={s.dashed ? "4 4" : undefined}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  )),
                )}
              </svg>

              {active !== null && (
                <>
                  <span aria-hidden className="absolute inset-y-0 w-px bg-foreground/20" style={{ left: `${ax}%` }} />
                  {series.map((s, i) => {
                    const v = s.values[active];
                    return v === null || v === undefined ? null : (
                      <span
                        key={s.name}
                        aria-hidden
                        className={cn("absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface shadow-ui", dot[toneOf(s, i)])}
                        style={{ left: `${ax}%`, top: `${yAt(v)}%` }}
                      />
                    );
                  })}
                  <div
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute top-0 z-10 min-w-36 rounded-[calc(var(--radius)*0.7)] border border-border bg-surface px-2.5 py-2 text-xs shadow-ui",
                      ax > 60 ? "-translate-x-[calc(100%+10px)]" : "translate-x-2.5",
                    )}
                    style={{ left: `${ax}%` }}
                  >
                    <p className="mb-1 font-medium text-foreground">{labels[active]}</p>
                    {series.map((s, i) => {
                      const v = s.values[active];
                      return (
                        <p key={s.name} className="mt-0.5 flex items-center justify-between gap-3 text-muted">
                          <span className="flex items-center gap-1.5">
                            <span className={cn("size-2 rounded-full", dot[toneOf(s, i)])} />
                            {s.name}
                          </span>
                          <span className="font-medium text-foreground tabular-nums">{v === null || v === undefined ? "–" : fmt(v)}</span>
                        </p>
                      );
                    })}
                  </div>
                </>
              )}
              {/* Live readout for keyboard users. */}
              <span className="sr-only" aria-live="polite">
                {active !== null
                  ? `${labels[active]}: ${series.map((s) => `${s.name} ${s.values[active] == null ? "no value" : fmt(s.values[active] as number)}`).join(", ")}`
                  : ""}
              </span>
            </div>
            <div className="relative mt-2 h-4 text-[11px] text-muted tabular-nums" aria-hidden>
              {xLabels.map(({ i, l }) => (
                <span
                  key={i}
                  className={cn(
                    "absolute top-0 whitespace-nowrap leading-none",
                    n === 1 ? "-translate-x-1/2" : i === 0 ? "" : i === n - 1 ? "-translate-x-full" : "-translate-x-1/2",
                  )}
                  style={{ left: `${xAt(i)}%` }}
                >
                  {l}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/*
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
const fmtCompact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function niceMax(max: number, ticks: number) {
  if (max <= 0) return { top: ticks, step: 1 };
  const raw = max / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  return { top: step * ticks, step };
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
