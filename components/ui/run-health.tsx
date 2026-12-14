/**
 * RunHealth: a status-page style strip for each automation: one bar per day coloured by how its runs went,
 * with the success rate and run count on the right and a legend underneath.
 *
 * Use when: an ops or automation dashboard needs to show at a glance which workflows are healthy and which
 * have been failing lately. For a row-by-row list of individual runs, use a run log table instead.
 *
 * Usage:
 * ```tsx
 * <RunHealth
 *   days={30}
 *   workflows={[
 *     { name: "Invoice reminders", runs: 912, history: ["ok", "ok", "partial", "ok", "failed", "idle"] },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type RunDay = "ok" | "partial" | "failed" | "idle";

export type RunHealthWorkflow = {
  name: string;
  /** One entry per day, oldest first. Shorter histories are padded with "idle" at the start. */
  history: RunDay[];
  /** Total runs in the window. */
  runs: number;
  /** Optional app or owner line under the name. */
  meta?: string;
};

export type RunHealthProps = {
  workflows: RunHealthWorkflow[];
  /** Number of days shown. Defaults to 30. */
  days?: number;
  title?: string;
  className?: string;
};

const dayStyle: Record<RunDay, string> = {
  ok: "bg-success",
  partial: "bg-warning",
  failed: "bg-danger",
  idle: "bg-border",
};

const dayLabel: Record<RunDay, string> = {
  ok: "All runs succeeded",
  partial: "Some runs failed",
  failed: "Most runs failed",
  idle: "No runs",
};

function rate(history: RunDay[]) {
  const active = history.filter((d) => d !== "idle");
  if (!active.length) return null;
  const score = active.reduce((n, d) => n + (d === "ok" ? 1 : d === "partial" ? 0.5 : 0), 0);
  return (score / active.length) * 100;
}

export function RunHealth({ workflows, days = 30, title = "Automation health", className }: RunHealthProps) {
  return (
    <section
      className={cn("w-full max-w-3xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}
      aria-label={title}
    >
      <header className="flex items-baseline justify-between gap-3 px-2.5 pt-1.5 pb-2.5">
        <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
        <span className="text-xs text-muted">Last {days} days</span>
      </header>
      <ul className="flex flex-col divide-y divide-border rounded-ui border border-border bg-surface shadow-ui">
        {workflows.map((w) => {
          const hist = w.history.slice(-days);
          const padded: RunDay[] = [...Array(Math.max(0, days - hist.length)).fill("idle"), ...hist];
          const r = rate(padded);
          const tone = r === null ? "text-muted" : r >= 98 ? "text-success" : r >= 90 ? "text-warning" : "text-danger";
          return (
            <li key={w.name} className="grid grid-cols-1 gap-2 px-3.5 py-3 sm:grid-cols-[10rem_1fr_auto] sm:items-center sm:gap-4">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{w.name}</p>
                {w.meta && <p className="truncate text-xs text-muted">{w.meta}</p>}
              </div>
              <div className="flex h-7 items-stretch gap-[2px]" role="img" aria-label={`${w.name}: ${r === null ? "no runs" : `${r.toFixed(1)}% healthy`} over ${days} days`}>
                {padded.map((d, i) => (
                  <span
                    key={i}
                    title={`${days - i === 1 ? "Today" : `${days - i - 1} days ago`}: ${dayLabel[d]}`}
                    className={cn("min-w-[3px] flex-1 rounded-[2px] transition-opacity hover:opacity-70", dayStyle[d])}
                  />
                ))}
              </div>
              <div className="flex items-baseline gap-3 text-right tabular-nums sm:block">
                <p className={cn("text-[13px] font-semibold", tone)}>{r === null ? "–" : `${r.toFixed(1)}%`}</p>
                <p className="text-xs text-muted">{w.runs.toLocaleString("en-US")} runs</p>
              </div>
            </li>
          );
        })}
      </ul>
      <footer className="flex flex-wrap gap-x-4 gap-y-1 px-2.5 pt-2.5 pb-1 text-xs text-muted">
        {(Object.keys(dayStyle) as RunDay[]).map((d) => (
          <span key={d} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-[2px]", dayStyle[d])} aria-hidden />
            {dayLabel[d]}
          </span>
        ))}
      </footer>
    </section>
  );
}
