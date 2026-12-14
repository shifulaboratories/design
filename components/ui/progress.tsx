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

/**
 * A thin bar. Pass `segments` to draw a stepped bar instead of a continuous one.
 * Give it a `label` so screen readers can say what is progressing.
 */
export function Progress({
  value,
  tone = "accent",
  segments,
  label = "Progress",
  className,
}: {
  value: number;
  tone?: Tone;
  segments?: number;
  /** Accessible name, e.g. "Quota used". */
  label?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const a11y = { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pct } as const;
  if (segments) {
    const on = Math.round((pct / 100) * segments);
    return (
      <div className={cn("flex gap-1", className)} {...a11y}>
        {Array.from({ length: segments }, (_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-pill", i < on ? fill[tone] : "bg-surface-2")} />
        ))}
      </div>
    );
  }
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-pill bg-surface-2", className)}
      {...a11y}
    >
      <div className={cn("h-full rounded-pill transition-[width] duration-500 ease-out motion-reduce:transition-none", fill[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}
