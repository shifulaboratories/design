/**
 * DonutBreakdown: a donut chart with a centre total and a legend listing each slice's value and share.
 *
 * Use when: you need to show how one total splits into a handful of parts (traffic sources, plan mix, ticket categories).
 *
 * Usage:
 * ```tsx
 * <DonutBreakdown
 *   title="Traffic sources"
 *   centerLabel="Sessions"
 *   segments={[
 *     { label: "Organic", value: 4210 },
 *     { label: "Direct", value: 2380, opacity: 0.6 },
 *     { label: "Referral", value: 940, tone: "success" },
 *   ]}
 * />
 * <DonutBreakdown title="Plan mix" segments={[]} state="error" onRetry={refetch} />
 * ```
 */
import * as React from "react";
import { AlertTriangle, PieChart, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

export type DonutTone = "accent" | "success" | "warning" | "danger" | "muted";

export type DonutSegment = {
  label: string;
  value: number;
  /** Defaults to accent. */
  tone?: DonutTone;
  /** 0–1, for shades of one tone. Defaults to 1. */
  opacity?: number;
  /** Pre-formatted value for the legend; defaults to the number with separators. */
  display?: string;
};

export type DonutBreakdownProps = {
  segments: DonutSegment[];
  title?: string;
  /** Small text above the legend on the right of the title, e.g. "Last 30 days". */
  meta?: string;
  /** Centre value; defaults to the formatted sum of segments. */
  total?: string;
  centerLabel?: string;
  prefix?: string;
  suffix?: string;
  /** Gap between slices, in percent of the circle. Defaults to 1.2. */
  gap?: number;
  /** Ring thickness relative to a 120-unit box. Defaults to 14. */
  thickness?: number;
  /** ready (default), loading, empty or error. Empty data shows the empty state too. */
  state?: "ready" | "loading" | "empty" | "error";
  /** Error message for state="error". */
  error?: string;
  /** Message for state="empty" or when there is no data. */
  empty?: string;
  onRetry?: () => void;
  className?: string;
};

const stroke: Record<DonutTone, string> = {
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  muted: "text-foreground/25",
};

const dot: Record<DonutTone, string> = {
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  muted: "bg-foreground/25",
};

const fmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** Loading skeleton, empty note or error with retry, sized like the chart it replaces. */
function ChartStatus({
  state,
  height,
  error,
  empty,
  onRetry,
  icon,
  skeleton,
}: {
  state: "loading" | "empty" | "error";
  height: number;
  error: string;
  empty: string;
  onRetry?: () => void;
  icon: React.ReactNode;
  skeleton: React.ReactNode;
}) {
  if (state === "loading")
    return (
      <div aria-busy className="relative" style={{ minHeight: height }}>
        <span className="sr-only">Loading chart</span>
        {skeleton}
      </div>
    );
  const failed = state === "error";
  return (
    <div
      role={failed ? "alert" : undefined}
      className="flex flex-col items-center justify-center gap-2 rounded-[calc(var(--radius)*0.7)] border border-dashed border-border bg-surface px-6 text-center"
      style={{ minHeight: height }}
    >
      <span
        aria-hidden
        className={cn("flex size-9 items-center justify-center rounded-full [&>svg]:size-4", failed ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted")}
      >
        {failed ? <AlertTriangle /> : icon}
      </span>
      <p className={cn("max-w-xs text-[13px]", failed ? "text-foreground" : "text-muted")}>{failed ? error : empty}</p>
      {failed && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <RotateCw aria-hidden className="size-3.5" /> Try again
        </button>
      )}
    </div>
  );
}

export function DonutBreakdown({
  segments,
  title,
  meta,
  total,
  centerLabel = "Total",
  prefix = "",
  suffix = "",
  gap = 1.2,
  thickness = 14,
  state = "ready",
  error = "The data didn't load. Check your connection and try again.",
  empty = "No data for this period yet.",
  onRetry,
  className,
}: DonutBreakdownProps) {
  const sum = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const r = 60 - thickness / 2 - 1;
  const shown = segments.filter((s) => s.value > 0);
  const g = shown.length > 1 ? gap : 0;
  const pct = (v: number) => (sum > 0 ? (Math.max(0, v) / sum) * 100 : 0);
  const pctText = (v: number) => {
    const p = pct(v);
    return `${p > 0 && p < 1 ? p.toFixed(1) : Math.round(p)}%`;
  };
  const valueText = (s: DonutSegment) => s.display ?? `${prefix}${fmt.format(s.value)}${suffix}`;
  const totalText = total ?? `${prefix}${fmt.format(sum)}${suffix}`;
  const summary = `${title ?? "Breakdown"}: ${totalText} ${centerLabel.toLowerCase()}. ${segments
    .map((s) => `${s.label} ${valueText(s)} (${pctText(s.value)})`)
    .join(", ")}.`;

  const arcs = shown.map((s, i) => ({
    s,
    len: pct(s.value),
    start: shown.slice(0, i).reduce((acc, x) => acc + pct(x.value), 0),
  }));

  const status = state === "ready" && sum <= 0 ? "empty" : state;
  if (status !== "ready") {
    return (
      <section
        aria-label={title ?? "Breakdown"}
        className={cn("flex w-full min-w-0 flex-col gap-4 rounded-ui border border-border bg-surface p-4 shadow-ui", className)}
      >
        {(title || meta) && (
          <header className="flex items-baseline justify-between gap-3">
            {title && <h3 className="truncate text-[13px] font-semibold text-foreground">{title}</h3>}
            {meta && <span className="shrink-0 text-xs text-muted">{meta}</span>}
          </header>
        )}
        <ChartStatus
          state={status}
          height={176}
          error={error}
          empty={empty}
          onRetry={onRetry}
          icon={<PieChart />}
          skeleton={
            <div aria-hidden className="flex flex-col items-center gap-5 sm:flex-row">
              <span
                className="aspect-square w-full max-w-44 shrink-0 animate-pulse rounded-full border-[14px] border-surface-2 motion-reduce:animate-none sm:w-40"
              />
              <div className="flex w-full flex-1 flex-col gap-3">
                {[80, 64, 72, 50].map((w) => (
                  <span key={w} className="block h-3 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          }
        />
      </section>
    );
  }

  return (
    <section
      aria-label={title ?? "Breakdown"}
      className={cn("flex w-full min-w-0 flex-col gap-4 rounded-ui border border-border bg-surface p-4 shadow-ui", className)}
    >
      {(title || meta) && (
        <header className="flex items-baseline justify-between gap-3">
          {title && <h3 className="truncate text-[13px] font-semibold text-foreground">{title}</h3>}
          {meta && <span className="shrink-0 text-xs text-muted">{meta}</span>}
        </header>
      )}
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <div className="relative aspect-square w-full max-w-44 shrink-0 sm:w-40">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90 overflow-visible" role="img" aria-label={summary}>
            <title>{summary}</title>
            <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth={thickness} className="text-foreground/6" />
            {arcs.map(({ s, start, len }) => {
              const visible = Math.max(0.0001, len - g);
              return (
                <circle
                  key={s.label}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={s.opacity ?? 1}
                  strokeWidth={thickness}
                  pathLength={100}
                  strokeDasharray={`${visible} ${100 - visible}`}
                  strokeDashoffset={-(start + g / 2)}
                  className={cn(stroke[s.tone ?? "accent"], "transition-[stroke-width] hover:[stroke-width:17]")}
                >
                  <title>{`${s.label}: ${valueText(s)} (${pctText(s.value)})`}</title>
                </circle>
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="display text-2xl leading-none text-foreground tabular-nums">{totalText}</span>
            <span className="mt-1 text-[11px] text-muted">{centerLabel}</span>
          </div>
        </div>
        <ul className="flex w-full min-w-0 flex-1 flex-col divide-y divide-border">
          {segments.map((s) => (
            <li key={s.label} className="flex items-center gap-2.5 py-2 text-[13px] first:pt-0 last:pb-0">
              <span
                aria-hidden
                className={cn("size-2.5 shrink-0 rounded-[3px]", dot[s.tone ?? "accent"])}
                style={{ opacity: s.opacity ?? 1 }}
              />
              <span className="min-w-0 flex-1 truncate text-foreground">{s.label}</span>
              <span className="shrink-0 font-medium text-foreground tabular-nums">{valueText(s)}</span>
              <span className="w-11 shrink-0 rounded-pill bg-surface-2 px-1.5 py-0.5 text-center text-[11px] text-muted tabular-nums">
                {pctText(s.value)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
