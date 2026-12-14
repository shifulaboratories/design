"use client";
/**
 * TaskQueue: a "next up" work queue card with Mine/Team/All filters, round checkboxes,
 * related record, assignee avatar, due chip and priority dot. Ticking a task strikes it through.
 *
 * Use when: a dashboard needs a compact list of a person's or team's upcoming to-dos tied to records (deals, jobs, patients).
 *
 * Usage:
 *   <TaskQueue
 *     me="Ana Ruiz"
 *     tasks={[{ id: "1", title: "Send lease renewal", record: "Unit 4B, Elm Court", assignee: "Ana Ruiz", due: "Today", dueTone: "today", priority: "high" }]}
 *   />
 *
 * States: `loading` draws skeleton rows, `error` shows a message in place of the list, `emptyText` shows when a filter is empty.
 */
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type TaskQueueFilter = "mine" | "team" | "all";
export type TaskDueTone = "overdue" | "today" | "later";
export type TaskPriority = "high" | "medium" | "low";

export type TaskQueueItem = {
  id: string;
  title: string;
  /** Related record, like a deal, job or unit name. */
  record?: string;
  /** Full name; shown as initials. */
  assignee: string;
  /** Short due label, like "2d late", "Today", "Fri". */
  due: string;
  dueTone?: TaskDueTone;
  priority?: TaskPriority;
  done?: boolean;
};

export type TaskQueueProps = {
  title?: string;
  /** Name of the current user; "Mine" shows tasks assigned to them. */
  me?: string;
  /** Names on the current user's team; "Team" shows these. Defaults to everyone. */
  team?: string[];
  tasks: TaskQueueItem[];
  defaultFilter?: TaskQueueFilter;
  onToggle?: (id: string, done: boolean) => void;
  /** Shown when the filter has no tasks. */
  emptyText?: string;
  /** Show skeleton rows while tasks load. */
  loading?: boolean;
  /** Shown instead of the list when loading failed. */
  error?: React.ReactNode;
  className?: string;
};

const dueChip: Record<TaskDueTone, string> = {
  overdue: "bg-danger/10 text-danger",
  today: "bg-warning/12 text-warning",
  later: "bg-surface-2 text-muted",
};

const priorityDot: Record<TaskPriority, string> = {
  high: "bg-danger",
  medium: "bg-warning",
  low: "bg-muted/40",
};

const tints = [
  "bg-[#fde4e4] text-[#b42318]",
  "bg-[#dde8fd] text-[#1d4ed8]",
  "bg-[#dcf3e4] text-[#166534]",
  "bg-[#ede4fd] text-[#6d28d9]",
  "bg-[#fdebd8] text-[#9a3412]",
  "bg-[#d8f1f4] text-[#155e75]",
];

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h + c.charCodeAt(0)) % tints.length;
  return tints[h];
}

const filters: { value: TaskQueueFilter; label: string }[] = [
  { value: "mine", label: "Mine" },
  { value: "team", label: "Team" },
  { value: "all", label: "All" },
];

export function TaskQueue({
  title = "Next up",
  me,
  team,
  tasks,
  defaultFilter = "all",
  onToggle,
  emptyText = "Nothing queued. Nice.",
  loading = false,
  error,
  className,
}: TaskQueueProps) {
  const [filter, setFilter] = React.useState<TaskQueueFilter>(defaultFilter);
  const [done, setDone] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(tasks.map((t) => [t.id, !!t.done])),
  );

  const visible = tasks.filter((t) => {
    if (filter === "mine") return me ? t.assignee === me : true;
    if (filter === "team") return team ? team.includes(t.assignee) : true;
    return true;
  });
  const open = visible.filter((t) => !done[t.id]).length;

  function toggle(id: string) {
    const next = !done[id];
    setDone((d) => ({ ...d, [id]: next }));
    onToggle?.(id, next);
  }

  return (
    <section className={cn("w-full max-w-xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)} aria-label={title}>
      <header className="flex flex-wrap items-center justify-between gap-3 px-2.5 pt-1.5 pb-2.5">
        <div className="flex items-baseline gap-2">
          <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
          <span className="text-xs text-muted tabular-nums">{open} open</span>
        </div>
        <div className="flex items-center gap-0.5 rounded-pill bg-background/60 p-0.5 ring-1 ring-border" role="group" aria-label="Filter tasks">
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "rounded-pill px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                filter === f.value ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>
      <ul
        aria-busy={loading || undefined}
        className="flex flex-col divide-y divide-border overflow-hidden rounded-ui border border-border bg-surface shadow-ui"
      >
        {loading &&
          Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-3">
              <span className="size-[18px] shrink-0 rounded-full border border-border" />
              <span className="h-3 flex-1 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
              <span className="h-4 w-12 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
            </li>
          ))}
        {!loading && error && (
          <li role="alert" className="px-4 py-8 text-center text-[13px] text-danger">
            {error}
          </li>
        )}
        {!loading && !error && visible.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-muted">{emptyText}</li>}
        {!loading && !error && visible.map((t) => {
          const isDone = !!done[t.id];
          return (
            <li key={t.id} className="flex items-center gap-3 px-3 py-2.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={isDone}
                aria-label={`Mark "${t.title}" ${isDone ? "not done" : "done"}`}
                onClick={() => toggle(t.id)}
                className={cn(
                  "flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isDone ? "border-success bg-success text-white" : "border-border bg-surface hover:border-muted",
                )}
              >
                {isDone && <Check className="size-3" strokeWidth={3} aria-hidden />}
              </button>
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-[13px] font-medium", isDone && "text-muted line-through")}>{t.title}</p>
                {t.record && <p className="truncate text-xs text-muted">{t.record}</p>}
              </div>
              <span
                className={cn("hidden size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold sm:flex", tintFor(t.assignee))}
                title={t.assignee}
              >
                <span aria-hidden>{initials(t.assignee)}</span>
                <span className="sr-only">Assigned to {t.assignee}</span>
              </span>
              <span
                className={cn(
                  "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                  isDone ? "bg-surface-2 text-muted" : dueChip[t.dueTone ?? "later"],
                )}
              >
                {t.due}
              </span>
              <span
                className={cn("size-2 shrink-0 rounded-full", priorityDot[t.priority ?? "low"])}
                role="img"
                aria-label={`${t.priority ?? "low"} priority`}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
