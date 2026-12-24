"use client";
/**
 * ApprovalQueue: an inbox of requests waiting on a decision (expenses, discounts, time off, purchase orders),
 * each with a type chip, requester, amount, age and an optional note, and Approve / Decline buttons.
 * Decided items fold into a muted row with an Undo link.
 *
 * Use when: an ops, finance or manager dashboard needs people to clear sign-offs quickly, or a landing page
 * shows how approvals move out of email and into one queue.
 *
 * Usage:
 * ```tsx
 * <ApprovalQueue
 *   items={[
 *     { id: "1", type: "Expense", title: "Van tyres", requester: "Marco Diaz", amount: "$640.00", age: "2h", note: "Rear pair failed inspection" },
 *   ]}
 *   onDecide={(id, decision) => save(id, decision)}
 * />
 * ```
 */
import * as React from "react";
import { Check, Undo2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ApprovalDecision = "approved" | "declined";

export type ApprovalItem = {
  id: string;
  /** Kind of request, like "Expense", "Discount", "Time off". */
  type: string;
  title: string;
  requester: string;
  /** Pre-formatted amount or quantity, like "$640.00" or "3 days". */
  amount?: string;
  /** Time waiting, like "2h" or "3d". */
  age: string;
  note?: string;
  /** Mark as urgent or over a policy limit. */
  flag?: string;
};

export type ApprovalQueueProps = {
  items: ApprovalItem[];
  title?: string;
  onDecide?: (id: string, decision: ApprovalDecision | null) => void;
  className?: string;
};

const tints = [
  "bg-[#fde4e4] text-[#b42318]",
  "bg-[#dde8fd] text-[#1d4ed8]",
  "bg-[#dcf3e4] text-[#166534]",
  "bg-[#ede4fd] text-[#6d28d9]",
  "bg-[#fdebd8] text-[#9a3412]",
  "bg-[#d8f1f4] text-[#0e7490]",
];

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % tints.length;
  return tints[h];
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function ApprovalQueue({ items, title = "Waiting on you", onDecide, className }: ApprovalQueueProps) {
  const [decided, setDecided] = React.useState<Record<string, ApprovalDecision>>({});
  const pending = items.filter((i) => !decided[i.id]).length;

  function decide(id: string, d: ApprovalDecision | null) {
    setDecided((prev) => {
      const next = { ...prev };
      if (d) next[id] = d;
      else delete next[id];
      return next;
    });
    onDecide?.(id, d);
  }

  return (
    <section className={cn("@container w-full max-w-xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)} aria-label={title}>
      <header className="flex items-baseline justify-between gap-3 px-2.5 pt-1.5 pb-2.5">
        <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
        <span className="text-xs text-muted tabular-nums" aria-live="polite">
          {pending ? `${pending} pending` : "All clear"}
        </span>
      </header>
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
        {items.map((i) => {
          const d = decided[i.id];
          if (d) {
            return (
              <li key={i.id} className="flex items-center gap-2 px-3.5 py-2.5 text-[13px] text-muted">
                <span
                  className={cn(
                    "inline-flex size-5 items-center justify-center rounded-full",
                    d === "approved" ? "bg-success/12 text-success" : "bg-danger/10 text-danger",
                  )}
                  aria-hidden
                >
                  {d === "approved" ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />}
                </span>
                <span className="truncate">
                  {d === "approved" ? "Approved" : "Declined"}: {i.title}
                </span>
                <button
                  type="button"
                  onClick={() => decide(i.id, null)}
                  className="ml-auto inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-medium hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Undo2 className="size-3" aria-hidden />
                  Undo
                </button>
              </li>
            );
          }
          return (
            <li key={i.id} className="flex flex-col gap-2.5 px-3.5 py-3 @md:flex-row @md:items-center">
              <span
                className={cn("hidden size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold @md:flex", tintFor(i.requester))}
                aria-hidden
              >
                {initials(i.requester)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">{i.type}</span>
                  {i.flag && <span className="rounded-pill bg-warning/14 px-2 py-0.5 text-[11px] font-medium text-warning">{i.flag}</span>}
                  <span className="text-[11px] text-muted tabular-nums">{i.age} ago</span>
                </div>
                <p className="mt-1 flex gap-1.5 text-[13.5px] font-medium">
                  <span className="truncate">{i.title}</span>
                  {i.amount && <span className="shrink-0 font-semibold tabular-nums">{i.amount}</span>}
                </p>
                <p className="truncate text-xs text-muted">
                  {i.requester}
                  {i.note && <> · {i.note}</>}
                </p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => decide(i.id, "declined")}
                  aria-label={`Decline ${i.title}`}
                  className="inline-flex items-center gap-1 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-danger/40 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <X className="size-3" aria-hidden />
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => decide(i.id, "approved")}
                  aria-label={`Approve ${i.title}`}
                  className="inline-flex items-center gap-1 rounded-pill bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <Check className="size-3" aria-hidden />
                  Approve
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
