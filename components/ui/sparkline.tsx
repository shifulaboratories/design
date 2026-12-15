/**
 * Sparkline: a tiny inline trend line (or bars) with an optional soft area, end dot and min/max markers. Sized by its container or the width/height props.
 *
 * Use when: a table row, stat tile or list item needs a trend at a glance next to a number, with no axes or tooltip.
 *
 * Usage:
 * ```tsx
 * <Sparkline values={[4, 6, 5, 8, 7, 11]} label="Signups, last 6 weeks" />
 * <Sparkline values={[12, 9, 10, 7, 6]} tone="danger" area />
 * <Sparkline values={[3, 5, 2, 6, 4]} variant="bars" width={64} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type SparklineTone = "accent" | "success" | "warning" | "danger" | "muted" | "auto";

export type SparklineProps = {
  values: number[];
  /** Read out to screen readers with the first, last and peak values. */
  label?: string;
  /** "auto" picks success when the last value is above the first, danger when below. Defaults to accent. */
  tone?: SparklineTone;
  variant?: "line" | "bars";
  /** Shade the area under the line. */
  area?: boolean;
  /** Dot on the last point. Defaults to true for lines. */
  endDot?: boolean;
  /** Small markers on the lowest and highest points. */
  minMax?: boolean;
  /** Width in px. Defaults to 96. Pass "100%" to fill the parent. */
  width?: number | string;
  /** Height in px. Defaults to 28. */
  height?: number;
  /** Shows a pulsing placeholder while data loads. */
  loading?: boolean;
  className?: string;
};

const text: Record<Exclude<SparklineTone, "auto">, string> = {
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  muted: "text-muted",
};
const bg: Record<Exclude<SparklineTone, "auto">, string> = {
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  muted: "bg-muted",
};

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function Sparkline({
  values,
  label,
  tone = "accent",
  variant = "line",
  area = false,
  endDot = true,
  minMax = false,
  width = 96,
  height = 28,
  loading = false,
  className,
}: SparklineProps) {
  const id = React.useId();
  const clean = values.filter((v) => Number.isFinite(v));
  const n = clean.length;
  const first = clean[0] ?? 0;
  const last = clean[n - 1] ?? 0;
  const resolved: Exclude<SparklineTone, "auto"> =
    tone === "auto" ? (last > first ? "success" : last < first ? "danger" : "muted") : tone;
  const style = { width, height };

  if (loading || n === 0) {
    return (
      <span
        role="img"
        aria-label={loading ? `${label ?? "Trend"}: loading` : `${label ?? "Trend"}: no data`}
        className={cn("relative inline-block shrink-0 align-middle", className)}
        style={style}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-pill bg-surface-2",
            loading && "animate-pulse motion-reduce:animate-none",
          )}
        />
      </span>
    );
  }

  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;
  // Keep 3 units of headroom (of 100) so the stroke and dots aren't clipped.
  const pad = 8;
  const xAt = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const yAt = (v: number) => (max === min ? 50 : pad + (1 - (v - min) / span) * (100 - pad * 2));
  const summary = `${label ?? "Trend"}: from ${fmt.format(first)} to ${fmt.format(last)}, low ${fmt.format(min)}, high ${fmt.format(max)}.`;

  if (variant === "bars") {
    const lo = Math.min(0, min);
    const range = Math.max(max - lo, 1e-9);
    return (
      <span
        role="img"
        aria-label={summary}
        className={cn("inline-flex shrink-0 items-end gap-[2px] align-middle", className)}
        style={style}
      >
        {clean.map((v, i) => (
          <span
            key={i}
            aria-hidden
            className={cn("min-w-[2px] flex-1 rounded-t-[2px]", bg[resolved], i === n - 1 ? "opacity-100" : "opacity-40")}
            style={{ height: `${Math.max(6, ((v - lo) / range) * 100)}%` }}
          />
        ))}
      </span>
    );
  }

  const d = clean.map((v, i) => `${i ? "L" : "M"}${xAt(i)},${yAt(v)}`).join(" ");
  const iMin = clean.indexOf(min);
  const iMax = clean.indexOf(max);
  const marker = (i: number, cls: string) => (
    <span
      key={`${cls}-${i}`}
      aria-hidden
      className={cn("absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full", cls)}
      style={{ left: `${xAt(i)}%`, top: `${yAt(clean[i])}%` }}
    />
  );

  return (
    <span role="img" aria-label={summary} className={cn("relative inline-block shrink-0 align-middle", text[resolved], className)} style={style}>
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        {area && (
          <>
            <defs>
              <linearGradient id={`${id}-a`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            {n > 1 && <path d={`${d} L100,100 L0,100 Z`} fill={`url(#${id}-a)`} />}
          </>
        )}
        <path
          d={n === 1 ? `M0,50 L100,50` : d}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {minMax && n > 2 && [marker(iMin, "bg-danger"), marker(iMax, "bg-success")]}
      {endDot && (
        <span
          aria-hidden
          className={cn("absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface", bg[resolved])}
          style={{ left: `${xAt(n - 1)}%`, top: `${yAt(last)}%` }}
        />
      )}
    </span>
  );
}
