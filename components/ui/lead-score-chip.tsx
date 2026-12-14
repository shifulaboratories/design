/**
 * LeadScoreChip: a compact 0–100 score with a ring gauge, a Hot / Warm / Cold label and an
 * optional trend. Hover or focus shows the factors behind the score.
 *
 * Use when: a contact list, record header or deal card needs to show how promising a lead is
 * (fit and engagement) in the space of a badge.
 *
 * Usage:
 * ```tsx
 * <LeadScoreChip score={82} trend={6} factors={["Opened 3 emails", "Visited pricing", "50–200 staff"]} />
 * <LeadScoreChip score={34} size="sm" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type LeadScoreChipProps = {
  /** 0 to 100. */
  score: number;
  /** Points changed since the last period. */
  trend?: number;
  /** Reasons behind the score, shown on hover and focus. */
  factors?: string[];
  /** Score at or above which the lead is Hot (default 70) and Warm (default 40). */
  thresholds?: { hot: number; warm: number };
  size?: "sm" | "md";
  /** Hide the Hot / Warm / Cold word. */
  hideLabel?: boolean;
  className?: string;
};

const grade = {
  hot: { label: "Hot", text: "text-danger", ring: "stroke-danger", bg: "bg-danger/10" },
  warm: { label: "Warm", text: "text-warning", ring: "stroke-warning", bg: "bg-warning/12" },
  cold: { label: "Cold", text: "text-accent", ring: "stroke-accent", bg: "bg-accent/12" },
};

export function LeadScoreChip({ score, trend, factors, thresholds = { hot: 70, warm: 40 }, size = "md", hideLabel, className }: LeadScoreChipProps) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const g = s >= thresholds.hot ? grade.hot : s >= thresholds.warm ? grade.warm : grade.cold;
  const r = 7;
  const c = 2 * Math.PI * r;
  const label = `Lead score ${s} of 100, ${g.label}${trend ? `, ${trend > 0 ? "up" : "down"} ${Math.abs(trend)}` : ""}`;
  const tipId = React.useId();

  return (
    <span className={cn("group/score relative inline-flex", className)}>
      <span
        tabIndex={factors?.length ? 0 : undefined}
        aria-label={label}
        aria-describedby={factors?.length ? tipId : undefined}
        role="img"
        className={cn(
          "inline-flex items-center rounded-pill font-medium tabular-nums",
          g.bg,
          size === "sm" ? "gap-1 py-0.5 pr-2 pl-1 text-[11px]" : "gap-1.5 py-1 pr-2.5 pl-1.5 text-xs",
          factors?.length && "cursor-help focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        )}
      >
        <svg viewBox="0 0 18 18" className={size === "sm" ? "size-3.5" : "size-4"} aria-hidden>
          <circle cx="9" cy="9" r={r} fill="none" strokeWidth="2.5" className="stroke-foreground/10" />
          <circle
            cx="9"
            cy="9"
            r={r}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - s / 100)}
            transform="rotate(-90 9 9)"
            className={g.ring}
          />
        </svg>
        <span className="text-foreground">{s}</span>
        {!hideLabel && <span className={g.text}>{g.label}</span>}
        {trend ? (
          <span className={cn(trend > 0 ? "text-success" : "text-danger")}>
            {trend > 0 ? "▲" : "▼"}
            {Math.abs(trend)}
          </span>
        ) : null}
      </span>
      {factors?.length ? (
        <span
          id={tipId}
          role="tooltip"
          className="pointer-events-none invisible absolute top-full left-0 z-20 mt-1.5 w-56 rounded-[calc(var(--radius)*0.7)] border border-border bg-surface p-2.5 text-xs text-foreground opacity-0 shadow-lg transition-opacity duration-150 group-hover/score:visible group-hover/score:opacity-100 group-focus-within/score:visible group-focus-within/score:opacity-100 motion-reduce:transition-none"
        >
          <span className="mb-1 block font-medium text-muted">Why {s}</span>
          {factors.map((f) => (
            <span key={f} className="flex gap-1.5 py-0.5">
              <span aria-hidden className="text-muted">·</span>
              {f}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}
