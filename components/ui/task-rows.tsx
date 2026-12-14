import * as React from "react";
import { Check, ChevronDown, LoaderCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type TaskStatus = "done" | "running" | "failed" | "queued";

export type Task = {
  title: string;
  /** Right-aligned count or result, like "12 suppliers". */
  meta?: string;
  status: TaskStatus;
  /** 0–100, shown while running. */
  progress?: number;
  /** Sub-steps revealed when the row is opened. */
  steps?: { title: string; meta?: string }[];
};

const statusLabel: Record<TaskStatus, string> = { done: "Done", running: "Running", failed: "Failed", queued: "Queued" };

const statusPill: Record<TaskStatus, string> = {
  done: "bg-success/12 text-success",
  running: "bg-accent/12 text-accent",
  failed: "bg-danger/12 text-danger",
  queued: "bg-surface-2 text-muted",
};

function StatusIcon({ status, index }: { status: TaskStatus; index: number }) {
  const base = "flex size-5 shrink-0 items-center justify-center rounded-full";
  if (status === "done")
    return (
      <span className={cn(base, "bg-success text-white")}>
        <Check className="size-3" strokeWidth={3} />
      </span>
    );
  if (status === "failed")
    return (
      <span className={cn(base, "bg-danger text-white")}>
        <X className="size-3" strokeWidth={3} />
      </span>
    );
  if (status === "running")
    return (
      <span className={cn(base, "relative text-accent")}>
        <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" strokeWidth={2} />
      </span>
    );
  return <span className={cn(base, "text-[10px] font-semibold text-muted ring-1 ring-border tabular-nums")}>{index + 1}</span>;
}

export function TaskRows({ tasks, className }: { tasks: Task[]; className?: string }) {
  return (
    <ul className={cn("flex w-full max-w-md flex-col gap-2", className)}>
      {tasks.map((t, i) => {
        const row = (
          <>
            <StatusIcon status={t.status} index={i} />
            <span className={cn("min-w-0 flex-1 truncate text-[13px] font-medium", t.status === "queued" && "text-muted")}>{t.title}</span>
            {t.meta && <span className="shrink-0 text-xs text-muted tabular-nums">{t.meta}</span>}
            {t.status === "running" && t.progress !== undefined ? (
              <span className="shrink-0 rounded-pill bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent tabular-nums">{t.progress}%</span>
            ) : (
              <span className={cn("shrink-0 rounded-pill px-2 py-0.5 text-[11px] font-medium", statusPill[t.status])}>{statusLabel[t.status]}</span>
            )}
          </>
        );
        const shell = "rounded-ui bg-surface shadow-ui";
        if (!t.steps?.length)
          return (
            <li key={i} className={cn(shell, "flex items-center gap-3 py-2.5 pr-3 pl-2.5")}>
              {row}
              <span className="w-3.5" aria-hidden />
            </li>
          );
        return (
          <li key={i} className={shell}>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-[inherit] py-2.5 pr-3 pl-2.5 transition-colors hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                {row}
                <ChevronDown className="size-3.5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="mx-2.5 mb-2.5 flex flex-col gap-1.5 border-t border-border pt-2.5 pl-8">
                {t.steps.map((s, j) => (
                  <li key={j} className="flex items-center justify-between gap-3 text-xs text-muted">
                    <span>{s.title}</span>
                    {s.meta && <span className="tabular-nums">{s.meta}</span>}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
