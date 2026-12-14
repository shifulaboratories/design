import * as React from "react";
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
    <ol className={cn("relative flex flex-col", className)}>
      {items.map((item, i) => (
        <li key={item.id} className="relative grid grid-cols-[64px_16px_1fr] gap-3 pb-5 last:pb-0">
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
