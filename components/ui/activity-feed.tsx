"use client";
/**
 * ActivityFeed: a timestamped timeline with tone dots. CrmActivityFeed is the fuller version for
 * sales teams: grouped by day, with who did what to which record, type filters and load more.
 *
 * Use when: people need to see recent events in time order.
 *
 * Usage:
 * ```tsx
 * <ActivityFeed items={[{ id: "1", time: "09:12", title: "Invoice paid", tone: "success" }]} />
 * <CrmActivityFeed groups={[{ day: "Today", items: [{ id: "1", type: "call", actor: "Ana", action: "called", record: "Maya Chen", time: "10:12" }] }]} />
 * ```
 */
import * as React from "react";
import { AlertTriangle, ArrowRightLeft, CalendarDays, CheckSquare, History, LoaderCircle, Mail, Phone, RotateCw, StickyNote, Workflow } from "lucide-react";
import { cn } from "@/lib/utils";

export type Activity = {
  id: string;
  time: string;
  title: React.ReactNode;
  detail?: string;
  tone?: "neutral" | "accent" | "success" | "warning" | "danger";
};

const dot = {
  neutral: "bg-muted",
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

/**
 * A timestamped timeline with tone dots.
 * `loading` draws skeleton rows, `error` replaces the list with a message,
 * and an empty `items` shows `empty`.
 */
export function ActivityFeed({
  items,
  loading = false,
  error,
  empty = "No activity yet.",
  className,
}: {
  items: Activity[];
  loading?: boolean;
  error?: React.ReactNode;
  empty?: React.ReactNode;
  className?: string;
}) {
  if (loading)
    return (
      <ol className={cn("flex flex-col gap-5", className)} aria-busy="true" aria-label="Loading activity">
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i} className="grid grid-cols-[64px_16px_1fr] items-center gap-3">
            <span className="ml-auto h-2.5 w-10 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
            <span className="mx-auto size-2 rounded-full bg-surface-2" />
            <span className="h-3 w-2/3 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
          </li>
        ))}
      </ol>
    );
  if (error || items.length === 0)
    return (
      <p role={error ? "alert" : undefined} className={cn("py-6 text-center text-sm", error ? "text-danger" : "text-muted", className)}>
        {error ?? empty}
      </p>
    );
  return (
    <ol className={cn("@container relative flex w-full flex-col", className)}>
      {items.map((item, i) => (
        <li key={item.id} className="relative grid grid-cols-[2.5rem_0.75rem_minmax(0,1fr)] gap-2 pb-5 @xs:grid-cols-[4rem_1rem_minmax(0,1fr)] @xs:gap-3 last:pb-0">
          <span className="pt-0.5 text-right font-mono text-[11px] text-muted">{item.time}</span>
          <span className="relative flex justify-center">
            <span className={cn("relative z-10 mt-1.5 size-2 rounded-full", dot[item.tone ?? "neutral"])} />
            {i < items.length - 1 && <span className="absolute top-4 bottom-[-20px] w-px bg-border" />}
          </span>
          <div className="min-w-0">
            <p className="text-sm">{item.title}</p>
            {item.detail && <p className="mt-0.5 text-xs text-muted">{item.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/*
 * CrmActivityFeed: a team's CRM activity, grouped by day. Each entry shows who did what to which
 * record (email, call, meeting, note, task, stage change or automation), an optional snippet and an
 * outcome chip. Type filters, a Load more button and loading, empty and error states.
 */
export type CrmActivityType = "email" | "call" | "meeting" | "note" | "task" | "stage" | "automation";

export type CrmActivity = {
  id: string;
  type: CrmActivityType;
  /** Person or automation that did it. */
  actor: string;
  /** Verb phrase, like "emailed", "moved", "logged a call with". */
  action: string;
  /** The record it touched, like a contact, company or deal name. */
  record: string;
  recordHref?: string;
  /** Extra after the record, like "to Proposal". */
  suffix?: string;
  time: string;
  snippet?: string;
  outcome?: string;
  tone?: "default" | "success" | "warning" | "danger";
};

export type CrmActivityGroup = { day: string; items: CrmActivity[] };

export type CrmActivityFeedProps = {
  groups?: CrmActivityGroup[];
  title?: string;
  state?: "ready" | "loading" | "empty" | "error";
  error?: string;
  onRetry?: () => void;
  hasMore?: boolean;
  /** May return a promise; the button shows a spinner until it settles. */
  onLoadMore?: () => void | Promise<unknown>;
  className?: string;
};

type Filter = "all" | "email" | "call" | "meeting" | "note" | "task";

const typeMeta: Record<CrmActivityType, { Icon: typeof Mail; tint: string }> = {
  email: { Icon: Mail, tint: "bg-accent/12 text-accent" },
  call: { Icon: Phone, tint: "bg-success/12 text-success" },
  meeting: { Icon: CalendarDays, tint: "bg-warning/12 text-warning" },
  note: { Icon: StickyNote, tint: "bg-foreground/8 text-foreground" },
  task: { Icon: CheckSquare, tint: "bg-accent/12 text-accent" },
  stage: { Icon: ArrowRightLeft, tint: "bg-success/12 text-success" },
  automation: { Icon: Workflow, tint: "bg-foreground/8 text-muted" },
};

const toneChip = {
  default: "bg-surface-2 text-muted",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/10 text-danger",
};

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "email", label: "Emails" },
  { id: "call", label: "Calls" },
  { id: "meeting", label: "Meetings" },
  { id: "note", label: "Notes" },
  { id: "task", label: "Tasks" },
];

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const NONE: CrmActivityGroup[] = [];

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-md bg-surface-2 motion-reduce:animate-none", className)} />;
}

export function CrmActivityFeed({
  groups = NONE,
  title = "Team activity",
  state = "ready",
  error = "We couldn't load recent activity.",
  onRetry,
  hasMore,
  onLoadMore,
  className,
}: CrmActivityFeedProps) {
  const [filter, setFilter] = React.useState<Filter>("all");
  const [loadingMore, setLoadingMore] = React.useState(false);
  const card = cn("w-full rounded-ui border border-border bg-surface shadow-ui", className);

  if (state === "loading") {
    return (
      <div className={cn(card, "flex flex-col gap-4 p-5")} aria-busy>
        <span className="sr-only">Loading activity</span>
        <Bone className="h-4 w-32" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <Bone className="size-8 rounded-full" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Bone className="h-3.5 w-3/4" />
              <Bone className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const total = groups.reduce((a, g) => a + g.items.length, 0);
  if (state === "error" || state === "empty" || total === 0) {
    const isError = state === "error";
    return (
      <div role={isError ? "alert" : undefined} className={cn(card, "flex flex-col items-center gap-3 px-6 py-12 text-center")}>
        <span className={cn("flex size-11 items-center justify-center rounded-full", isError ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted")}>
          {isError ? <AlertTriangle className="size-5" /> : <History className="size-5" />}
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">{isError ? "Activity didn't load" : "No activity yet"}</p>
          <p className="mt-1 max-w-xs text-[13px] text-muted">
            {isError ? error : "Emails, calls, meetings and stage changes will show up here as your team works."}
          </p>
        </div>
        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className={cn("inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2", focus)}
          >
            <RotateCw className="size-3.5" /> Try again
          </button>
        )}
      </div>
    );
  }

  const visible = groups
    .map((g) => ({ ...g, items: filter === "all" ? g.items : g.items.filter((i) => i.type === filter) }))
    .filter((g) => g.items.length > 0);

  async function loadMore() {
    if (!onLoadMore) return;
    setLoadingMore(true);
    try {
      await onLoadMore();
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section className={card} aria-label={title}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <div role="group" aria-label="Filter activity" className="flex flex-wrap gap-1">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-pill px-2.5 py-1 text-xs font-medium transition-colors",
                filter === f.id ? "bg-foreground text-background" : "text-muted hover:bg-surface-2 hover:text-foreground",
                focus,
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      <div className="px-4 py-3">
        {visible.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-muted">No {filters.find((f) => f.id === filter)?.label.toLowerCase()} in this period.</p>
        ) : (
          visible.map((g) => (
            <section key={g.day} aria-label={g.day} className="mb-3 last:mb-0">
              <h4 className="sticky top-0 z-10 bg-surface py-1 text-[11px] font-medium text-muted">{g.day}</h4>
              <ol className="flex flex-col">
                {g.items.map((a) => {
                  const { Icon, tint } = typeMeta[a.type];
                  return (
                    <li key={a.id} className="flex gap-3 rounded-[calc(var(--radius)*0.7)] px-1 py-2 transition-colors hover:bg-surface-2/50">
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", tint)}>
                        <Icon className="size-3.5" strokeWidth={2.25} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-[13px] text-foreground">
                            <span className="font-medium">{a.actor}</span> <span className="text-muted">{a.action}</span>{" "}
                            {a.recordHref ? (
                              <a href={a.recordHref} className={cn("font-medium underline decoration-border underline-offset-2 hover:decoration-accent", focus)}>
                                {a.record}
                              </a>
                            ) : (
                              <span className="font-medium">{a.record}</span>
                            )}
                            {a.suffix && <span className="text-muted"> {a.suffix}</span>}
                          </p>
                          <time className="shrink-0 text-[11px] tabular-nums text-muted">{a.time}</time>
                        </div>
                        {a.snippet && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{a.snippet}</p>}
                        {a.outcome && (
                          <span className={cn("mt-1 inline-block rounded-md px-1.5 py-0.5 text-[11px] font-medium", toneChip[a.tone ?? "default"])}>{a.outcome}</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))
        )}
      </div>

      {hasMore && onLoadMore && (
        <div className="border-t border-border p-2">
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className={cn(
              "flex w-full items-center justify-center gap-1.5 rounded-[calc(var(--radius)*0.7)] py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground disabled:opacity-60",
              focus,
            )}
          >
            {loadingMore && <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" />}
            {loadingMore ? "Loading…" : "Load older activity"}
          </button>
        </div>
      )}
    </section>
  );
}
