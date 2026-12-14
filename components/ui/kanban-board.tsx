import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";

export type KanbanItem = {
  id: string;
  title: string;
  meta: string;
  age?: string;
  /** Highlight an item that needs attention. */
  flag?: "late" | "done";
};

export type KanbanColumn = {
  id: string;
  title: string;
  total?: string;
  items: KanbanItem[];
};

/** Pipeline columns with compact item rows. An empty column shows `emptyText` in a dashed slot. */
export function KanbanBoard({
  columns,
  emptyText = "Nothing here",
  className,
}: {
  columns: KanbanColumn[];
  emptyText?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("grid gap-px overflow-hidden rounded-ui border border-border bg-border", className)}
      style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(150px, 1fr))` }}
    >
      {columns.map((col) => (
        <div key={col.id} className="flex min-w-0 flex-col gap-2 bg-surface-2 p-2">
          <div className="flex items-baseline justify-between px-1 pt-1">
            <p className="text-xs font-medium">{col.title}</p>
            <p className="font-mono text-[10px] text-muted">{col.items.length}</p>
          </div>
          {col.total && <p className="px-1 font-mono text-[11px] text-muted">{col.total}</p>}
          <div className="flex flex-col gap-1.5">
            {col.items.length === 0 && (
              <p className="rounded-ui border border-dashed border-border px-2 py-3 text-center text-[11px] text-muted">{emptyText}</p>
            )}
            {col.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-ui border border-border bg-surface px-2 py-1.5 shadow-ui"
              >
                <Avatar name={item.title} size={22} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{item.title}</p>
                  <p className="truncate font-mono text-[10px] text-muted">{item.meta}</p>
                </div>
                {item.flag === "done" ? (
                  <Check className="size-3.5 text-success" aria-label="Done" />
                ) : (
                  item.age && (
                    <span
                      className={cn(
                        "rounded-pill px-1.5 font-mono text-[10px]",
                        item.flag === "late" ? "bg-warning/15 text-warning" : "text-muted",
                      )}
                    >
                      {item.age}
                    </span>
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
