import * as React from "react";
import { Check, ChevronDown, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type TraceStep = {
  title: string;
  /** Short result shown as a chip, like "6 sources". */
  meta?: string;
  /** Optional detail line under the title. */
  detail?: string;
  status?: "done" | "active" | "pending";
};

export function ReasoningTrace({
  summary,
  steps,
  defaultOpen = true,
  className,
}: {
  summary: string;
  steps: TraceStep[];
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details open={defaultOpen} className={cn("group w-full max-w-md text-[13px]", className)}>
      <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-control px-1 py-0.5 font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        {summary}
        <ChevronDown className="size-3.5 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <ol className="relative mt-2 ml-[9px] flex flex-col gap-3 border-l border-border pl-5">
        {steps.map((s, i) => {
          const status = s.status ?? "done";
          return (
            <li key={i} className="relative">
              <span
                className={cn(
                  "absolute top-0.5 -left-[29px] flex size-[17px] items-center justify-center rounded-full bg-surface shadow-ui",
                  status === "pending" && "shadow-none ring-1 ring-border",
                )}
                aria-hidden
              >
                {status === "done" && <Check className="size-2.5 text-success" strokeWidth={3} />}
                {status === "active" && <LoaderCircle className="size-2.5 animate-spin text-accent motion-reduce:animate-none" strokeWidth={3} />}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn(status === "pending" ? "text-muted" : "text-foreground")}>{s.title}</span>
                {s.meta && (
                  <span className="rounded-pill bg-surface-2 px-2 py-px text-[11px] text-muted tabular-nums">{s.meta}</span>
                )}
              </div>
              {s.detail && <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.detail}</p>}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
