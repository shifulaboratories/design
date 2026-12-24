/**
 * ConversionFunnel: funnel steps as shrinking bars in a grey tray, each with its count, share of the first step and the drop-off from the step before.
 *
 * Use when: you need to show how many users make it through a sequence (visit, sign up, activate, pay) and where they fall out.
 *
 * Usage:
 * ```tsx
 * <ConversionFunnel
 *   title="Trial funnel"
 *   steps={[
 *     { label: "Visited", count: 48210 },
 *     { label: "Signed up", count: 6120 },
 *     { label: "Activated", count: 2874 },
 *     { label: "Paid", count: 611 },
 *   ]}
 * />
 * <ConversionFunnel title="Trial funnel" steps={[]} state="empty" empty="No trials started yet." />
 * ```
 */
import * as React from "react";
import { AlertTriangle, ArrowDownRight, Filter, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

export type FunnelStep = {
  label: string;
  count: number;
  /** Optional small icon shown in a tinted tile before the label. */
  icon?: React.ReactNode;
  /** Pre-formatted count; defaults to the number with separators. */
  display?: string;
};

export type ConversionFunnelProps = {
  steps: FunnelStep[];
  title?: string;
  /** Muted text after the title, e.g. "Last 30 days". */
  meta?: string;
  /** Hide the overall conversion chip in the header. */
  hideOverall?: boolean;
  /** Height of the bar area on wide screens, in px. Defaults to 140. */
  barHeight?: number;
  /** ready (default), loading, empty or error. Empty data shows the empty state too. */
  state?: "ready" | "loading" | "empty" | "error";
  /** Error message for state="error". */
  error?: string;
  /** Message for state="empty" or when there is no data. */
  empty?: string;
  onRetry?: () => void;
  className?: string;
};

const fmt = new Intl.NumberFormat("en-US");

function pctText(p: number) {
  if (p >= 10 || p === 0) return `${Math.round(p)}%`;
  return `${p.toFixed(1)}%`;
}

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

export function ConversionFunnel({
  steps,
  title,
  meta,
  hideOverall,
  barHeight = 140,
  state = "ready",
  error = "The data didn't load. Check your connection and try again.",
  empty = "No data for this period yet.",
  onRetry,
  className,
}: ConversionFunnelProps) {
  const first = Math.max(0, steps[0]?.count ?? 0);
  const share = (c: number) => (first > 0 ? (Math.max(0, c) / first) * 100 : 0);
  const last = steps[steps.length - 1];
  const overall = last ? share(last.count) : 0;
  const summary = `${title ?? "Conversion funnel"}: ${steps
    .map((s) => `${s.label} ${s.display ?? fmt.format(s.count)} (${pctText(share(s.count))})`)
    .join(", ")}.`;

  const status = state === "ready" && (steps.length === 0 || first === 0) ? "empty" : state;
  if (status !== "ready") {
    return (
      <section
        aria-label={title ?? "Conversion funnel"}
        className={cn("@container w-full min-w-0 rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className)}
      >
        {(title || meta) && (
          <header className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2.5 pt-1.5 pb-2.5">
            {title && <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>}
            {meta && <span className="text-xs text-muted">{meta}</span>}
          </header>
        )}
        <ChartStatus
          state={status}
          height={barHeight + 90}
          error={error}
          empty={empty}
          onRetry={onRetry}
          icon={<Filter />}
          skeleton={
            <div aria-hidden className="grid grid-cols-1 gap-1.5 @xl:grid-flow-col @xl:auto-cols-fr @xl:grid-cols-none">
              {[100, 62, 38, 18].map((h) => (
                <div key={h} className="flex flex-col gap-3 rounded-ui border border-border bg-surface p-3.5 shadow-ui">
                  <span className="block h-3 w-16 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
                  <span className="block h-6 w-20 animate-pulse rounded-[6px] bg-surface-2 motion-reduce:animate-none" />
                  <div className="relative hidden rounded-[8px] bg-foreground/5 @xl:block" style={{ height: barHeight }}>
                    <span className="absolute inset-x-0 bottom-0 animate-pulse rounded-[8px] bg-surface-2 motion-reduce:animate-none" style={{ height: `${h}%` }} />
                  </div>
                </div>
              ))}
            </div>
          }
        />
      </section>
    );
  }

  return (
    <section
      aria-label={title ?? "Conversion funnel"}
      className={cn("@container w-full min-w-0 rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className)}
    >
      {(title || meta || !hideOverall) && (
        <header className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2.5 pt-1.5 pb-2.5">
          {title && <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>}
          {meta && <span className="text-xs text-muted">{meta}</span>}
          {!hideOverall && steps.length > 1 && (
            <span className="ml-auto rounded-pill border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-accent tabular-nums">
              {pctText(overall)} overall
            </span>
          )}
        </header>
      )}
      <ol aria-label={summary} className="grid grid-cols-1 gap-1.5 @xl:grid-flow-col @xl:grid-cols-none @xl:auto-cols-fr">
        {steps.map((s, i) => {
          const p = share(s.count);
          const prev = i > 0 ? steps[i - 1].count : 0;
          const drop = i > 0 && prev > 0 ? ((prev - s.count) / prev) * 100 : null;
          return (
            <li
              key={s.label + i}
              className="relative flex min-w-0 flex-col gap-3 rounded-ui border border-border bg-surface p-3.5 shadow-ui"
            >
              <div className="flex min-w-0 items-center gap-2">
                {s.icon && (
                  <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-md bg-accent/12 text-accent [&>svg]:size-3">
                    {s.icon}
                  </span>
                )}
                <span className="truncate text-xs text-muted">{s.label}</span>
              </div>
              <div className="flex items-baseline gap-2 pr-16 @xl:pr-0">
                <span className="display text-2xl leading-none text-foreground tabular-nums">{s.display ?? fmt.format(s.count)}</span>
                <span className="text-xs text-muted tabular-nums">{pctText(p)}</span>
              </div>

              {/* Wide: vertical bar */}
              <div aria-hidden className="relative hidden rounded-[8px] bg-foreground/5 @xl:block" style={{ height: barHeight }}>
                <span
                  className="absolute inset-x-0 bottom-0 rounded-[8px] bg-accent"
                  style={{ height: `${p}%`, opacity: 1 - i * (0.5 / Math.max(1, steps.length - 1)), minHeight: s.count > 0 ? 3 : 0 }}
                />
              </div>
              {/* Narrow: horizontal bar */}
              <div aria-hidden className="h-2 overflow-hidden rounded-pill bg-foreground/5 @xl:hidden">
                <span
                  className="block h-full rounded-pill bg-accent"
                  style={{ width: `${p}%`, opacity: 1 - i * (0.5 / Math.max(1, steps.length - 1)), minWidth: s.count > 0 ? 3 : 0 }}
                />
              </div>

              {drop !== null && (
                <span
                  className="absolute right-3.5 top-3 z-10 rounded-pill bg-surface @xl:top-auto @xl:right-auto @xl:bottom-[var(--chip-bottom)] @xl:left-0 @xl:-translate-x-1/2 @xl:shadow-ui"
                  style={{ "--chip-bottom": `calc(${barHeight / 2}px + 0.875rem)` } as React.CSSProperties}
                >
                  <span className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-pill bg-danger/10 px-1.5 py-0.5 text-[11px] font-medium text-danger tabular-nums">
                    <ArrowDownRight aria-hidden className="size-3" />
                    <span className="sr-only">Drop-off from {steps[i - 1].label}:</span>
                    {pctText(drop)}
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
