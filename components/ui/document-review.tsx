"use client";
/**
 * DocumentReview: a card for checking what an AI pulled out of a document. It lists extracted fields
 * with page refs and confidence, flags issues by severity, and asks a person to confirm the shaky
 * fields before Approve unlocks.
 *
 * Use when: an AI reads invoices, contracts, intake forms or applications and a person signs off before data moves on.
 *
 * Usage:
 *   <DocumentReview
 *     document={{ name: "Invoice 2291.pdf", kind: "Invoice", pages: 2 }}
 *     fields={[{ label: "Total", value: "$4,180.00", page: 2, confidence: 0.98 }, { label: "Due", value: "Jan 30", page: 1, confidence: 0.62 }]}
 *     issues={[{ severity: "medium", title: "PO number missing", page: 1 }]}
 *     onApprove={() => post()}
 *   />
 */
import * as React from "react";
import { AlertCircle, AlertTriangle, Check, FileText, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type ReviewField = {
  label: string;
  value: string;
  page?: number;
  /** 0–1. Fields under the threshold must be confirmed by a person. */
  confidence: number;
};

export type ReviewIssue = {
  severity: "high" | "medium" | "low";
  title: string;
  detail?: string;
  page?: number;
};

export type DocumentReviewProps = {
  document: { name: string; kind?: string; pages?: number; /** Like "Uploaded by Dana · 2m ago". */ meta?: string };
  fields: ReviewField[];
  issues?: ReviewIssue[];
  /** Fields below this confidence need a tick. Default 0.8. */
  threshold?: number;
  approveLabel?: string;
  rejectLabel?: string;
  onApprove?: () => void;
  onReject?: () => void;
  className?: string;
};

const sev = {
  high: { icon: AlertCircle, tone: "text-danger", bg: "bg-danger/10", label: "High" },
  medium: { icon: AlertTriangle, tone: "text-warning", bg: "bg-warning/12", label: "Medium" },
  low: { icon: Info, tone: "text-muted", bg: "bg-surface-2", label: "Low" },
} as const;

export function DocumentReview({
  document: doc,
  fields,
  issues = [],
  threshold = 0.8,
  approveLabel = "Approve",
  rejectLabel = "Send back",
  onApprove,
  onReject,
  className,
}: DocumentReviewProps) {
  const shaky = fields.map((f, i) => (f.confidence < threshold ? i : -1)).filter((i) => i >= 0);
  const [checked, setChecked] = React.useState<Set<number>>(() => new Set());
  const [decision, setDecision] = React.useState<"approved" | "rejected" | null>(null);
  const remaining = shaky.filter((i) => !checked.has(i)).length;

  const toggle = (i: number) =>
    setChecked((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  return (
    <div className={cn("flex w-full max-w-lg flex-col rounded-ui bg-surface text-[13px] shadow-ui", className)}>
      <div className="flex items-center gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-accent/10 text-accent">
          <FileText className="size-5" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-semibold">{doc.name}</span>
          <span className="truncate text-xs text-muted">
            {[doc.kind, doc.pages && `${doc.pages} ${doc.pages === 1 ? "page" : "pages"}`, doc.meta].filter(Boolean).join(" · ")}
          </span>
        </div>
        <span
          className={cn(
            "ml-auto shrink-0 rounded-pill px-2 py-0.5 text-[11px] font-medium",
            decision === "approved" ? "bg-success/12 text-success" : decision === "rejected" ? "bg-danger/10 text-danger" : "bg-warning/12 text-warning",
          )}
        >
          {decision === "approved" ? "Approved" : decision === "rejected" ? "Sent back" : "In review"}
        </span>
      </div>

      <div className="mx-4 flex flex-col border-t border-border pt-3">
        <p className="mb-2 flex justify-between text-xs text-muted">
          <span>Extracted fields</span>
          {shaky.length > 0 && <span>{remaining === 0 ? "All checked" : `${remaining} to check`}</span>}
        </p>
        <ul className="flex flex-col">
          {fields.map((f, i) => {
            const low = f.confidence < threshold;
            const ok = checked.has(i);
            return (
              <li key={f.label} className={cn("-mx-2 grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-[calc(var(--radius)*0.7)] px-2 py-1.5", low && !ok && "bg-warning/8")}>
                <span className="flex min-w-0 flex-col">
                  <span className={cn("text-xs", low && !ok ? "text-foreground/80" : "text-muted")}>{f.label}</span>
                  <span className="truncate font-medium tabular-nums">{f.value}</span>
                </span>
                <span className={cn("flex items-center gap-2 text-[11px] tabular-nums", low && !ok ? "text-foreground/80" : "text-muted")}>
                  {f.page !== undefined && <span>p. {f.page}</span>}
                  <span className={cn("rounded-pill px-1.5 py-px", low ? "bg-warning/10 text-warning" : "bg-surface-2")}>
                    {Math.round(f.confidence * 100)}%
                  </span>
                </span>
                {low ? (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={ok}
                    aria-label={`Confirm ${f.label}`}
                    disabled={decision !== null}
                    onClick={() => toggle(i)}
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      ok ? "border-success bg-success text-white" : "border-warning/60 hover:border-warning",
                    )}
                  >
                    {ok && <Check className="size-3" strokeWidth={3} />}
                  </button>
                ) : (
                  <Check className="mx-0.5 size-4 text-success" aria-label="High confidence" />
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {issues.length > 0 && (
        <div className="mx-4 mt-3 flex flex-col gap-1.5 border-t border-border pt-3">
          <p className="mb-0.5 text-xs text-muted">Flags</p>
          {issues.map((it) => {
            const s = sev[it.severity];
            const Icon = s.icon;
            return (
              <div key={it.title} className={cn("flex gap-2.5 rounded-[calc(var(--radius)*0.7)] px-3 py-2", s.bg)}>
                <Icon className={cn("mt-0.5 size-3.5 shrink-0", s.tone)} aria-label={`${s.label} severity`} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{it.title}</span>
                  {it.detail && <span className="text-xs text-foreground/80">{it.detail}</span>}
                </div>
                {it.page !== undefined && <span className="text-[11px] text-foreground/80 tabular-nums">p. {it.page}</span>}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 rounded-b-ui bg-surface-2/60 px-4 py-3">
        <span className="text-xs text-muted">
          {decision ? "Decision saved" : remaining > 0 ? "Check the highlighted fields to approve" : "Ready to approve"}
        </span>
        <button
          type="button"
          disabled={decision !== null}
          onClick={() => {
            setDecision("rejected");
            onReject?.();
          }}
          className="ml-auto h-8 rounded-control px-3 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-40"
        >
          {rejectLabel}
        </button>
        <button
          type="button"
          disabled={remaining > 0 || decision !== null}
          onClick={() => {
            setDecision("approved");
            onApprove?.();
          }}
          className="h-8 rounded-control bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
        >
          {approveLabel}
        </button>
      </div>
    </div>
  );
}
