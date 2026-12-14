/**
 * MetricTile: a big headline number with a label, a weighted segmented bar (optional marker tick) and a footnote.
 *
 * Use when: a dashboard or product shot needs a few headline KPIs with a sense of composition or progress toward a goal.
 *
 * Usage:
 * ```tsx
 * <MetricRow>
 *   <MetricTile label="Pipeline value" value="2,418,000" prefix="$" segments={[{ value: 3 }, { value: 2, opacity: 0.5 }]} footnote="212 open deals" />
 *   <MetricTile label="Oldest quote" value="38" unit="days" tone="warning" segments={[{ value: 70 }, { value: 30, tone: "muted" }]} marker={55} />
 * </MetricRow>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type MetricTone = "foreground" | "accent" | "success" | "warning" | "danger";
export type SegmentTone = MetricTone | "muted";

export type MetricSegment = {
  /** Relative weight; segments are sized proportionally to the sum. */
  value: number;
  /** Defaults to the tile's tone (accent when the tile tone is foreground). */
  tone?: SegmentTone;
  /** 0–1. Defaults to 1. */
  opacity?: number;
  /** Accessible name for this slice, shown as a tooltip. */
  label?: string;
};

export type MetricTileProps = {
  label: string;
  value: string;
  prefix?: string;
  unit?: string;
  tone?: MetricTone;
  segments?: MetricSegment[];
  /** Position of a marker tick on the bar, 0–100. */
  marker?: number;
  markerLabel?: string;
  footnote?: React.ReactNode;
  /** Muted text appended after the footnote, e.g. "· $1.2M goal". */
  footnoteMuted?: React.ReactNode;
  className?: string;
};

const valueTone: Record<MetricTone, string> = {
  foreground: "text-foreground",
  accent: "text-accent",
  success: "text-foreground",
  warning: "text-warning",
  danger: "text-danger",
};

const segmentBg: Record<SegmentTone, string> = {
  foreground: "bg-foreground",
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  muted: "bg-foreground/10",
};

export function MetricTile({
  label,
  value,
  prefix,
  unit,
  tone = "foreground",
  segments,
  marker,
  markerLabel,
  footnote,
  footnoteMuted,
  className,
}: MetricTileProps) {
  const total = segments?.reduce((s, x) => s + Math.max(0, x.value), 0) ?? 0;
  const fallback: SegmentTone = tone === "foreground" ? "accent" : tone;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2.5 rounded-ui border border-border bg-surface p-3.5 shadow-ui sm:p-4", className)}>
      <p className="truncate text-xs text-muted">{label}</p>
      <p className={cn("display truncate text-[28px] leading-none tabular-nums sm:text-3xl", valueTone[tone])}>
        {prefix}
        {value}
        {unit && <span className="ml-1.5 text-sm font-medium tracking-normal">{unit}</span>}
      </p>
      {segments && total > 0 && (
        <div className="relative">
          <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-pill bg-foreground/8" role="img" aria-label={segments.map((s) => s.label).filter(Boolean).join(", ") || label}>
            {segments.map((s, i) => (
              <span
                key={i}
                title={s.label}
                className={cn("h-full first:rounded-l-pill last:rounded-r-pill", segmentBg[s.tone ?? fallback])}
                style={{ width: `${(Math.max(0, s.value) / total) * 100}%`, opacity: s.opacity ?? 1 }}
              />
            ))}
          </div>
          {marker !== undefined && (
            <span
              className="absolute -top-0.5 h-2.5 w-0.5 -translate-x-1/2 rounded-pill bg-foreground"
              style={{ left: `${Math.min(100, Math.max(0, marker))}%` }}
              title={markerLabel}
              aria-label={markerLabel ?? `Marker at ${marker}%`}
              role="img"
            />
          )}
        </div>
      )}
      {(footnote || footnoteMuted) && (
        <p className="truncate text-xs text-foreground/80">
          {footnote}
          {footnoteMuted && <span className="text-muted"> {footnoteMuted}</span>}
        </p>
      )}
    </div>
  );
}

/** Lays 2–4 MetricTiles side by side inside one grey tray. Stacks on small screens. */
export function MetricRow({ children, className }: { children: React.ReactNode; className?: string }) {
  const count = React.Children.count(children);
  return (
    <div
      className={cn(
        "grid w-full grid-cols-1 gap-1.5 rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5",
        count >= 2 && "sm:grid-cols-2",
        count >= 3 && "lg:grid-cols-3",
        count >= 4 && "lg:grid-cols-4",
        className,
      )}
    >
      {children}
    </div>
  );
}
