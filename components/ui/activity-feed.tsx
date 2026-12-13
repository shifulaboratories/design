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

export function ActivityFeed({ items, className }: { items: Activity[]; className?: string }) {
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
