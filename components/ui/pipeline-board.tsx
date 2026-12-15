/**
 * PipelineBoard: stage columns with counts and money totals, holding compact record cards with age chips or a done check.
 *
 * Use when: you need to show deals, jobs, cases or orders moving through stages, with how long each has been waiting.
 *
 * Usage:
 * ```tsx
 * <PipelineBoard
 *   lateAfter={30}
 *   columns={[
 *     { title: "Site survey", count: 41, total: "$612K", items: [{ name: "Okafor", amount: "$18,400", age: 4 }] },
 *     { title: "Installed", count: 12, total: "$240K", tone: "success", items: [{ name: "Lindqvist", amount: "$22,100", done: true }] },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type PipelineItem = {
  name: string;
  amount?: string;
  /** Days in this stage; shown as a "12d" chip. */
  age?: number;
  /** Shows a check instead of the age chip. */
  done?: boolean;
  href?: string;
};

export type PipelineColumn = {
  title: string;
  count?: number;
  /** Money total for the column, pre-formatted. */
  total?: string;
  /** "success" for a won/closed column: green total and amounts. */
  tone?: "default" | "success" | "accent";
  items: PipelineItem[];
};

export type PipelineBoardProps = {
  columns: PipelineColumn[];
  /** Age in days after which the chip turns warning-tinted. */
  lateAfter?: number;
  /** Highlights one column title (e.g. the stage in focus). */
  activeColumn?: number;
  /** Shown in a dashed slot when a stage has no items. */
  emptyText?: string;
  className?: string;
};

const tints = [
  // Initials stay text-foreground: tone-coloured 10px text on its own tint fails AA in bright themes.
  "bg-accent/15",
  "bg-success/15",
  "bg-warning/15",
  "bg-danger/12",
  "bg-foreground/8",
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return tints[h % tints.length];
}

const totalTone = { default: "text-foreground", success: "text-success", accent: "text-accent" };

function ItemCard({ item, lateAfter, tone }: { item: PipelineItem; lateAfter: number; tone: PipelineColumn["tone"] }) {
  const late = item.age !== undefined && item.age > lateAfter;
  const body = (
    <>
      <span
        aria-hidden
        className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-foreground", tintFor(item.name))}
      >
        {initials(item.name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium leading-tight text-foreground">{item.name}</span>
        {item.amount && (
          <span className={cn("block truncate text-xs leading-tight tabular-nums", tone === "success" ? "text-success" : "text-muted")}>
            {item.amount}
          </span>
        )}
      </span>
      {item.done ? (
        <Check className="size-4 shrink-0 text-success" strokeWidth={2.5} aria-label="Done" />
      ) : (
        item.age !== undefined && (
          <span
            className={cn(
              "shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
              late ? "bg-warning/12 text-warning" : "bg-surface-2 text-muted",
            )}
            aria-label={`${item.age} days${late ? ", overdue" : ""}`}
          >
            {item.age}d
          </span>
        )
      )}
    </>
  );
  const cls = "flex items-center gap-2.5 rounded-control border border-border bg-surface px-2.5 py-2 shadow-ui";
  return item.href ? (
    <a href={item.href} className={cn(cls, "transition-colors hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-accent")}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function PipelineBoard({ columns, lateAfter = 30, activeColumn, emptyText = "Nothing in this stage", className }: PipelineBoardProps) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className)}>
      <div className="flex min-w-max gap-1.5 rounded-ui border border-border bg-surface p-1.5 shadow-ui lg:grid lg:min-w-0" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
        {columns.map((col, i) => (
          <section key={col.title} aria-label={col.title} className="flex w-44 shrink-0 flex-col gap-1.5 lg:w-auto">
            <header className="px-2 pt-1.5 pb-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className={cn("truncate text-xs", i === activeColumn ? "font-semibold text-foreground" : "font-medium text-muted")}>
                  {col.title}
                </h3>
                {col.count !== undefined && <span className="text-xs text-muted tabular-nums">{col.count}</span>}
              </div>
              {col.total && (
                <p className={cn("text-[13px] font-semibold tabular-nums", totalTone[col.tone ?? "default"])}>{col.total}</p>
              )}
            </header>
            <ul className="flex flex-col gap-1.5">
              {col.items.length === 0 && (
                <li className="rounded-ui border border-dashed border-border px-2 py-4 text-center text-[11px] text-muted">{emptyText}</li>
              )}
              {col.items.map((item, j) => (
                <li key={j}>
                  <ItemCard item={item} lateAfter={lateAfter} tone={col.tone} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
