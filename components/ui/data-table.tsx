import * as React from "react";
import { cn } from "@/lib/utils";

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
