/**
 * HoursSaved: an ROI card for automation. A big "hours saved" number, its value in money at an hourly rate,
 * a full-time-equivalent note, and a bar per automation showing where the time came from.
 * Hours are worked out from runs × minutes saved per run, so the maths is visible and honest.
 *
 * Use when: proving the payoff of automations on a dashboard, in a client report, or on a case-study or
 * landing page ("saved 412 hours this quarter").
 *
 * Usage:
 * ```tsx
 * <HoursSaved
 *   period="This quarter"
 *   hourlyRate={45}
 *   items={[
 *     { name: "Invoice reminders", runs: 912, minutesPerRun: 6 },
 *     { name: "Lead routing", runs: 1284, minutesPerRun: 4 },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type HoursSavedItem = {
  name: string;
  runs: number;
  /** Minutes of manual work one run replaces. */
  minutesPerRun: number;
};

export type HoursSavedProps = {
  items: HoursSavedItem[];
  /** Label for the window, like "This quarter". */
  period?: string;
  /** Loaded cost of an hour of staff time. Omit to hide the money line. */
  hourlyRate?: number;
  currency?: string;
  /** Working hours in the period per full-time person, for the FTE note. Omit to hide it. */
  fteHours?: number;
  /** Optional change vs the previous period, like "+18% vs last quarter". */
  change?: string;
  title?: string;
  className?: string;
};

const fmt = (n: number, digits = 0) => n.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });

export function HoursSaved({
  items,
  period = "This month",
  hourlyRate,
  currency = "USD",
  fteHours,
  change,
  title = "Time saved by automation",
  className,
}: HoursSavedProps) {
  const rows = items
    .map((i) => ({ ...i, hours: (i.runs * i.minutesPerRun) / 60 }))
    .sort((a, b) => b.hours - a.hours);
  const total = rows.reduce((n, r) => n + r.hours, 0);
  const max = Math.max(1, ...rows.map((r) => r.hours));
  const money =
    hourlyRate !== undefined
      ? new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(total * hourlyRate)
      : null;

  return (
    <section
      className={cn("w-full max-w-md rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}
      aria-label={title}
    >
      <header className="flex items-baseline justify-between gap-3 px-2.5 pt-1.5 pb-2.5">
        <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
        <span className="text-xs text-muted">{period}</span>
      </header>
      <div className="rounded-ui border border-border bg-surface p-4 shadow-ui">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[40px] leading-none font-semibold tracking-tight tabular-nums">
              {fmt(total)}
              <span className="ml-1 text-base font-medium text-muted">hrs</span>
            </p>
            {change && (
              <p className="mt-2 inline-flex items-center gap-1 rounded-pill bg-success/12 px-2 py-0.5 text-xs font-medium text-success">
                <TrendingUp className="size-3" aria-hidden />
                {change}
              </p>
            )}
          </div>
          <dl className="text-right text-xs text-muted">
            {money && (
              <div>
                <dt className="sr-only">Value</dt>
                <dd>
                  <span className="text-[15px] font-semibold text-foreground tabular-nums">{money}</span> in staff time
                </dd>
              </div>
            )}
            {fteHours ? (
              <div className="mt-0.5">
                <dt className="sr-only">Full-time equivalent</dt>
                <dd className="tabular-nums">≈ {fmt(total / fteHours, 1)} full-time people</dd>
              </div>
            ) : null}
          </dl>
        </div>
        <ul className="mt-5 flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.name}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="truncate font-medium">{r.name}</span>
                <span className="shrink-0 text-muted tabular-nums">{fmt(r.hours)} h</span>
              </div>
              <div className="mt-1 h-1.5 rounded-pill bg-surface-2">
                <div className="h-full rounded-pill bg-accent" style={{ width: `${(r.hours / max) * 100}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-muted tabular-nums">
                {fmt(r.runs)} runs × {fmt(r.minutesPerRun, r.minutesPerRun % 1 ? 1 : 0)} min
              </p>
            </li>
          ))}
        </ul>
      </div>
      {hourlyRate !== undefined && (
        <p className="px-2.5 pt-2 pb-1 text-[11px] text-muted">
          Valued at {new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(hourlyRate)}/hour.
        </p>
      )}
    </section>
  );
}
