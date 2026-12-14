/**
 * IssueRows: dense, keyboard-driven rows of tickets grouped by status, with priority bars, mono IDs, labels, assignee and date.
 *
 * Use when: an ops or internal tool lists many work items (tickets, incidents, jobs) and people scan and pick them with the keyboard.
 *
 * Usage:
 * ```tsx
 * <IssueRows
 *   groups={[
 *     { status: "progress", issues: [{ id: "OPS-412", title: "Retry failed payouts", priority: 3, assignee: "MK", labels: ["billing"], date: "Dec 14" }] },
 *     { status: "todo", issues: [{ id: "OPS-418", title: "Rotate webhook secret", priority: 2 }] },
 *   ]}
 *   onOpen={(issue) => router.push(`/issues/${issue.id}`)}
 * />
 * ```
 */
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type IssueStatus = "backlog" | "todo" | "progress" | "review" | "done" | "canceled";

export type Issue = {
  id: string;
  title: string;
  /** 0 none, 1 low, 2 medium, 3 high, 4 urgent. */
  priority?: 0 | 1 | 2 | 3 | 4;
  /** Initials of the assignee. */
  assignee?: string;
  labels?: string[];
  date?: string;
};

export type IssueGroup = { status: IssueStatus; title?: string; issues: Issue[] };

const statusMeta: Record<IssueStatus, { title: string; tone: string; fill: number }> = {
  backlog: { title: "Backlog", tone: "text-muted", fill: 0 },
  todo: { title: "Todo", tone: "text-muted", fill: 0 },
  progress: { title: "In progress", tone: "text-warning", fill: 0.5 },
  review: { title: "In review", tone: "text-accent", fill: 0.75 },
  done: { title: "Done", tone: "text-success", fill: 1 },
  canceled: { title: "Canceled", tone: "text-muted", fill: 1 },
};

export function StatusIcon({ status, className }: { status: IssueStatus; className?: string }) {
  const { tone, fill } = statusMeta[status];
  const r = 5;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 14 14" className={cn("size-3.5 shrink-0", tone, className)} aria-hidden>
      <circle
        cx="7"
        cy="7"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray={status === "backlog" ? "2 2" : undefined}
      />
      {fill > 0 && status !== "canceled" && (
        <circle
          cx="7"
          cy="7"
          r={r / 2}
          fill="none"
          stroke="currentColor"
          strokeWidth={r}
          strokeDasharray={`${(c / 2) * fill} ${c}`}
          transform="rotate(-90 7 7)"
        />
      )}
      {status === "canceled" && <path d="M5 5l4 4M9 5l-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  );
}

export function PriorityIcon({ priority = 0, className }: { priority?: Issue["priority"]; className?: string }) {
  if (priority === 4) {
    return (
      <span
        className={cn("inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] bg-danger text-[9px] font-bold leading-none text-background", className)}
        role="img"
        aria-label="Urgent"
      >
        !
      </span>
    );
  }
  if (priority === 0) {
    return (
      <span className={cn("inline-flex size-3.5 shrink-0 items-center justify-center gap-px text-muted", className)} role="img" aria-label="No priority">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-px w-0.5 bg-current" />
        ))}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex size-3.5 shrink-0 items-end justify-center gap-px", className)} role="img" aria-label={["", "Low", "Medium", "High"][priority]}>
      {[1, 2, 3].map((bar) => (
        <span
          key={bar}
          className={cn("w-[3px] rounded-[1px]", bar <= priority ? "bg-foreground" : "bg-muted/40")}
          style={{ height: `${bar * 3 + 2}px` }}
        />
      ))}
    </span>
  );
}

export function IssueRows({
  groups,
  onOpen,
  className,
}: {
  groups: IssueGroup[];
  /** Called on click or Enter. */
  onOpen?: (issue: Issue) => void;
  className?: string;
}) {
  const flat = React.useMemo(() => groups.flatMap((g) => g.issues), [groups]);
  const [active, setActive] = React.useState(0);
  const rows = React.useRef<(HTMLDivElement | null)[]>([]);

  const move = (next: number) => {
    const i = Math.max(0, Math.min(flat.length - 1, next));
    setActive(i);
    rows.current[i]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "j") {
      e.preventDefault();
      move(active + 1);
    } else if (e.key === "ArrowUp" || e.key === "k") {
      e.preventDefault();
      move(active - 1);
    } else if (e.key === "Enter" && flat[active]) {
      onOpen?.(flat[active]);
    }
  };

  const offsets = groups.map((_, g) => groups.slice(0, g).reduce((n, x) => n + x.issues.length, 0));
  return (
    <div
      role="listbox"
      aria-label="Issues"
      onKeyDown={onKeyDown}
      className={cn("overflow-hidden rounded-ui border border-border bg-surface text-sm shadow-ui", className)}
    >
      {groups.map((group, g) => (
        <div key={group.status} role="group" aria-label={group.title ?? statusMeta[group.status].title}>
          <div role="presentation" className="flex items-center gap-2 border-b border-border bg-surface-2 px-3 py-1.5">
            <StatusIcon status={group.status} />
            <span className="text-[13px] font-medium">{group.title ?? statusMeta[group.status].title}</span>
            <span className="font-mono text-xs text-muted">{group.issues.length}</span>
          </div>
          {group.issues.map((issue, n) => {
            const i = offsets[g] + n;
            const selected = i === active;
            return (
              <div
                key={issue.id}
                ref={(el) => {
                  rows.current[i] = el;
                }}
                role="option"
                tabIndex={selected ? 0 : -1}
                aria-selected={selected}
                onClick={() => {
                  setActive(i);
                  onOpen?.(issue);
                }}
                onFocus={() => setActive(i)}
                className={cn(
                  "group relative flex h-9 cursor-default items-center gap-3 border-b border-border px-3 outline-none last:border-b-0",
                  "hover:bg-surface-2 focus-visible:bg-surface-2",
                  selected && "before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-accent",
                )}
              >
                <PriorityIcon priority={issue.priority} />
                <span className="w-16 shrink-0 font-mono text-xs text-muted">{issue.id}</span>
                <StatusIcon status={group.status} />
                <span className={cn("min-w-0 flex-1 truncate", group.status === "canceled" && "text-muted line-through")}>
                  {issue.title}
                </span>
                <span className="hidden shrink-0 items-center gap-1 sm:flex">
                  {issue.labels?.map((l) => (
                    <span key={l} className="inline-flex h-5 items-center gap-1.5 rounded-pill border border-border px-1.5 text-[11px] text-muted">
                      <span className="size-1.5 rounded-full bg-accent" />
                      {l}
                    </span>
                  ))}
                </span>
                {issue.date && <span className="hidden w-12 shrink-0 text-right font-mono text-[11px] text-muted sm:block">{issue.date}</span>}
                <span
                  className={cn(
                    "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-medium",
                    issue.assignee ? "bg-surface-2 text-foreground ring-1 ring-border" : "border border-dashed border-muted/50",
                  )}
                  role="img"
                  aria-label={issue.assignee ? `Assigned to ${issue.assignee}` : "Unassigned"}
                >
                  {issue.assignee}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
