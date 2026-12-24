"use client";
/**
 * InvoiceTable: accounts receivable at a glance. Three summary tiles (outstanding, overdue, paid), status filter
 * pills, and a table of invoices with client, dates, amount, a status chip and a per-row action
 * (Send reminder for overdue, Mark paid for open).
 *
 * Use when: a service business or agency tracks the invoices it has sent to clients and who still owes what.
 *
 * Usage:
 * ```tsx
 * <InvoiceTable
 *   currency="USD"
 *   invoices={[
 *     { id: "1", number: "INV-1042", client: "Harbor Dental", issued: "1 Dec", due: "15 Dec", amount: 4200, status: "open" },
 *   ]}
 *   onAction={(inv, action) => run(inv.id, action)}
 * />
 * ```
 */
import * as React from "react";
import { Bell, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type InvoiceStatus = "draft" | "open" | "overdue" | "paid";
export type InvoiceAction = "remind" | "mark-paid";

export type Invoice = {
  id: string;
  number: string;
  client: string;
  /** Pre-formatted dates. */
  issued: string;
  due: string;
  amount: number;
  status: InvoiceStatus;
  /** Extra text after an overdue chip, like "12d". */
  late?: string;
};

export type InvoiceTableProps = {
  invoices: Invoice[];
  currency?: string;
  title?: string;
  onAction?: (invoice: Invoice, action: InvoiceAction) => void;
  className?: string;
};

const statusChip: Record<InvoiceStatus, string> = {
  draft: "bg-surface-2 text-muted",
  open: "bg-accent/10 text-accent",
  overdue: "bg-danger/10 text-danger",
  paid: "bg-success/12 text-success",
};

const statusLabel: Record<InvoiceStatus, string> = { draft: "Draft", open: "Open", overdue: "Overdue", paid: "Paid" };

type Filter = "all" | InvoiceStatus;
const filters: Filter[] = ["all", "open", "overdue", "paid", "draft"];

export function InvoiceTable({ invoices, currency = "USD", title = "Invoices", onAction, className }: InvoiceTableProps) {
  const [filter, setFilter] = React.useState<Filter>("all");
  const [status, setStatus] = React.useState<Record<string, InvoiceStatus>>(() => Object.fromEntries(invoices.map((i) => [i.id, i.status])));
  const [reminded, setReminded] = React.useState<Record<string, boolean>>({});
  const money = React.useMemo(() => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }), [currency]);

  const rows = invoices.map((i) => ({ ...i, status: status[i.id] ?? i.status }));
  const sum = (s: InvoiceStatus[]) => rows.filter((r) => s.includes(r.status)).reduce((n, r) => n + r.amount, 0);
  const count = (s: InvoiceStatus[]) => rows.filter((r) => s.includes(r.status)).length;
  const plural = (n: number) => `${n} invoice${n === 1 ? "" : "s"}`;
  const tiles = [
    { label: "Outstanding", value: sum(["open", "overdue"]), note: plural(count(["open", "overdue"])), tone: "" },
    { label: "Overdue", value: sum(["overdue"]), note: `${count(["overdue"])} past due`, tone: "text-danger" },
    { label: "Paid", value: sum(["paid"]), note: plural(count(["paid"])), tone: "text-success" },
  ];
  const visible = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  function act(inv: Invoice, a: InvoiceAction) {
    if (a === "mark-paid") setStatus((s) => ({ ...s, [inv.id]: "paid" }));
    else setReminded((r) => ({ ...r, [inv.id]: true }));
    onAction?.(inv, a);
  }

  return (
    <section className={cn("@container w-full max-w-4xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)} aria-label={title}>
      <div className="grid grid-cols-1 gap-1.5 @sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-ui border border-border bg-surface px-3.5 py-3 shadow-ui">
            <p className="text-xs text-muted">{t.label}</p>
            <p className={cn("mt-1 text-[clamp(1.125rem,4.4cqi,1.5rem)] font-semibold tracking-tight tabular-nums", t.tone)}>{money.format(t.value)}</p>
            <p className="mt-0.5 text-[11px] text-muted">{t.note}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 pt-3 pb-2">
        <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-pill px-3 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                filter === f ? "bg-surface text-foreground shadow-ui ring-1 ring-border" : "text-muted hover:text-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="relative overflow-x-auto rounded-ui border border-border bg-surface shadow-ui">
        <table className="w-full min-w-[560px] text-left text-[13px]">
          <thead className="border-b border-border text-xs text-muted">
            <tr>
              <th scope="col" className="px-2.5 py-2 @md:px-3.5 font-medium">Invoice</th>
              <th scope="col" className="px-2.5 py-2 @md:px-3.5 font-medium">Client</th>
              <th scope="col" className="px-2.5 py-2 @md:px-3.5 font-medium">Due</th>
              <th scope="col" className="px-3.5 py-2 text-right font-medium">Amount</th>
              <th scope="col" className="px-2.5 py-2 @md:px-3.5 font-medium">Status</th>
              <th scope="col" className="px-2.5 py-2 @md:px-3.5"><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3.5 py-8 text-center text-muted">No {filter} invoices.</td>
              </tr>
            )}
            {visible.map((inv) => (
              <tr key={inv.id} className="hover:bg-surface-2/50">
                <td className="px-2.5 py-2.5 @md:px-3.5 whitespace-nowrap">
                  <p className="font-medium tabular-nums">{inv.number}</p>
                  <p className="text-[11px] text-muted">Issued {inv.issued}</p>
                </td>
                <td className="px-2.5 py-2.5 @md:px-3.5">{inv.client}</td>
                <td className="px-2.5 py-2.5 @md:px-3.5 whitespace-nowrap text-muted tabular-nums">{inv.due}</td>
                <td className="px-2.5 py-2.5 @md:px-3.5 text-right font-medium tabular-nums">{money.format(inv.amount)}</td>
                <td className="px-2.5 py-2.5 @md:px-3.5">
                  <span className={cn("rounded-pill px-2 py-0.5 text-[11px] font-medium whitespace-nowrap", statusChip[inv.status])}>
                    {statusLabel[inv.status]}
                    {inv.status === "overdue" && inv.late && ` · ${inv.late}`}
                  </span>
                </td>
                <td className="px-2.5 py-2.5 @md:px-3.5 text-right">
                  {inv.status === "overdue" &&
                    (reminded[inv.id] ? (
                      <span className="text-xs text-muted">Reminder sent</span>
                    ) : (
                      <button type="button" onClick={() => act(inv, "remind")} className="inline-flex items-center gap-1 rounded-pill border border-border px-2.5 py-1 text-xs font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-accent">
                        <Bell className="size-3" aria-hidden />
                        Remind
                      </button>
                    ))}
                  {inv.status === "open" && (
                    <button type="button" onClick={() => act(inv, "mark-paid")} className="inline-flex items-center gap-1 rounded-pill border border-border px-2.5 py-1 text-xs font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-accent">
                      <Check className="size-3" aria-hidden />
                      Mark paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
