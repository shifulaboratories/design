/**
 * DealStageTimeline: where one deal sits in the sales process. A stepper of stages with the date
 * each was reached and days spent there, the current stage highlighted with how long it has been
 * waiting, and a won or lost ending. Horizontal on wide screens, vertical on narrow ones.
 *
 * Use when: a deal, job, case or order page needs to show its progress through a fixed set of
 * stages and whether it is moving or stuck.
 *
 * Usage:
 * ```tsx
 * <DealStageTimeline
 *   stages={[
 *     { name: "Qualified", reachedOn: "Feb 2", days: 3 },
 *     { name: "Discovery", reachedOn: "Feb 5", days: 9 },
 *     { name: "Proposal", reachedOn: "Feb 14", days: 12 },
 *     { name: "Negotiation" },
 *     { name: "Closed" },
 *   ]}
 *   current={2}
 *   nextStep="Send revised scope by Friday"
 * />
 * ```
 */
import * as React from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type TimelineStage = {
  name: string;
  /** Pre-formatted date the deal entered this stage. */
  reachedOn?: string;
  /** Days spent in (or, for the current stage, so far in) this stage. */
  days?: number;
};

export type DealStageTimelineProps = {
  stages: TimelineStage[];
  /** Index of the current stage. */
  current: number;
  /** "won" or "lost" turns the last stage into an outcome. */
  outcome?: "open" | "won" | "lost";
  /** Days after which the current stage is flagged as stuck. */
  stuckAfter?: number;
  /** One line under the stepper, like the agreed next action. */
  nextStep?: React.ReactNode;
  className?: string;
};

export function DealStageTimeline({ stages, current, outcome = "open", stuckAfter = 14, nextStep, className }: DealStageTimelineProps) {
  const last = stages.length - 1;
  const at = outcome === "open" ? current : last;
  return (
    <div className={cn("w-full rounded-ui border border-border bg-surface p-4 shadow-ui sm:p-5", className)}>
      <ol className="flex flex-col gap-0 sm:flex-row">
        {stages.map((s, i) => {
          const done = i < at || (i === last && outcome === "won");
          const isCurrent = i === at && outcome === "open";
          const lost = i === last && outcome === "lost";
          const stuck = isCurrent && s.days !== undefined && s.days > stuckAfter;
          const state = lost ? "lost" : done ? "done" : isCurrent ? "current" : "upcoming";
          return (
            <li
              key={s.name}
              aria-current={isCurrent ? "step" : undefined}
              className="relative flex flex-1 gap-3 pb-5 last:pb-0 sm:flex-col sm:gap-2 sm:pb-0"
            >
              {/* connector */}
              {i < last && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-7 bottom-0 left-[13px] w-0.5 sm:top-[13px] sm:right-0 sm:bottom-auto sm:left-7 sm:h-0.5 sm:w-auto",
                    i < at ? "bg-success" : "bg-border",
                  )}
                />
              )}
              <span
                className={cn(
                  "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ring-4 ring-surface",
                  state === "done" && "bg-success text-white",
                  state === "current" && (stuck ? "bg-warning text-white" : "bg-accent text-accent-foreground"),
                  state === "upcoming" && "border border-border bg-surface text-muted",
                  state === "lost" && "bg-danger text-white",
                )}
              >
                {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : state === "lost" ? <X className="size-3.5" strokeWidth={3} /> : i + 1}
                {state === "current" && (
                  <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-accent/30 motion-reduce:hidden" />
                )}
              </span>
              <span className="min-w-0 pt-0.5 sm:pt-0 sm:pr-3">
                <span className={cn("block text-[13px] leading-tight", state === "upcoming" ? "text-muted" : "font-medium text-foreground")}>
                  {lost ? "Lost" : i === last && outcome === "won" ? "Won" : s.name}
                </span>
                {s.reachedOn && <span className="block text-[11px] text-muted">{s.reachedOn}</span>}
                {s.days !== undefined && state !== "upcoming" && (
                  <span
                    className={cn(
                      "mt-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-medium tabular-nums",
                      stuck ? "bg-warning/12 text-warning" : isCurrent ? "bg-accent/12 text-accent" : "bg-surface-2 text-muted",
                    )}
                  >
                    {isCurrent ? `${s.days}d so far${stuck ? " · stuck" : ""}` : `${s.days}d`}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {nextStep && (
        <p className="mt-4 flex items-start gap-2 border-t border-border pt-3 text-[13px] text-foreground">
          <span className="shrink-0 font-medium text-muted">Next step</span>
          <span className="min-w-0">{nextStep}</span>
        </p>
      )}
    </div>
  );
}
