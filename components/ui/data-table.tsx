import * as React from "react";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: keyof T & string;
  header: string;
  align?: "left" | "right";
  render?: (row: T) => React.ReactNode;
};

export function DataTable<T extends Record<string, unknown>>({
  columns,
  rows,
  caption,
  className,
}: {
  columns: Column<T>[];
  rows: T[];
  caption?: string;
  className?: string;
}) {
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
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-border last:border-0 hover:bg-surface-2">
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
