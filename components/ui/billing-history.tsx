/**
 * BillingHistory: an invoices table card with date, mono invoice number, description, tabular amount, status chip and a download button per row, plus a payment method mini-card in the header.
 *
 * Use when: a billing or account page needs past invoices and the card on file in one compact block.
 *
 * Usage:
 * ```tsx
 * <BillingHistory
 *   paymentMethod={{ brand: "Visa", last4: "4242", expires: "08/28" }}
 *   invoices={[{ id: "1", date: "Dec 1, 2026", number: "INV-0142", description: "Growth plan · monthly", amount: "$79.00", status: "paid" }]}
 * />
 * ```
 */
import * as React from "react";
import { Download, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export type InvoiceStatus = "paid" | "due" | "failed" | "refunded";

export type Invoice = {
  id: string;
  /** Pre-formatted date. */
  date: string;
  number: string;
  description?: string;
  /** Pre-formatted amount, e.g. "$79.00". */
  amount: string;
  status: InvoiceStatus;
  /** Link to the PDF. Without it the download button calls onDownload. */
  downloadHref?: string;
};

export type PaymentMethod = {
  /** Card brand, shown in the tile ("Visa", "Mastercard", "Amex"). */
  brand: string;
  last4: string;
  /** Pre-formatted expiry, e.g. "08/28". */
  expires?: string;
};

export type BillingHistoryProps = {
  invoices: Invoice[];
  title?: string;
  subtitle?: string;
  paymentMethod?: PaymentMethod;
  updateHref?: string;
  onUpdatePayment?: () => void;
  onDownload?: (invoice: Invoice) => void;
  emptyText?: string;
  className?: string;
};

const statusChip: Record<InvoiceStatus, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-success/12 text-success" },
  due: { label: "Due", className: "bg-warning/12 text-warning" },
  failed: { label: "Failed", className: "bg-danger/10 text-danger" },
  refunded: { label: "Refunded", className: "bg-foreground/8 text-foreground/75" },
};

const brandTint: Record<string, string> = {
  visa: "bg-accent/12 text-accent",
  mastercard: "bg-warning/12 text-warning",
  amex: "bg-success/12 text-success",
};

const iconBtn =
  "inline-flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent";

export function BillingHistory({
  invoices,
  title = "Billing history",
  subtitle,
  paymentMethod,
  updateHref,
  onUpdatePayment,
  onDownload,
  emptyText = "No invoices yet.",
  className,
}: BillingHistoryProps) {
  const updateCls =
    "rounded-sm text-xs font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  return (
    <section
      aria-label={title}
      className={cn("w-full rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-2.5 pb-2.5 pt-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <FileText className="size-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[14px] font-semibold tracking-tight text-foreground">{title}</h3>
            {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
          </div>
        </div>
        {paymentMethod && (
          <div className="flex items-center gap-2.5 rounded-control border border-border bg-surface py-1.5 pl-1.5 pr-3 shadow-ui">
            <span
              aria-hidden
              className={cn(
                "flex h-6 w-9 items-center justify-center rounded-md text-[9px] font-bold uppercase tracking-wide",
                brandTint[paymentMethod.brand.toLowerCase()] ?? "bg-foreground/8 text-foreground",
              )}
            >
              {paymentMethod.brand.slice(0, 4)}
            </span>
            <span className="text-xs leading-tight">
              <span className="block font-medium text-foreground tabular-nums">
                <span className="sr-only">{paymentMethod.brand} ending in </span>
                <span aria-hidden>•••• </span>
                {paymentMethod.last4}
              </span>
              {paymentMethod.expires && <span className="block text-[11px] text-muted tabular-nums">Expires {paymentMethod.expires}</span>}
            </span>
            {updateHref ? (
              <a href={updateHref} className={updateCls}>
                Update
              </a>
            ) : (
              <button type="button" onClick={onUpdatePayment} className={updateCls}>
                Update
              </button>
            )}
          </div>
        )}
      </header>

      <div className="overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
        {invoices.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-muted">{emptyText}</p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[20rem] text-left text-[13px]">
              <caption className="sr-only">{title}</caption>
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th scope="col" className="py-2.5 pl-4 pr-2 font-medium">Date</th>
                  <th scope="col" className="px-2 py-2.5 font-medium">Invoice</th>
                  <th scope="col" className="hidden px-2 py-2.5 font-medium sm:table-cell">Description</th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">Amount</th>
                  <th scope="col" className="px-2 py-2.5 font-medium">Status</th>
                  <th scope="col" className="py-2.5 pl-1 pr-3">
                    <span className="sr-only">Download</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((inv) => {
                  const s = statusChip[inv.status];
                  const label = `Download invoice ${inv.number}`;
                  return (
                    <tr key={inv.id} className="transition-colors hover:bg-surface-2/60">
                      <td className="whitespace-nowrap py-2.5 pl-4 pr-2 text-foreground tabular-nums">{inv.date}</td>
                      <td className="whitespace-nowrap px-2 py-2.5 font-mono text-xs text-muted">
                        {inv.number}
                        {inv.description && (
                          <span className="block max-w-[9rem] truncate font-sans text-[11px] sm:hidden">{inv.description}</span>
                        )}
                      </td>
                      <td className="hidden max-w-[16rem] truncate px-2 py-2.5 text-muted sm:table-cell">{inv.description}</td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-2 py-2.5 text-right font-medium tabular-nums",
                          inv.status === "refunded" ? "text-muted line-through" : "text-foreground",
                        )}
                      >
                        {inv.amount}
                      </td>
                      <td className="px-2 py-2.5">
                        <span className={cn("whitespace-nowrap rounded-pill px-2 py-0.5 text-[11px] font-medium", s.className)}>{s.label}</span>
                      </td>
                      <td className="py-2 pl-1 pr-3 text-right">
                        {inv.downloadHref ? (
                          <a href={inv.downloadHref} aria-label={label} title={label} className={iconBtn}>
                            <Download className="size-4" />
                          </a>
                        ) : (
                          <button type="button" aria-label={label} title={label} onClick={() => onDownload?.(inv)} className={iconBtn}>
                            <Download className="size-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
