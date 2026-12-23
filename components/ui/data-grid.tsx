"use client";
/**
 * DataGrid: a full data table with search, column filters, click-to-sort headers, pagination, row
 * selection and a bulk-action bar. Handles loading, empty, no-match and error states.
 * DataTable is the plain read-only version.
 *
 * Use when: people need to find, sort and act on many records at once (contacts, orders, invoices, tickets). Use DataTable for a small read-only list.
 *
 * Usage:
 * ```tsx
 * <DataGrid
 *   title="Customers"
 *   rows={customers}
 *   getRowId={(r) => r.id}
 *   columns={[
 *     { key: "name", header: "Name" },
 *     { key: "plan", header: "Plan", filter: true },
 *     { key: "mrr", header: "MRR", align: "right", render: (r) => `$${r.mrr}` },
 *   ]}
 *   selectable
 *   bulkActions={[{ label: "Export", onAction: (rows) => exportCsv(rows) }]}
 * />
 * <DataGrid title="Customers" rows={[]} columns={columns} getRowId={(r) => r.id} state="loading" />
 * ```
 */
import * as React from "react";
import { AlertTriangle, ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Inbox, RotateCw, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type DataGridColumn<T> = {
  key: keyof T & string;
  header: string;
  align?: "left" | "right";
  /** Defaults to true. */
  sortable?: boolean;
  /** Value used for sorting and search; defaults to row[key]. */
  sortValue?: (row: T) => string | number | null | undefined;
  /** Adds a dropdown filter built from the column's distinct values. */
  filter?: boolean;
  /** Custom cell content. */
  render?: (row: T) => React.ReactNode;
  /** Hide the column below this breakpoint. */
  hideBelow?: "sm" | "md" | "lg";
  /** Extra classes for the cells, e.g. a width. */
  className?: string;
};

export type DataGridBulkAction<T> = {
  label: string;
  icon?: React.ReactNode;
  tone?: "default" | "danger";
  /** Receives the selected rows. Return true (or a promise of true) to clear the selection afterwards. */
  onAction: (rows: T[]) => void | boolean | Promise<void | boolean>;
};

export type DataGridState = "ready" | "loading" | "empty" | "error";

export type DataGridSort = { key: string; direction: "asc" | "desc" };

export type DataGridProps<T> = {
  rows: T[];
  columns: DataGridColumn<T>[];
  getRowId: (row: T) => string;
  /** Names a row for its checkbox label; defaults to the first column's value. */
  rowLabel?: (row: T) => string;
  title?: string;
  /** Muted text beside the title; defaults to the row count. */
  description?: string;
  /** Show a search box over every column. Defaults to true. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Rows per page. Defaults to 10. */
  pageSize?: number;
  /** Choices for rows per page. Defaults to [10, 25, 50]. */
  pageSizes?: number[];
  defaultSort?: DataGridSort;
  /** Adds checkboxes and a bulk-action bar. */
  selectable?: boolean;
  bulkActions?: DataGridBulkAction<T>[];
  /** Called whenever the selection changes. */
  onSelectionChange?: (ids: string[]) => void;
  /** Called when a row is activated (click or Enter). */
  onRowClick?: (row: T) => void;
  /** Extra controls at the right of the toolbar, e.g. an "Add" button. */
  actions?: React.ReactNode;
  state?: DataGridState;
  error?: string;
  /** Message when there are no rows at all. */
  empty?: React.ReactNode;
  onRetry?: () => void;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const hide = { sm: "hidden @lg:table-cell", md: "hidden @2xl:table-cell", lg: "hidden @4xl:table-cell" } as const;
const control =
  "h-8 rounded-[calc(var(--radius)*0.7)] border border-border bg-surface text-[13px] text-foreground transition-colors hover:bg-surface-2";

function valueOf<T>(row: T, col: DataGridColumn<T>) {
  const v = col.sortValue ? col.sortValue(row) : (row as Record<string, unknown>)[col.key];
  return v as string | number | null | undefined;
}

function compare(a: unknown, b: unknown) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" });
}

function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      className={cn("size-4 cursor-pointer rounded-[4px] accent-accent", focus)}
    />
  );
}

export function DataGrid<T>({
  rows,
  columns,
  getRowId,
  rowLabel,
  title,
  description,
  searchable = true,
  searchPlaceholder = "Search…",
  pageSize: initialPageSize = 10,
  pageSizes = [10, 25, 50],
  defaultSort,
  selectable = false,
  bulkActions = [],
  onSelectionChange,
  onRowClick,
  actions,
  state = "ready",
  error = "The records didn't load. Check your connection and try again.",
  empty = "No records yet.",
  onRetry,
  className,
}: DataGridProps<T>) {
  const uid = React.useId();
  const [query, setQuery] = React.useState("");
  const [filters, setFilters] = React.useState<Record<string, string>>({});
  const [sort, setSort] = React.useState<DataGridSort | null>(defaultSort ?? null);
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(initialPageSize);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [busy, setBusy] = React.useState<string | null>(null);

  const updateSelected = (next: Set<string>) => {
    setSelected(next);
    onSelectionChange?.([...next]);
  };

  // Drop selected ids whose rows are gone.
  const ids = React.useMemo(() => new Set(rows.map(getRowId)), [rows, getRowId]);
  const liveSelected = React.useMemo(() => new Set([...selected].filter((id) => ids.has(id))), [selected, ids]);

  const facets = React.useMemo(
    () =>
      columns
        .filter((c) => c.filter)
        .map((c) => ({
          col: c,
          options: [...new Set(rows.map((r) => valueOf(r, c)).filter((v) => v != null && v !== "").map(String))].sort((a, b) =>
            compare(a, b),
          ),
        })),
    [columns, rows],
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows.filter((r) =>
      Object.entries(filters).every(([key, v]) => {
        const col = columns.find((c) => c.key === key);
        return !v || !col || String(valueOf(r, col) ?? "") === v;
      }),
    );
    if (q) out = out.filter((r) => columns.some((c) => String(valueOf(r, c) ?? "").toLowerCase().includes(q)));
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col) {
        const dir = sort.direction === "asc" ? 1 : -1;
        out = [...out].sort((a, b) => dir * compare(valueOf(a, col), valueOf(b, col)));
      }
    }
    return out;
  }, [rows, columns, query, filters, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);
  const pageRows = filtered.slice(current * pageSize, current * pageSize + pageSize);
  const pageIds = pageRows.map(getRowId);
  const pageChecked = pageIds.length > 0 && pageIds.every((id) => liveSelected.has(id));
  const pageSome = pageIds.some((id) => liveSelected.has(id));
  const narrowed = query.trim() !== "" || Object.values(filters).some(Boolean);
  const colSpan = columns.length + (selectable ? 1 : 0);

  const resetPage = () => setPage(0);
  const toggleSort = (key: string) => {
    setSort((s) => (!s || s.key !== key ? { key, direction: "asc" } : s.direction === "asc" ? { key, direction: "desc" } : null));
    resetPage();
  };
  const clearFilters = () => {
    setQuery("");
    setFilters({});
    resetPage();
  };
  const toggleRow = (id: string, on: boolean) => {
    const next = new Set(liveSelected);
    if (on) next.add(id);
    else next.delete(id);
    updateSelected(next);
  };
  const togglePage = (on: boolean) => {
    const next = new Set(liveSelected);
    pageIds.forEach((id) => (on ? next.add(id) : next.delete(id)));
    updateSelected(next);
  };
  const runAction = async (a: DataGridBulkAction<T>) => {
    const chosen = rows.filter((r) => liveSelected.has(getRowId(r)));
    setBusy(a.label);
    try {
      const done = await a.onAction(chosen);
      if (done === true) updateSelected(new Set());
    } finally {
      setBusy(null);
    }
  };

  const loading = state === "loading";
  const failed = state === "error";
  const count = state === "ready" ? liveSelected.size : 0;
  const noRows = !loading && !failed && (state === "empty" || rows.length === 0);
  const noMatch = !loading && !failed && !noRows && filtered.length === 0;

  return (
    <section
      aria-labelledby={title ? `${uid}-title` : undefined}
      aria-label={title ? undefined : "Records"}
      className={cn("@container relative w-full min-w-0 overflow-hidden rounded-ui border border-border bg-surface shadow-ui", className)}
    >
      {/* Toolbar, or the bulk bar when rows are selected. */}
      <div className="flex min-h-14 flex-wrap items-center gap-2 border-b border-border px-3 py-2.5 @lg:px-4">
        {count > 0 ? (
          <>
            <p className="mr-auto flex items-center gap-2 text-[13px] font-medium text-foreground">
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-pill bg-foreground px-1.5 text-xs text-background tabular-nums">
                {count}
              </span>
              selected
              {count < filtered.length && (
                <button
                  type="button"
                  onClick={() => updateSelected(new Set([...liveSelected, ...filtered.map(getRowId)]))}
                  className={cn("rounded-sm text-[13px] font-normal text-foreground underline underline-offset-2 hover:decoration-2", focus)}
                >
                  Select all {filtered.length}
                </button>
              )}
              <button
                type="button"
                onClick={() => updateSelected(new Set())}
                className={cn("rounded-sm text-[13px] font-normal text-muted underline-offset-2 hover:text-foreground hover:underline", focus)}
              >
                Clear
              </button>
            </p>
            {bulkActions.map((a) => (
              <button
                key={a.label}
                type="button"
                disabled={busy !== null}
                onClick={() => runAction(a)}
                className={cn(
                  control,
                  "inline-flex items-center gap-1.5 px-3 font-medium disabled:cursor-wait disabled:opacity-60",
                  a.tone === "danger" && "text-danger hover:bg-danger/10",
                  focus,
                )}
              >
                {busy === a.label ? <RotateCw aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" /> : a.icon}
                {a.label}
              </button>
            ))}
          </>
        ) : (
          <>
            {title && (
              <div className="mr-auto flex min-w-0 items-baseline gap-2">
                <h3 id={`${uid}-title`} className="truncate text-sm font-semibold text-foreground">
                  {title}
                </h3>
                {!loading && !failed && (
                  <span className="text-xs text-muted tabular-nums">
                    {description ?? (narrowed ? `${filtered.length} of ${rows.length}` : `${rows.length}`)}
                  </span>
                )}
              </div>
            )}
            {searchable && (
              <label className={cn("relative flex items-center", !title && "mr-auto")}>
                <span className="sr-only">Search {title ?? "records"}</span>
                <Search aria-hidden className="pointer-events-none absolute left-2.5 size-3.5 text-muted" />
                <input
                  type="search"
                  value={query}
                  disabled={loading || failed}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    resetPage();
                  }}
                  placeholder={searchPlaceholder}
                  className={cn(control, "w-44 pl-8 pr-2 placeholder:text-muted hover:bg-surface @lg:w-56 disabled:opacity-60", focus)}
                />
              </label>
            )}
            {facets.map(({ col, options }) => (
              <label key={col.key} className="relative">
                <span className="sr-only">Filter by {col.header}</span>
                <select
                  value={filters[col.key] ?? ""}
                  disabled={loading || failed}
                  onChange={(e) => {
                    setFilters((f) => ({ ...f, [col.key]: e.target.value }));
                    resetPage();
                  }}
                  className={cn(control, "cursor-pointer px-2.5 disabled:opacity-60", filters[col.key] && "border-accent/50 bg-accent/12", focus)}
                >
                  <option value="">All {col.header.toLowerCase()}</option>
                  {options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            {narrowed && (
              <button
                type="button"
                onClick={clearFilters}
                className={cn("inline-flex h-8 items-center gap-1 rounded-sm px-1.5 text-[13px] text-muted hover:text-foreground", focus)}
              >
                <X aria-hidden className="size-3.5" /> Reset
              </button>
            )}
            {actions}
          </>
        )}
        <span className="sr-only" aria-live="polite">
          {count > 0 ? `${count} selected` : ""}
        </span>
      </div>

      <div className="relative overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          {title && <caption className="sr-only">{title}</caption>}
          <thead>
            <tr className="border-b border-border bg-surface-2/60">
              {selectable && (
                <th scope="col" className="w-10 py-2 pl-4 pr-1 text-left">
                  {count > 0 || (!loading && !failed && !noRows && pageRows.length > 0) ? (
                    <Checkbox
                      label="Select all rows on this page"
                      checked={pageChecked}
                      indeterminate={!pageChecked && pageSome}
                      onChange={togglePage}
                    />
                  ) : (
                    <span className="sr-only">Select</span>
                  )}
                </th>
              )}
              {columns.map((c) => {
                const sortable = c.sortable !== false;
                const dir = sort?.key === c.key ? sort.direction : null;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={dir ? (dir === "asc" ? "ascending" : "descending") : sortable ? "none" : undefined}
                    className={cn(
                      "whitespace-nowrap px-4 py-2 text-xs font-medium text-muted",
                      c.align === "right" ? "text-right" : "text-left",
                      c.hideBelow && hide[c.hideBelow],
                      c.className,
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(c.key)}
                        className={cn(
                          "-mx-1 inline-flex items-center gap-1 rounded-sm px-1 py-0.5 transition-colors hover:text-foreground",
                          dir && "text-foreground",
                          c.align === "right" && "flex-row-reverse",
                          focus,
                        )}
                      >
                        {c.header}
                        {dir === "asc" ? (
                          <ArrowUp aria-hidden className="size-3" />
                        ) : dir === "desc" ? (
                          <ArrowDown aria-hidden className="size-3" />
                        ) : (
                          <ChevronsUpDown aria-hidden className="size-3 opacity-50" />
                        )}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody aria-busy={loading || undefined}>
            {loading &&
              Array.from({ length: Math.min(pageSize, 6) }, (_, i) => (
                <tr key={`sk-${i}`} className="border-b border-border last:border-0">
                  {selectable && (
                    <td className="py-3.5 pl-4 pr-1">
                      <span className="block size-4 animate-pulse rounded-[4px] bg-surface-2 motion-reduce:animate-none" />
                    </td>
                  )}
                  {columns.map((c, k) => (
                    <td key={c.key} className={cn("px-4 py-3.5", c.hideBelow && hide[c.hideBelow])}>
                      <span
                        className={cn(
                          "block h-3 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none",
                          c.align === "right" ? "ml-auto w-14" : k === 0 ? "w-3/4" : "w-1/2",
                        )}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            {loading && (
              <tr className="sr-only">
                <td colSpan={colSpan}>Loading records</td>
              </tr>
            )}

            {(failed || noRows || noMatch) && (
              <tr>
                <td colSpan={colSpan} className="px-6 py-14">
                  <div role={failed ? "alert" : undefined} className="flex flex-col items-center gap-2 text-center">
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-10 items-center justify-center rounded-full",
                        failed ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted",
                      )}
                    >
                      {failed ? <AlertTriangle className="size-4" /> : noMatch ? <Search className="size-4" /> : <Inbox className="size-4" />}
                    </span>
                    <p className="text-sm font-medium text-foreground">
                      {failed ? "Couldn't load records" : noMatch ? "No matches" : "Nothing here yet"}
                    </p>
                    <p className="max-w-xs text-[13px] text-muted">
                      {failed ? error : noMatch ? "Nothing matches your search and filters." : empty}
                    </p>
                    {failed && onRetry && (
                      <button
                        type="button"
                        onClick={onRetry}
                        className={cn(control, "mt-1 inline-flex items-center gap-1.5 rounded-pill px-3 text-xs font-medium", focus)}
                      >
                        <RotateCw aria-hidden className="size-3.5" /> Try again
                      </button>
                    )}
                    {noMatch && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className={cn(control, "mt-1 inline-flex items-center gap-1.5 rounded-pill px-3 text-xs font-medium", focus)}
                      >
                        Clear search and filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}

            {!loading &&
              !failed &&
              !noRows &&
              pageRows.map((row) => {
                const id = getRowId(row);
                const on = liveSelected.has(id);
                return (
                  <tr
                    key={id}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === "Enter" && e.target === e.currentTarget) onRowClick(row);
                          }
                        : undefined
                    }
                    className={cn(
                      "border-b border-border transition-colors last:border-0",
                      on ? "bg-accent/12" : "hover:bg-surface-2",
                      onRowClick && cn("cursor-pointer", "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"),
                    )}
                  >
                    {selectable && (
                      <td className="py-3 pl-4 pr-1">
                        <Checkbox label={`Select ${rowLabel ? rowLabel(row) : String(valueOf(row, columns[0]) ?? id)}`} checked={on} onChange={(v) => toggleRow(id, v)} />
                      </td>
                    )}
                    {columns.map((c, k) => (
                      <td
                        key={c.key}
                        className={cn(
                          "px-4 py-3 text-foreground",
                          c.align === "right" && "text-right font-mono tabular-nums",
                          k === 0 && "font-medium",
                          c.hideBelow && hide[c.hideBelow],
                          c.className,
                        )}
                      >
                        {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? "")}
                      </td>
                    ))}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!failed && !noRows && (
        <nav
          aria-label="Pagination"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-3 py-2.5 text-[13px] text-muted @lg:px-4"
        >
          <label className="flex items-center gap-2">
            Rows per page
            <select
              value={pageSize}
              disabled={loading}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                resetPage();
              }}
              className={cn(control, "h-7 cursor-pointer px-1.5 tabular-nums", focus)}
            >
              {[...new Set([...pageSizes, initialPageSize])]
                .sort((a, b) => a - b)
                .map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
            </select>
          </label>
          <div className="flex items-center gap-3">
            <span className="tabular-nums" aria-live="polite">
              {loading
                ? "Loading…"
                : filtered.length === 0
                  ? "0 of 0"
                  : `${current * pageSize + 1}–${Math.min(filtered.length, (current + 1) * pageSize)} of ${filtered.length}`}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Previous page"
                disabled={loading || current === 0}
                onClick={() => setPage(current - 1)}
                className={cn(control, "inline-flex size-7 items-center justify-center disabled:pointer-events-none disabled:opacity-40", focus)}
              >
                <ChevronLeft aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={loading || current >= pages - 1}
                onClick={() => setPage(current + 1)}
                className={cn(control, "inline-flex size-7 items-center justify-center disabled:pointer-events-none disabled:opacity-40", focus)}
              >
                <ChevronRight aria-hidden className="size-4" />
              </button>
            </div>
          </div>
        </nav>
      )}
    </section>
  );
}

/* DataTable: the simple read-only table, for short lists. */
export type Column<T> = {
  key: keyof T & string;
  header: string;
  align?: "left" | "right";
  render?: (row: T) => React.ReactNode;
};

/**
 * Typed table with right-aligned numbers and a caption bar.
 * Handles its own states: `loading` draws skeleton rows, `error` shows a
 * message in place of the rows, and an empty `rows` shows `empty`.
 */
export function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  caption,
  loading = false,
  error,
  empty = "Nothing here yet.",
  className,
}: {
  columns: Column<T>[];
  rows: T[];
  caption?: string;
  /** Show skeleton rows while data loads. */
  loading?: boolean;
  /** Shown instead of the rows when loading failed. */
  error?: React.ReactNode;
  /** Shown when there are no rows. */
  empty?: React.ReactNode;
  className?: string;
}) {
  const message = error ?? (!loading && rows.length === 0 ? empty : null);
  return (
    <div className={cn("overflow-hidden rounded-ui border border-border bg-surface shadow-ui", className)}>
      {caption && (
        <div className="border-b border-border px-4 py-3">
          <p className="label text-muted">{caption}</p>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "label px-4 py-2.5 font-normal text-muted",
                    c.align === "right" ? "text-right" : "text-left",
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody aria-busy={loading || undefined}>
            {loading &&
              Array.from({ length: 3 }, (_, i) => (
                <tr key={`skeleton-${i}`} className="border-b border-border last:border-0">
                  {columns.map((c) => (
                    <td key={c.key} className="px-4 py-3.5">
                      <span className={cn("block h-3 animate-pulse rounded-pill bg-surface-2 motion-reduce:animate-none", c.align === "right" ? "ml-auto w-12" : "w-2/3")} />
                    </td>
                  ))}
                </tr>
              ))}
            {message && (
              <tr>
                <td colSpan={columns.length} className={cn("px-4 py-10 text-center text-sm", error ? "text-danger" : "text-muted")} role={error ? "alert" : undefined}>
                  {message}
                </td>
              </tr>
            )}
            {!loading && !error && rows.map((row, i) => (
              <tr key={i} className="border-b border-border transition-colors last:border-0 hover:bg-surface-2">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn("px-4 py-3", c.align === "right" && "text-right font-mono tabular-nums")}
                  >
                    {c.render ? c.render(row) : String(row[c.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
