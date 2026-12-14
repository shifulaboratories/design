/**
 * ActivityHeatmap: a calendar grid of weeks × days with five intensity levels, month and weekday labels, a legend and a summary line.
 *
 * Use when: you need to show daily activity over months (deploys, commits, orders, logins) and make streaks and quiet spells visible.
 *
 * Usage:
 * ```tsx
 * <ActivityHeatmap
 *   title="Deploys"
 *   startDate="2026-01-04"
 *   values={seededActivity(26, 7)}
 *   unit="deploys"
 *   unitSingular="deploy"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type ActivityHeatmapProps = {
  /** Daily counts, oldest first, one per day starting at `startDate`. Rows run day by day, columns week by week. */
  values: number[];
  /** ISO date (YYYY-MM-DD) of the first value; it lands in the top row. Use a Sunday for a Sun–Sat grid. */
  startDate: string;
  /** Number of week columns. Defaults to ceil(values.length / 7). */
  weeks?: number;
  title?: string;
  /** Muted text right of the title, e.g. "Jan – Jun 2026". */
  meta?: string;
  /** Plural noun used in tooltips and the summary. */
  unit?: string;
  unitSingular?: string;
  /** Four ascending lower bounds for levels 1–4. Defaults to quarters of the busiest day. */
  thresholds?: [number, number, number, number];
  /** Replaces the computed summary line. */
  summary?: React.ReactNode;
  className?: string;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LEVELS = ["bg-foreground/6", "bg-accent/20", "bg-accent/45", "bg-accent/70", "bg-accent"];
const fmt = new Intl.NumberFormat("en-US");

/**
 * Deterministic demo data: busier weekdays, quieter weekends, a gentle upward trend and a few days off.
 * Same seed, same numbers on server and client.
 */
export function seededActivity(weeks: number, seed = 1): number[] {
  let a = seed >>> 0 || 1;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out: number[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const weekend = i % 7 === 0 || i % 7 === 6;
    const trend = 0.6 + (i / (weeks * 7)) * 0.8;
    const r = rand();
    if (r < (weekend ? 0.55 : 0.08)) out.push(0);
    else out.push(Math.round((weekend ? 2 : 6) * trend * (0.3 + rand() * 1.7)));
  }
  return out;
}

function parseISO(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function ActivityHeatmap({
  values,
  startDate,
  weeks,
  title,
  meta,
  unit = "events",
  unitSingular,
  thresholds,
  summary,
  className,
}: ActivityHeatmapProps) {
  const cols = weeks ?? Math.max(1, Math.ceil(values.length / 7));
  const start = parseISO(startDate);
  const dateAt = (i: number) => new Date(start + i * 86400000);
  const startDow = dateAt(0).getUTCDay();
  const max = Math.max(0, ...values);
  const t = thresholds ?? [1, Math.max(2, max * 0.25), Math.max(3, max * 0.5), Math.max(4, max * 0.75)];
  const level = (v: number) => (v <= 0 ? 0 : v >= t[3] ? 4 : v >= t[2] ? 3 : v >= t[1] ? 2 : v >= t[0] ? 1 : 0);
  const one = unitSingular ?? unit;
  const label = (v: number) => `${fmt.format(v)} ${v === 1 ? one : unit}`;
  const longDate = (d: Date) =>
    `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;

  // Month labels: at the first column whose first day starts a new month.
  const months: { col: number; text: string }[] = [];
  for (let w = 0; w < cols; w++) {
    const d = dateAt(w * 7);
    const prev = w > 0 ? dateAt((w - 1) * 7) : null;
    if (!prev || prev.getUTCMonth() !== d.getUTCMonth()) months.push({ col: w, text: MONTHS[d.getUTCMonth()] });
  }
  if (months.length > 1 && months[1].col - months[0].col < 3) months.shift();

  // Summary numbers.
  const total = values.reduce((s, v) => s + Math.max(0, v), 0);
  const active = values.filter((v) => v > 0).length;
  let streak = 0;
  let run = 0;
  for (const v of values) {
    run = v > 0 ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  const busiest = values.indexOf(max);
  const auto = `${label(total)} in ${cols} weeks · ${active} active days · longest streak ${streak} ${streak === 1 ? "day" : "days"}`;
  const aria = `${title ? `${title}: ` : ""}${auto}${busiest >= 0 && max > 0 ? `. Busiest day ${longDate(dateAt(busiest))} with ${label(max)}` : ""}.`;

  return (
    <section
      aria-label={title ?? "Activity"}
      className={cn("flex w-full min-w-0 flex-col gap-3 rounded-ui border border-border bg-surface p-4 shadow-ui", className)}
    >
      {(title || meta) && (
        <header className="flex items-baseline justify-between gap-3">
          {title && <h3 className="truncate text-[13px] font-semibold text-foreground">{title}</h3>}
          {meta && <span className="shrink-0 text-xs text-muted">{meta}</span>}
        </header>
      )}

      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div
          role="img"
          aria-label={aria}
          className="grid gap-[3px] text-[10px] leading-none text-muted"
          style={{
            gridTemplateColumns: `auto repeat(${cols}, minmax(10px, 1fr))`,
            minWidth: `${cols * 13 + 28}px`,
          }}
        >
          {months.map((m) => (
            <span key={m.col} className="whitespace-nowrap pb-1" style={{ gridColumn: `${m.col + 2} / span ${Math.min(3, cols - m.col)}`, gridRow: 1 }}>
              {m.text}
            </span>
          ))}
          {DAYS.map((_, r) => {
            const dow = (startDow + r) % 7;
            return (
              <span
                key={r}
                className="flex items-center pr-1.5"
                style={{ gridColumn: 1, gridRow: r + 2 }}
              >
                {r % 2 === 1 ? DAYS[dow] : ""}
              </span>
            );
          })}
          {Array.from({ length: cols * 7 }, (_, i) => {
            const w = Math.floor(i / 7);
            const r = i % 7;
            const has = i < values.length;
            const v = has ? values[i] : 0;
            return (
              <span
                key={i}
                title={has ? `${label(v)} on ${longDate(dateAt(i))}` : undefined}
                className={cn("aspect-square rounded-[3px]", has ? LEVELS[level(v)] : "bg-transparent")}
                style={{ gridColumn: w + 2, gridRow: r + 2 }}
              />
            );
          })}
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-muted">
        <p className="tabular-nums">{summary ?? auto}</p>
        <div className="flex items-center gap-1.5" aria-hidden>
          <span>Less</span>
          {LEVELS.map((c) => (
            <span key={c} className={cn("size-2.5 rounded-[3px]", c)} />
          ))}
          <span>More</span>
        </div>
      </footer>
    </section>
  );
}
