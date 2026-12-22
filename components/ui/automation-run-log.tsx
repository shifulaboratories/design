"use client";
/**
 * AutomationRunLog: the run history for workflows and automations. A success-rate header,
 * status filter tabs with counts, and rows that expand into a step-by-step trace with timings,
 * the failing step's error and a retry button. Has loading, empty and error states.
 *
 * Use when: an ops tool, integration or automation platform needs to show what ran, what
 * failed and why, so someone can fix and re-run it without opening logs.
 *
 * Usage:
 * ```tsx
 * <AutomationRunLog
 *   runs={[
 *     {
 *       id: "r1", workflow: "New lead → CRM", trigger: "Webflow form", status: "failed", startedAt: "09:42", duration: "2.1s",
 *       steps: [{ name: "Find contact", status: "success", duration: "180ms" }, { name: "Create deal", status: "failed", detail: "Missing amount" }],
 *       error: "HubSpot: property 'amount' is required",
 *     },
 *   ]}
 *   onRetry={(id) => api.retry(id)}
 * />
 * ```
 */
import * as React from "react";
import { AlertTriangle, Check, ChevronRight, CircleSlash, History, LoaderCircle, RotateCw, X } from "lucide-react";
import { cn } from "@/lib/utils";


export type RunStatus = "success" | "failed" | "running" | "skipped";
export type AutomationRunLogState = "ready" | "loading" | "empty" | "error";

export type RunStep = {
  name: string;
  status: RunStatus;
  /** Pre-formatted, like "180ms". */
  duration?: string;
  detail?: string;
};

export type AutomationRun = {
  id: string;
  workflow: string;
  /** What started it, like "Stripe: invoice.paid" or "Every day 9:00". */
  trigger: string;
  status: RunStatus;
  /** Pre-formatted time, like "09:42" or "Mar 4, 09:42". */
  startedAt: string;
  duration?: string;
  steps?: RunStep[];
  error?: string;
};

export type AutomationRunLogProps = {
  runs?: AutomationRun[];
  title?: string;
  state?: AutomationRunLogState;
  error?: string;
  /** Reload the whole log (error state). */
  onReload?: () => void;
  /** Re-run one failed run. Shows a spinner on that row until `runs` changes. */
  onRetry?: (runId: string) => void;
  /** Open the first failed run on mount. */
  expandFirstFailure?: boolean;
  className?: string;
};

type Filter = "all" | RunStatus;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const statusMeta: Record<RunStatus, { label: string; chip: string; Icon: typeof Check }> = {
  success: { label: "Success", chip: "bg-success/12 text-success", Icon: Check },
  failed: { label: "Failed", chip: "bg-danger/10 text-danger", Icon: X },
  running: { label: "Running", chip: "bg-accent/12 text-accent", Icon: LoaderCircle },
  skipped: { label: "Skipped", chip: "bg-surface-2 text-muted", Icon: CircleSlash },
};

const NO_RUNS: AutomationRun[] = [];

function StatusIcon({ status, className }: { status: RunStatus; className?: string }) {
  const { Icon, chip, label } = statusMeta[status];
  return (
    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", chip, className)} aria-label={label} role="img">
      <Icon className={cn("size-3.5", status === "running" && "animate-spin motion-reduce:animate-none")} strokeWidth={2.5} />
    </span>
  );
}

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-md bg-surface-2 motion-reduce:animate-none", className)} />;
}

export function AutomationRunLog({
  runs = NO_RUNS,
  title = "Automation runs",
  state = "ready",
  error = "We couldn't load the run history.",
  onReload,
  onRetry,
  expandFirstFailure = true,
  className,
}: AutomationRunLogProps) {
  const [filter, setFilter] = React.useState<Filter>("all");
  const [open, setOpen] = React.useState<string | null>(() =>
    expandFirstFailure ? (runs.find((r) => r.status === "failed")?.id ?? null) : null,
  );
  const [retrying, setRetrying] = React.useState<Set<string>>(new Set());
  const [source, setSource] = React.useState(runs);
  if (source !== runs) {
    setSource(runs);
    setRetrying(new Set());
  }

  const counts = React.useMemo(() => {
    const c: Record<Filter, number> = { all: runs.length, success: 0, failed: 0, running: 0, skipped: 0 };
    for (const r of runs) c[r.status]++;
    return c;
  }, [runs]);
  const finished = counts.success + counts.failed;
  const rate = finished ? Math.round((counts.success / finished) * 1000) / 10 : null;
  const shown = filter === "all" ? runs : runs.filter((r) => r.status === filter);

  const wrap = cn("w-full rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className);
  const card = "overflow-hidden rounded-ui border border-border bg-surface shadow-ui";

  if (state === "loading") {
    return (
      <div className={wrap} aria-busy>
        <span className="sr-only">Loading runs</span>
        <div className={card}>
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <Bone className="h-4 w-36" />
            <Bone className="h-6 w-48 rounded-pill" />
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
              <Bone className="size-6 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Bone className="h-3.5 w-1/2" />
                <Bone className="h-3 w-1/3" />
              </div>
              <Bone className="h-3 w-12" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (state === "error" || state === "empty") {
    const isError = state === "error";
    return (
      <div className={wrap}>
        <div role={isError ? "alert" : undefined} className={cn(card, "flex flex-col items-center gap-3 px-6 py-14 text-center")}>
          <span className={cn("flex size-11 items-center justify-center rounded-full", isError ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted")}>
            {isError ? <AlertTriangle className="size-5" /> : <History className="size-5" />}
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">{isError ? "Run history didn't load" : "No runs yet"}</p>
            <p className="mt-1 max-w-xs text-[13px] text-muted">
              {isError ? error : "When a workflow is triggered, each run and its steps will be logged here."}
            </p>
          </div>
          {isError && onReload && (
            <button
              type="button"
              onClick={onReload}
              className={cn("inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2", focus)}
            >
              <RotateCw className="size-3.5" /> Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const filters: Filter[] = ["all", "failed", "running", "success", "skipped"];

  return (
    <div className={wrap}>
      <div className={card}>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {rate !== null && (
              <p className="text-xs text-muted">
                <span className={cn("font-medium tabular-nums", rate >= 95 ? "text-success" : rate >= 80 ? "text-warning" : "text-danger")}>{rate}%</span>{" "}
                success over {finished} finished runs
              </p>
            )}
          </div>
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1 rounded-pill bg-surface-2 p-0.5">
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-pill px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                  filter === f ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
                  focus,
                )}
              >
                {f}
                <span className="ml-1 tabular-nums opacity-70">{counts[f]}</span>
              </button>
            ))}
          </div>
        </header>

        {shown.length === 0 ? (
          <p className="px-4 py-10 text-center text-[13px] text-muted">No {filter} runs in this view.</p>
        ) : (
          <ul>
            {shown.map((run) => {
              const expanded = open === run.id;
              const panelId = `run-${run.id}`;
              const busy = retrying.has(run.id);
              return (
                <li key={run.id} className="border-b border-border last:border-b-0">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpen(expanded ? null : run.id)}
                    className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-2/60", focus, "focus-visible:outline-offset-[-2px]")}
                  >
                    <StatusIcon status={run.status} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-foreground">{run.workflow}</span>
                      <span className="block truncate text-xs text-muted">{run.trigger}</span>
                    </span>
                    <span className="hidden shrink-0 text-right sm:block">
                      <span className="block text-xs tabular-nums text-foreground">{run.startedAt}</span>
                      {run.duration && <span className="block text-[11px] tabular-nums text-muted">{run.duration}</span>}
                    </span>
                    <ChevronRight
                      aria-hidden
                      className={cn("size-4 shrink-0 text-muted transition-transform duration-150 motion-reduce:transition-none", expanded && "rotate-90")}
                    />
                  </button>
                  {expanded && (
                    <div id={panelId} className="flex flex-col gap-3 bg-surface-2/40 px-4 pt-1 pb-4 sm:pl-13">
                      {run.steps && run.steps.length > 0 && (
                        <ol className="flex flex-col">
                          {run.steps.map((s, i) => (
                            <li key={i} className="relative flex gap-3 pb-3 last:pb-0">
                              {i < run.steps!.length - 1 && <span aria-hidden className="absolute top-6 bottom-0 left-[11px] w-px bg-border" />}
                              <StatusIcon status={s.status} className="size-[23px] ring-2 ring-surface" />
                              <span className="min-w-0 flex-1 pt-0.5">
                                <span className="flex items-baseline justify-between gap-3">
                                  <span className={cn("truncate text-[13px]", s.status === "failed" ? "font-medium text-danger" : "text-foreground")}>{s.name}</span>
                                  {s.duration && <span className="shrink-0 font-mono text-[11px] text-muted">{s.duration}</span>}
                                </span>
                                {s.detail && <span className="block text-xs text-muted">{s.detail}</span>}
                              </span>
                            </li>
                          ))}
                        </ol>
                      )}
                      {run.error && (
                        <pre className="overflow-x-auto rounded-[calc(var(--radius)*0.7)] border border-danger/25 bg-danger/5 px-3 py-2 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap text-danger">
                          {run.error}
                        </pre>
                      )}
                      {run.status === "failed" && onRetry && (
                        <div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setRetrying((s) => new Set(s).add(run.id));
                              onRetry(run.id);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-pill bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60",
                              focus,
                            )}
                          >
                            <RotateCw className={cn("size-3.5", busy && "animate-spin motion-reduce:animate-none")} />
                            {busy ? "Retrying…" : "Retry run"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/*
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
