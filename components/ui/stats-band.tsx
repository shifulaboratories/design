/**
 * StatsBand: a full-width row of headline numbers with labels and optional notes, split by hairlines.
 *
 * Use when: proving results on a marketing page with three to five big numbers, like hours saved,
 * clients served or uptime, between a hero and the next section.
 *
 * Usage:
 * ```tsx
 * <StatsBand
 *   title="What the work adds up to"
 *   stats={[{ value: "12,400", label: "Hours automated", note: "across 40 clients" }, { value: "3 wks", label: "Median build" }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type Stat = {
  value: string;
  label: string;
  /** Small line under the label, like the source or time window. */
  note?: string;
};

export type StatsBandProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  stats: Stat[];
  /** "plain" sits on the page; "surface" sits in a bordered tray; "inverted" uses primary colours. */
  tone?: "plain" | "surface" | "inverted";
  className?: string;
};

const cols: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-3 lg:grid-cols-5",
};

export function StatsBand({ eyebrow, title, description, stats, tone = "plain", className }: StatsBandProps) {
  const inverted = tone === "inverted";
  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-16", className)}>
      <div
        className={cn(
          tone === "surface" && "rounded-ui border border-border bg-surface p-6 shadow-ui md:p-10",
          inverted && "rounded-ui bg-primary p-6 text-primary-foreground md:p-10",
        )}
      >
        {(eyebrow || title || description) && (
          <div className="mb-10 flex max-w-2xl flex-col gap-3">
            {eyebrow && <p className={cn("label", inverted ? "opacity-90" : "text-muted")}>{eyebrow}</p>}
            {title && <h2 className="display text-3xl leading-[1.1] text-balance md:text-4xl">{title}</h2>}
            {description && <p className={cn("text-base leading-relaxed", inverted ? "opacity-90" : "text-muted")}>{description}</p>}
          </div>
        )}
        <dl className={cn("grid grid-cols-1 gap-y-8", cols[Math.min(Math.max(stats.length, 2), 5)])}>
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={cn(
                "flex flex-col gap-1 sm:px-6",
                i > 0 && "border-t pt-8 sm:border-t-0 sm:border-l sm:pt-0",
                inverted ? "border-primary-foreground/20" : "border-border",
                "sm:first:pl-0",
              )}
            >
              <dt className="order-2 text-sm font-medium">{s.label}</dt>
              <dd className="order-1 display text-4xl tabular-nums md:text-5xl">{s.value}</dd>
              {s.note && <dd className={cn("order-3 text-xs", inverted ? "opacity-90" : "text-muted")}>{s.note}</dd>}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
