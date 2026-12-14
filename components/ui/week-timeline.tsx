/**
 * A five-day "one week with the product" story: each day has a date, an icon tile, an event, a detail and an optional delta chip.
 *
 * Use when: a landing page needs to show concrete before/after progress over a short time span, day by day.
 *
 * Usage:
 * ```tsx
 * <WeekTimeline
 *   current={2}
 *   days={[
 *     { day: "Mon", date: "Mar 3", icon: <Inbox />, title: "Leads imported", detail: "312 from the old CRM" },
 *     { day: "Tue", date: "Mar 4", icon: <Send />, title: "First quotes out", delta: { value: "+$12,400", tone: "success" } },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type WeekTimelineTone = "success" | "warning" | "danger" | "neutral" | "accent";

export type WeekTimelineDay = {
  /** Short day label, like "Mon" or "Day 1". */
  day: string;
  /** Date shown next to the day, like "Mar 3". */
  date?: string;
  /** A lucide icon element; it is sized for you. */
  icon?: React.ReactNode;
  title: string;
  detail?: string;
  /** Small result chip, like "+$12,400" or "-15 days". */
  delta?: { value: string; tone?: WeekTimelineTone };
};

const deltaTone: Record<WeekTimelineTone, string> = {
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
  accent: "bg-accent/12 text-accent",
  neutral: "bg-surface-2 text-muted",
};

export function WeekTimeline({
  days,
  current,
  label = "One week",
  className,
}: {
  days: WeekTimelineDay[];
  /** Index of the highlighted day. */
  current?: number;
  /** Accessible name for the list. */
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("w-full rounded-[calc(var(--radius)+6px)] border border-border bg-surface-2 p-1.5", className)}>
      <ol aria-label={label} className="grid grid-cols-1 gap-1.5 lg:grid-cols-5">
        {days.map((d, i) => {
          const active = i === current;
          return (
            <li
              key={`${d.day}-${i}`}
              aria-current={active ? "step" : undefined}
              className={cn(
                "relative flex gap-3 rounded-ui border bg-surface p-3.5 shadow-ui lg:flex-col lg:gap-4 lg:p-4",
                active ? "border-primary/40 ring-[3px] ring-primary/12" : "border-border",
              )}
            >
              {/* Rail: the day + icon, sitting left on small screens and on top from lg. */}
              <div className="flex w-12 shrink-0 flex-col items-center gap-2 lg:w-auto lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col items-center lg:items-start">
                  <span className={cn("text-[13px] font-semibold", active ? "text-primary" : "text-foreground")}>{d.day}</span>
                  {d.date && <span className="text-[11px] text-muted tabular-nums">{d.date}</span>}
                </div>
                {d.icon && (
                  <span
                    aria-hidden
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-md [&_svg]:size-3.5",
                      active ? "bg-primary text-primary-foreground" : "bg-surface-2 text-muted",
                    )}
                  >
                    {d.icon}
                  </span>
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-[13px] leading-snug font-semibold text-foreground">{d.title}</p>
                {d.detail && <p className="text-xs leading-relaxed text-muted">{d.detail}</p>}
                {d.delta && (
                  <span
                    className={cn(
                      "mt-1.5 inline-flex w-fit items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums lg:mt-auto",
                      deltaTone[d.delta.tone ?? "success"],
                    )}
                  >
                    {d.delta.value}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
