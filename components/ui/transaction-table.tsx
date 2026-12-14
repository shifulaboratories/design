/**
 * TransactionTable: a ledger of transactions with in/out filters, right-aligned tabular amounts, a running balance and a totals row.
 *
 * Use when: a finance, billing or bookkeeping screen lists money movements and people need to reconcile them line by line.
 *
 * Usage:
 * ```tsx
 * <TransactionTable
 *   openingBalance={235_406.32}
 *   rows={[
 *     { id: "t1", date: "Dec 12", description: "Northwind Dental", category: "Invoice 1042", amount: 4_800 },
 *     { id: "t2", date: "Dec 12", description: "Gusto payroll", category: "Payroll", amount: -18_240.55 },
 *     { id: "t3", date: "Dec 11", description: "AWS", category: "Software", amount: -1_204.18, status: "failed" },
 *   ]}
 * />
 * ```
 */
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type Transaction = {
  id: string;
  date: string;
  description: string;
  category?: string;
  account?: string;
  /** Positive is money in, negative is money out. */
  amount: number;
  status?: "posted" | "pending" | "failed";
};

type Filter = "all" | "in" | "out";

export function TransactionTable({
  rows,
  openingBalance,
  currency = "USD",
  locale = "en-US",
  title = "Transactions",
  className,
}: {
  /** Newest first. */
  rows: Transaction[];
  /** Balance before the oldest row. Turns on the running balance column. */
  openingBalance?: number;
  currency?: string;
  locale?: string;
  title?: string;
  className?: string;
}) {
  const [filter, setFilter] = React.useState<Filter>("all");
  const fmt = React.useMemo(
    () => new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2 }),
    [currency, locale],
  );
  const money = (v: number, signed = false) => (signed && v > 0 ? "+" : v < 0 ? "−" : "") + fmt.format(Math.abs(v));

  // Running balance after each row, computed oldest to newest; failed rows don't move it.
  const balances = React.useMemo(() => {
    if (openingBalance === undefined) return null;
    const out = new Map<string, number>();
    let bal = openingBalance;
    for (const r of [...rows].reverse()) {
      if (r.status !== "failed") bal += r.amount;
      out.set(r.id, bal);
    }
    return out;
  }, [rows, openingBalance]);

  const shown = rows.filter((r) => filter === "all" || (filter === "in" ? r.amount > 0 : r.amount < 0));
  const settled = shown.filter((r) => r.status !== "failed");
  const totalIn = settled.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0);
  const totalOut = settled.filter((r) => r.amount < 0).reduce((s, r) => s + r.amount, 0);

  return (
    <div className={cn("overflow-hidden rounded-ui border border-border bg-surface shadow-ui", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <p className="text-sm font-medium">{title}</p>
        <div role="tablist" className="inline-flex rounded-control border border-border p-0.5">
          {(["all", "in", "out"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "label-case h-7 rounded-[calc(var(--control-radius)-2px)] px-3 text-[11px] transition-colors",
                filter === f ? "bg-surface-2 text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {f === "all" ? "All" : f === "in" ? "Money in" : "Money out"}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm tabular-nums">
          <thead>
            <tr className="border-b border-border">
              <th className="label px-4 py-2 text-left font-normal text-muted">Date</th>
              <th className="label px-4 py-2 text-left font-normal text-muted">Description</th>
              <th className="label px-4 py-2 text-right font-normal text-muted">Amount</th>
              {balances && <th className="label px-4 py-2 text-right font-normal text-muted">Balance</th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const failed = r.status === "failed";
              return (
                <tr key={r.id} className="border-b border-border last:border-b-0 hover:bg-surface-2">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted">{r.date}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className={cn("truncate", failed && "text-muted line-through")}>{r.description}</span>
                      {r.status === "pending" && (
                        <span className="rounded-pill border border-border px-1.5 text-[10px] text-muted">Pending</span>
                      )}
                      {failed && <span className="rounded-pill bg-danger/10 px-1.5 text-[10px] font-medium text-danger">Failed</span>}
                    </div>
                    {(r.category || r.account) && (
                      <p className="mt-0.5 text-xs text-muted">{[r.category, r.account].filter(Boolean).join(" · ")}</p>
                    )}
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-4 py-2.5 text-right font-mono",
                      failed ? "text-danger" : r.amount > 0 ? "text-success" : "text-foreground",
                    )}
                  >
                    {money(r.amount, true)}
                  </td>
                  {balances && (
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-muted">{money(balances.get(r.id) ?? 0)}</td>
                  )}
                </tr>
              );
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={balances ? 4 : 3} className="px-4 py-8 text-center text-muted">
                  Nothing here for this filter.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t border-foreground/30 bg-surface-2">
              <td className="label px-4 py-2.5 text-muted" colSpan={2}>
                {settled.length} settled
              </td>
              <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs">
                <span className="text-success">{money(totalIn, true)}</span>
                <span className="px-1.5 text-muted">/</span>
                <span>{money(totalOut, true)}</span>
              </td>
              {balances && (
                <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono font-medium">
                  {money(balances.get(rows[0]?.id) ?? openingBalance ?? 0)}
                </td>
              )}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
