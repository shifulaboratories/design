"use client";
/**
 * EntityList: a card listing records with initials avatars, two lines of text, a tabular value, a status chip and an optional row menu.
 *
 * Use when: you need a compact list of people, accounts, tenants or orders with a status, inside a dashboard or product shot.
 *
 * Usage:
 * ```tsx
 * <EntityList
 *   title="Tenants"
 *   filters={[{ label: "All", value: "all" }, { label: "Late", value: "late" }]}
 *   rows={[{ name: "Maya Fischer", secondary: "Unit 4B · Elm Court", value: "$2,150", status: "Paid", tone: "success" }]}
 * />
 * ```
 *
 * States: pass `loading` for skeleton rows, `error` for a message in place of the rows; `emptyText` shows when nothing matches.
 */
import * as React from "react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export type EntityTone = "neutral" | "accent" | "success" | "warning" | "danger";

export type EntityRow = {
  id?: string;
  name: string;
  secondary?: string;
  /** Right-aligned value, pre-formatted (rendered with tabular numbers). */
  value?: string;
  /** Small muted line under the value. */
  valueHint?: string;
  status?: string;
  tone?: EntityTone;
  /** Filter group this row belongs to; matched against filter values. */
  group?: string;
  href?: string;
};

export type EntityFilter = { label: string; value: string; count?: number };

export type EntityListProps = {
  rows: EntityRow[];
  title?: string;
  /** Shown next to the title; defaults to the number of rows. */
  count?: number;
  /** Filter pills. A filter with value "all" shows every row; others match row.group. */
  filters?: EntityFilter[];
  defaultFilter?: string;
  /** Called when a row's trailing menu button is pressed. Setting it shows the button. */
  onRowAction?: (row: EntityRow) => void;
  /** Show the trailing menu button even without a handler (e.g. in a server-rendered mockup). */
  showRowActions?: boolean;
  emptyText?: string;
  /** Show skeleton rows while data loads. */
  loading?: boolean;
  /** Shown instead of the rows when loading failed. */
  error?: React.ReactNode;
  className?: string;
};

const chip: Record<EntityTone, string> = {
  neutral: "bg-surface-2 text-muted",
  accent: "bg-accent/12 text-accent",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/10 text-danger",
};

const tints = [
  "bg-accent/12 text-accent",
  "bg-success/12 text-success",
  "bg-warning/12 text-warning",
  "bg-danger/10 text-danger",
  "bg-foreground/8 text-foreground",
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

export function EntityList({
  rows,
  title,
  count,
  filters,
  defaultFilter,
  onRowAction,
  showRowActions = false,
  emptyText = "Nothing here yet.",
  loading = false,
  error,
  className,
}: EntityListProps) {
  const [filter, setFilter] = React.useState(defaultFilter ?? filters?.[0]?.value ?? "all");
  const shown = !filters || filter === "all" ? rows : rows.filter((r) => r.group === filter);

  return (
    <div className={cn("w-full overflow-hidden rounded-ui border border-border bg-surface shadow-ui", className)}>
      {(title || filters) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-3">
          {title && (
            <h3 className="mr-auto text-[13px] font-semibold text-foreground">
              {title}
              <span className="ml-1.5 font-normal text-muted tabular-nums">{count ?? rows.length}</span>
            </h3>
          )}
          {filters && (
            <div role="group" aria-label="Filter" className="flex gap-1 overflow-x-auto rounded-pill bg-surface-2 p-0.5">
              {filters.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={filter === f.value}
                  onClick={() => setFilter(f.value)}
                  className={cn(
                    "shrink-0 rounded-pill px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                    filter === f.value ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
                  )}
                >
                  {f.label}
                  {f.count !== undefined && <span className="ml-1 text-muted tabular-nums">{f.count}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {loading ? (
        <ul className="divide-y divide-border" aria-busy="true" aria-label="Loading">
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-2.5">
              <span className="size-8 shrink-0 animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
              <span className="flex flex-1 flex-col gap-1.5">
                <span className="h-3 w-1/3 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
                <span className="h-2.5 w-1/2 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none" />
              </span>
            </li>
          ))}
        </ul>
      ) : error ? (
        <p role="alert" className="px-4 py-8 text-center text-xs text-danger">{error}</p>
      ) : shown.length === 0 ? (
        <p className="px-4 py-8 text-center text-xs text-muted">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-border">
          {shown.map((r, i) => {
            const main = (
              <>
                <span
                  aria-hidden
                  className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", tintFor(r.name))}
                >
                  {initials(r.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-foreground">{r.name}</span>
                  {r.secondary && <span className="block truncate text-xs text-muted">{r.secondary}</span>}
                </span>
                {r.value && (
                  <span className="hidden shrink-0 text-right sm:block">
                    <span className="block text-[13px] font-medium text-foreground tabular-nums">{r.value}</span>
                    {r.valueHint && <span className="block text-xs text-muted tabular-nums">{r.valueHint}</span>}
                  </span>
                )}
                {r.status && (
                  <span className={cn("min-w-[4.75rem] shrink-0 whitespace-nowrap rounded-pill px-2 py-0.5 text-center text-[11px] font-medium", chip[r.tone ?? "neutral"])}>
                    {r.status}
                  </span>
                )}
              </>
            );
            return (
              <li key={r.id ?? i} className="flex items-center gap-1 pr-2 transition-colors hover:bg-surface-2/60">
                {r.href ? (
                  <a
                    href={r.href}
                    className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 pr-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                  >
                    {main}
                  </a>
                ) : (
                  <div className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 pr-2">{main}</div>
                )}
                {(onRowAction || showRowActions) && (
                  <button
                    type="button"
                    aria-label={`Actions for ${r.name}`}
                    onClick={() => onRowAction?.(r)}
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <MoreHorizontal className="size-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
