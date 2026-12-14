"use client";
/**
 * IntegrationGrid: a searchable, filterable grid of integration cards with an initials tile, category chip, one-line description and Connect / Manage status.
 *
 * Use when: a settings or marketplace page lists the apps a product connects to and lets people find and connect them.
 *
 * Usage:
 * ```tsx
 * <IntegrationGrid
 *   integrations={[
 *     { id: "slack", name: "Chatline", category: "Messaging", description: "Post alerts to a channel.", connected: true },
 *     { id: "ledger", name: "Ledgerly", category: "Finance", description: "Sync paid invoices nightly." },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Search, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type Integration = {
  id: string;
  name: string;
  category: string;
  description: string;
  connected?: boolean;
  /** Tile text; defaults to the name's initials. */
  initials?: string;
  /** Index into the tile tint palette (0–5); defaults to a hash of the name. */
  tint?: number;
  manageHref?: string;
};

export type IntegrationGridProps = {
  integrations: Integration[];
  title?: string;
  /** Category pills; defaults to the categories found in the data, in order. */
  categories?: string[];
  searchPlaceholder?: string;
  onConnect?: (integration: Integration) => void;
  onManage?: (integration: Integration) => void;
  emptyText?: string;
  className?: string;
};

/** Fixed brand-ish tints: light fill with dark ink, readable in light and dark themes alike. */
const palette = [
  { bg: "#e3eaff", fg: "#1f45c9" },
  { bg: "#dff3e6", fg: "#16663a" },
  { bg: "#fde8d7", fg: "#9a4208" },
  { bg: "#f6dfe9", fg: "#9b1f55" },
  { bg: "#e9e3fb", fg: "#5531b8" },
  { bg: "#dcf1f4", fg: "#0d6170" },
];

function initialsOf(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function IntegrationGrid({
  integrations,
  title = "Integrations",
  categories,
  searchPlaceholder = "Search integrations",
  onConnect,
  onManage,
  emptyText = "No integrations match.",
  className,
}: IntegrationGridProps) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("All");
  const [connected, setConnected] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(integrations.map((i) => [i.id, !!i.connected])),
  );

  const cats = ["All", ...(categories ?? Array.from(new Set(integrations.map((i) => i.category))))];
  const q = query.trim().toLowerCase();
  const shown = integrations.filter(
    (i) =>
      (category === "All" || i.category === category) &&
      (!q || `${i.name} ${i.category} ${i.description}`.toLowerCase().includes(q)),
  );
  const connectedCount = integrations.filter((i) => connected[i.id]).length;

  function connect(i: Integration) {
    setConnected((c) => ({ ...c, [i.id]: true }));
    onConnect?.(i);
  }

  return (
    <section aria-label={title} className={cn("w-full rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}>
      <header className="flex flex-col gap-2.5 px-2.5 pb-2.5 pt-1.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h3 className="text-[14px] font-semibold tracking-tight text-foreground">{title}</h3>
            <span className="text-xs text-muted tabular-nums">{connectedCount} connected</span>
          </div>
          <label className="relative w-full sm:w-56">
            <span className="sr-only">{searchPlaceholder}</span>
            <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-control border border-border bg-surface pl-8 pr-2.5 text-[13px] text-foreground shadow-ui outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
        </div>
        <div role="group" aria-label="Filter by category" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                "shrink-0 rounded-pill px-3 py-1 text-xs font-medium transition-colors",
                focus,
                category === c ? "bg-surface text-foreground shadow-ui ring-1 ring-border" : "text-muted hover:text-foreground",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      {shown.length === 0 ? (
        <p className="rounded-ui border border-border bg-surface px-4 py-10 text-center text-[13px] text-muted shadow-ui">{emptyText}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((i) => {
            const t = palette[(i.tint ?? hash(i.name)) % palette.length];
            const isOn = connected[i.id];
            return (
              <li key={i.id} className="flex min-w-0 flex-col gap-3 rounded-ui border border-border bg-surface p-3.5 shadow-ui">
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[12px] font-bold tracking-tight"
                    style={{ background: t.bg, color: t.fg }}
                  >
                    {i.initials ?? initialsOf(i.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate text-[13px] font-semibold text-foreground">{i.name}</h4>
                    <span className="mt-0.5 inline-block rounded-md bg-surface-2 px-1.5 py-px text-[11px] font-medium text-muted">{i.category}</span>
                  </div>
                </div>
                <p className="line-clamp-2 min-h-[2lh] text-xs text-muted">{i.description}</p>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
                  {isOn ? (
                    <>
                      <span className="flex items-center gap-1.5 text-xs font-medium text-success">
                        <span aria-hidden className="size-1.5 rounded-full bg-success ring-[3px] ring-success/15" />
                        Connected
                      </span>
                      {i.manageHref ? (
                        <a
                          href={i.manageHref}
                          aria-label={`Manage ${i.name}`}
                          className={cn("inline-flex h-7 items-center gap-1 rounded-control border border-border px-2.5 text-xs font-medium text-foreground hover:bg-surface-2", focus)}
                        >
                          <Settings2 aria-hidden className="size-3.5 text-muted" />
                          Manage
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onManage?.(i)}
                          aria-label={`Manage ${i.name}`}
                          className={cn("inline-flex h-7 items-center gap-1 rounded-control border border-border px-2.5 text-xs font-medium text-foreground hover:bg-surface-2", focus)}
                        >
                          <Settings2 aria-hidden className="size-3.5 text-muted" />
                          Manage
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="text-xs text-muted">Not connected</span>
                      <button
                        type="button"
                        onClick={() => connect(i)}
                        aria-label={`Connect ${i.name}`}
                        className={cn("inline-flex h-7 items-center rounded-control bg-primary px-3 text-xs font-medium text-primary-foreground ring-[3px] ring-primary/12 transition-opacity hover:opacity-90", focus)}
                      >
                        Connect
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
