"use client";
/**
 * AgentTracker: a board-style list of work handed to AI agents. Each row shows which agent owns it,
 * the task, step progress, status, when it last moved and what it produced, with filter tabs and
 * a "needs review" call-out.
 *
 * Use when: a team runs several agents (intake, follow-up, reporting) and needs one place to see what each is doing.
 * For the live steps of a single run, use TaskRows or ReasoningTrace instead.
 *
 * Usage:
 *   <AgentTracker
 *     tasks={[
 *       { id: "1", agent: "Intake agent", title: "Qualify 18 new web leads", status: "running", step: 3, steps: 5, updated: "2m ago" },
 *       { id: "2", agent: "Billing agent", title: "Chase 6 overdue invoices", status: "review", step: 4, steps: 4, result: "6 drafts", href: "/review/2" },
 *     ]}
 *   />
 */
import * as React from "react";
import { AlertTriangle, ArrowRight, Bot, Check, CircleDashed, LoaderCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type AgentTaskStatus = "running" | "review" | "done" | "failed" | "queued";

export type AgentTask = {
  id: string;
  /** Agent name, like "Follow-up agent". */
  agent: string;
  title: string;
  status: AgentTaskStatus;
  step?: number;
  steps?: number;
  /** Relative time, like "4m ago". */
  updated?: string;
  /** What it produced, like "6 drafts" or "Saved 2.5 hrs". */
  result?: string;
  /** Where to review or open the task. */
  href?: string;
};

export type AgentTrackerProps = {
  title?: string;
  tasks: AgentTask[];
  /** Line under the title, like "This week · 3 agents". */
  subtitle?: string;
  className?: string;
};

const meta: Record<AgentTaskStatus, { label: string; chip: string; icon: React.ReactNode }> = {
  running: { label: "Running", chip: "bg-accent/12 text-accent", icon: <LoaderCircle className="size-3 animate-spin motion-reduce:animate-none" /> },
  review: { label: "Needs review", chip: "bg-warning/15 text-warning", icon: <AlertTriangle className="size-3" /> },
  done: { label: "Done", chip: "bg-success/12 text-success", icon: <Check className="size-3" strokeWidth={3} /> },
  failed: { label: "Failed", chip: "bg-danger/12 text-danger", icon: <X className="size-3" strokeWidth={3} /> },
  queued: { label: "Queued", chip: "bg-surface-2 text-muted", icon: <CircleDashed className="size-3" /> },
};

const filters: { id: "all" | AgentTaskStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "running", label: "Running" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
  { id: "failed", label: "Failed" },
];

// Stable tint per agent name, so the same agent keeps its colour.
// Status colours stay out of this list so an agent never looks failed or done.
const tints = ["bg-accent/12 text-accent", "bg-surface-2 text-foreground", "bg-primary/10 text-foreground", "bg-accent/6 text-accent"];
const tint = (name: string) => tints[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % tints.length];

export function AgentTracker({ title = "Agent work", subtitle, tasks, className }: AgentTrackerProps) {
  const [filter, setFilter] = React.useState<(typeof filters)[number]["id"]>("all");
  const count = (s: AgentTaskStatus) => tasks.filter((t) => t.status === s).length;
  const shown = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);
  const review = count("review");

  return (
    <div className={cn("flex w-full max-w-2xl flex-col rounded-ui bg-surface text-[13px] shadow-ui", className)}>
      <div className="flex flex-wrap items-center gap-3 px-4 pt-4 pb-3">
        <div className="flex flex-col">
          <span className="text-[15px] font-semibold tracking-tight">{title}</span>
          {subtitle && <span className="text-xs text-muted">{subtitle}</span>}
        </div>
        <div className="ml-auto flex max-w-full gap-1 overflow-x-auto rounded-pill bg-surface-2 p-0.5" role="tablist" aria-label="Filter tasks">
          {filters.map((f) => {
            const n = f.id === "all" ? tasks.length : count(f.id);
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-pill px-2.5 text-xs font-medium transition-colors",
                  filter === f.id ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
                )}
              >
                {f.label}
                <span className="tabular-nums opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      {review > 0 && filter !== "review" && (
        <button
          type="button"
          onClick={() => setFilter("review")}
          className="mx-4 mb-3 flex items-center gap-2 rounded-[calc(var(--radius)*0.7)] bg-warning/10 px-3 py-2 text-left text-xs text-warning transition-colors hover:bg-warning/15"
        >
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          <span className="font-medium">
            {review} {review === 1 ? "task is" : "tasks are"} waiting on you
          </span>
          <ArrowRight className="ml-auto size-3.5" aria-hidden />
        </button>
      )}

      <ul className="flex flex-col border-t border-border">
        {shown.length === 0 && <li className="px-4 py-8 text-center text-muted">Nothing here.</li>}
        {shown.map((t) => {
          const m = meta[t.status];
          const pct = t.steps ? Math.min(100, ((t.step ?? 0) / t.steps) * 100) : undefined;
          return (
            <li key={t.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 border-b border-border px-4 py-3 last:border-b-0">
              <span className={cn("row-span-2 flex size-8 items-center justify-center rounded-control", tint(t.agent))} aria-hidden>
                <Bot className="size-4" />
              </span>
              <span className="min-w-0 truncate font-medium">{t.title}</span>
              <span className={cn("inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[11px] font-medium", m.chip)}>
                {m.icon}
                {m.label}
              </span>
              <span className="flex min-w-0 items-center gap-2 text-xs text-muted">
                <span className="truncate">{t.agent}</span>
                {pct !== undefined && (
                  <span className="flex items-center gap-1.5" aria-label={`Step ${t.step ?? 0} of ${t.steps}`}>
                    <span className="h-1 w-14 overflow-hidden rounded-full bg-surface-2">
                      <span
                        className={cn("block h-full rounded-full", t.status === "failed" ? "bg-danger" : t.status === "done" ? "bg-success" : "bg-accent")}
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <span className="tabular-nums">
                      {t.step ?? 0}/{t.steps}
                    </span>
                  </span>
                )}
                {t.updated && <span className="hidden sm:inline">· {t.updated}</span>}
              </span>
              <span className="flex items-center justify-end gap-2 text-xs">
                {t.result && <span className="text-muted tabular-nums">{t.result}</span>}
                {t.href && (
                  <a
                    href={t.href}
                    className={cn(
                      "rounded-pill px-2 py-0.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      t.status === "review" ? "bg-primary text-primary-foreground hover:opacity-90" : "text-accent hover:underline",
                    )}
                  >
                    {t.status === "review" ? "Review" : "Open"}
                  </a>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
