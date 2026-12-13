import * as React from "react";
import { cn } from "@/lib/utils";

type Tone = "accent" | "primary" | "success" | "warning" | "danger";

const fill: Record<Tone, string> = {
  accent: "bg-accent",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

/** A thin bar. Pass `segments` to draw a stepped bar instead of a continuous one. */
export function Progress({
  value,
  tone = "accent",
  segments,
  className,
}: {
  value: number;
  tone?: Tone;
  segments?: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  if (segments) {
    const on = Math.round((pct / 100) * segments);
    return (
      <div className={cn("flex gap-1", className)} role="progressbar" aria-valuenow={pct}>
        {Array.from({ length: segments }, (_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-pill", i < on ? fill[tone] : "bg-surface-2")} />
        ))}
      </div>
    );
  }
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-pill bg-surface-2", className)}
      role="progressbar"
      aria-valuenow={pct}
    >
      <div className={cn("h-full rounded-pill", fill[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}
