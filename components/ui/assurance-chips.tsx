/**
 * A joined pill of proof points, each with a small tinted icon tile, a bold lead and a muted rest.
 *
 * Use when: a hero or signup area needs a quiet line of reassurance ("SOC 2 audited · Data stays in the EU").
 *
 * Usage:
 * ```tsx
 * <AssuranceChips
 *   items={[
 *     { icon: <Lock />, tone: "blue", lead: "SOC 2", rest: "audited yearly" },
 *     { icon: <Globe />, tone: "green", lead: "EU hosting", rest: "by default" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type AssuranceTone = "blue" | "violet" | "green" | "amber" | "slate";

export type AssuranceChip = {
  /** A lucide icon element; it is sized for you. */
  icon?: React.ReactNode;
  tone?: AssuranceTone;
  lead: string;
  rest?: string;
};

const tones: Record<AssuranceTone, string> = {
  blue: "from-blue-500 to-blue-600",
  violet: "from-violet-500 to-violet-600",
  green: "from-emerald-500 to-emerald-700",
  amber: "from-amber-400 to-amber-600",
  slate: "from-slate-500 to-slate-700",
};

export function AssuranceChips({
  items,
  className,
}: {
  items: AssuranceChip[];
  className?: string;
}) {
  return (
    <ul
      className={cn(
        "inline-flex w-full flex-col divide-y divide-border overflow-hidden rounded-ui border border-border bg-surface text-[13px] shadow-ui",
        "sm:w-auto sm:flex-row sm:flex-wrap sm:divide-x sm:divide-y-0 sm:rounded-control",
        className,
      )}
    >
      {items.map((item) => (
        <li key={item.lead} className="flex items-center gap-2 px-3 py-2 sm:py-1.5">
          {item.icon && (
            <span
              aria-hidden
              className={cn(
                "inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-b text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] [&_svg]:size-3",
                tones[item.tone ?? "blue"],
              )}
            >
              {item.icon}
            </span>
          )}
          <span className="whitespace-nowrap">
            <span className="font-semibold text-foreground">{item.lead}</span>
            {item.rest && <span className="text-muted"> {item.rest}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
