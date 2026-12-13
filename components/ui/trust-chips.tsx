import * as React from "react";
import { cn } from "@/lib/utils";

export type TrustChip = { icon?: React.ReactNode; strong: string; rest?: string };

/** A joined row of small proof points, e.g. "Hosted in the US · No AI training". */
export function TrustChips({ items, className }: { items: TrustChip[]; className?: string }) {
  return (
    <ul
      className={cn(
        "inline-flex flex-wrap items-stretch divide-x divide-border overflow-hidden rounded-pill border border-border bg-surface text-xs shadow-ui",
        className,
      )}
    >
      {items.map((item) => (
        <li key={item.strong} className="flex items-center gap-2 px-3 py-1.5">
          {item.icon && <span className="text-accent [&_svg]:size-3.5">{item.icon}</span>}
          <span className="font-medium">{item.strong}</span>
          {item.rest && <span className="text-muted">{item.rest}</span>}
        </li>
      ))}
    </ul>
  );
}
