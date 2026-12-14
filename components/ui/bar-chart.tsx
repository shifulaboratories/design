"use client";
/**
 * BarChart: a card with a title, headline value and rounded vertical bars (single or stacked), or horizontal ranked bars for "top X" lists.
 *
 * Use when: you need to compare amounts across days, plans or regions, or rank items like top pages, referrers or products.
 *
 * Usage:
 * ```tsx
 * <BarChart title="Orders" value="1,284" bars={[{ label: "Mon", value: 182 }, { label: "Tue", value: 204 }]} />
 * <BarChart
 *   title="Signups by plan"
 *   series={[{ name: "Pro" }, { name: "Free", opacity: 0.35 }]}
 *   bars={[{ label: "W1", values: [40, 120] }, { label: "W2", values: [52, 131] }]}
 * />
 * <BarChart layout="horizontal" title="Top pages" bars={[{ label: "/pricing", value: 4210 }, { label: "/docs", value: 3120 }]} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type BarTone = "accent" | "success" | "warning" | "danger" | "muted";

export type BarSeries = {
  name: string;
  tone?: BarTone;
  /** 0–1. Defaults to 1. */
  opacity?: number;
};

export type BarDatum = {
  label: string;
  /** Single-series value. */
  value?: number;
  /** Stacked values, one per entry in `series` (bottom first). */
  values?: number[];
  /** Horizontal layout only: makes the row a link. */
  href?: string;
  /** Horizontal layout only: muted text after the label, e.g. a page title. */
  hint?: string;
};

export type BarChartProps = {
  bars: BarDatum[];
  title?: string;
  /** Headline value under the title, pre-formatted. */
  value?: string;
  /** Muted line next to the value. */
  caption?: string;
  /** Stacked series definitions. Omit for a single series. */
  series?: BarSeries[];
  layout?: "vertical" | "horizontal";
  /** Bar highlighted when nothing is hovered. Defaults to the last bar (vertical) or none (horizontal). */
  highlight?: number;
  prefix?: string;
  suffix?: string;
  /** Vertical plot height in px. Defaults to 160. */
  height?: number;
  /** Column header for the value in horizontal layout. */
  valueHeader?: string;
  /** Column header for the label in horizontal layout. */
  labelHeader?: string;
  className?: string;
};

const fill: Record<BarTone, string> = {
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  muted: "bg-foreground/25",
};

const fmtFull = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const fmtCompact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function totalOf(b: BarDatum) {
  return b.values ? b.values.reduce((s, v) => s + Math.max(0, v), 0) : Math.max(0, b.value ?? 0);
}

function niceTop(max: number) {
  if (max <= 0) return 1;
  const raw = max / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag * 4;
}

export function BarChart({
  bars,
  title,
  value,
  caption,
  series,
  layout = "vertical",
  highlight,
  prefix = "",
  suffix = "",
  height = 160,
  valueHeader = "Visitors",
  labelHeader = "Page",
  className,
}: BarChartProps) {
  const [hover, setHover] = React.useState<number | null>(null);
  const fmt = (v: number) => `${prefix}${fmtFull.format(v)}${suffix}`;
  const totals = bars.map(totalOf);
  const max = Math.max(0, ...totals);
  const stacked = !!series && series.length > 0;
  const active = hover ?? (layout === "vertical" ? (highlight ?? bars.length - 1) : (highlight ?? null));
  const summary = `${title ?? "Bar chart"}: ${bars.map((b, i) => `${b.label} ${fmt(totals[i])}`).join(", ")}.`;

  const header = (title || value || stacked) && (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {title && <h3 className="truncate text-xs text-muted">{title}</h3>}
        {value && (
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
            <span className="display text-[28px] leading-none text-foreground tabular-nums sm:text-3xl">{value}</span>
            {caption && <span className="text-xs text-muted">{caption}</span>}
          </p>
        )}
      </div>
      {stacked && (
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {series!.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2 rounded-[3px]", fill[s.tone ?? "accent"])} style={{ opacity: s.opacity ?? 1 }} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
    </header>
  );

  if (layout === "horizontal") {
    const top = max || 1;
    return (
      <section
        aria-label={title ?? "Ranked bars"}
        className={cn("flex w-full min-w-0 flex-col gap-3 rounded-ui border border-border bg-surface p-4 shadow-ui", className)}
      >
        {header}
        <div className="flex items-center justify-between px-2 text-[11px] font-medium text-muted">
          <span>{labelHeader}</span>
          <span>{valueHeader}</span>
        </div>
        <ol className="-mt-1 flex flex-col gap-1" onPointerLeave={() => setHover(null)}>
          {bars.map((b, i) => {
            const pct = (totals[i] / top) * 100;
            const on = active === i;
            const inner = (
              <>
                <span
                  aria-hidden
                  className={cn("absolute inset-y-0 left-0 rounded-[6px] transition-colors", on ? "bg-accent/20" : "bg-accent/10")}
                  style={{ width: `${pct}%` }}
                />
                <span className="relative flex min-w-0 items-baseline gap-2">
                  <span className="truncate font-medium text-foreground">{b.label}</span>
                  {b.hint && <span className="hidden truncate text-muted sm:inline">{b.hint}</span>}
                </span>
                <span className="relative shrink-0 font-medium text-foreground tabular-nums">{fmt(totals[i])}</span>
              </>
            );
            const cls =
              "relative flex h-8 items-center justify-between gap-3 rounded-[6px] px-2 text-[13px] focus-visible:outline-2 focus-visible:outline-accent";
            return (
              <li key={b.label + i} onPointerEnter={() => setHover(i)}>
                {b.href ? (
                  <a href={b.href} className={cls} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
                    {inner}
                  </a>
                ) : (
                  <div className={cls}>{inner}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  const top = niceTop(max);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);

  return (
    <section
      aria-label={title ?? "Bar chart"}
      className={cn("flex w-full min-w-0 flex-col gap-4 rounded-ui border border-border bg-surface p-4 shadow-ui", className)}
    >
      {header}
      <div className="flex gap-2">
        <div className="relative w-8 shrink-0 text-right text-[11px] text-muted tabular-nums" style={{ height }} aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2 leading-none" style={{ top: `${100 - (t / top) * 100}%` }}>
              {prefix}
              {fmtCompact.format(t)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative" style={{ height }}>
            {ticks.map((t) => (
              <span
                key={t}
                aria-hidden
                className={cn("absolute inset-x-0 border-t", t === 0 ? "border-border" : "border-dashed border-border/70")}
                style={{ top: `${100 - (t / top) * 100}%` }}
              />
            ))}
            <ul
              aria-label={summary}
              className="absolute inset-0 flex items-end gap-[3%] px-[1.5%]"
              onPointerLeave={() => setHover(null)}
            >
              {bars.map((b, i) => {
                const on = active === i;
                const h = (totals[i] / top) * 100;
                return (
                  <li
                    key={b.label + i}
                    tabIndex={0}
                    aria-label={
                      stacked
                        ? `${b.label}: ${fmt(totals[i])} (${series!.map((s, k) => `${s.name} ${fmt(b.values?.[k] ?? 0)}`).join(", ")})`
                        : `${b.label}: ${fmt(totals[i])}`
                    }
                    onPointerEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className="relative flex h-full min-w-0 flex-1 items-end justify-center rounded-t-[6px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {on && (
                      <span
                        aria-hidden
                        className="absolute z-10 -translate-y-full whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 text-[11px] font-medium text-background tabular-nums shadow-ui"
                        style={{ bottom: `calc(${h}% + 6px)` }}
                      >
                        {fmt(totals[i])}
                      </span>
                    )}
                    <span
                      aria-hidden
                      className={cn(
                        "flex w-full max-w-10 flex-col-reverse overflow-hidden rounded-t-[6px] transition-opacity",
                        !stacked && (on ? "bg-accent" : "bg-accent/25"),
                        stacked && !on && "opacity-45",
                      )}
                      style={{ height: `${h}%`, minHeight: totals[i] > 0 ? 2 : 0 }}
                    >
                      {stacked &&
                        series!.map((s, k) => {
                          const v = Math.max(0, b.values?.[k] ?? 0);
                          return (
                            <span
                              key={s.name}
                              className={cn("w-full shrink-0 border-t border-surface first:border-t-0", fill[s.tone ?? "accent"])}
                              style={{
                                height: totals[i] ? `${(v / totals[i]) * 100}%` : 0,
                                opacity: s.opacity ?? 1,
                              }}
                            />
                          );
                        })}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div aria-hidden className="mt-2 flex gap-[3%] px-[1.5%] text-[11px] text-muted">
            {bars.map((b, i) => (
              <span
                key={b.label + i}
                className={cn("min-w-0 flex-1 whitespace-nowrap text-center", active === i && "font-medium text-foreground")}
              >
                {/* Crowded axes label every other bar, plus the active one. */}
                {bars.length <= 8 || i % 2 === (bars.length - 1) % 2 || active === i ? b.label : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
