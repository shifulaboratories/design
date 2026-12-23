"use client";
/**
 * ClientPortal: the home screen of a client-facing portal. A greeting with the project's phase tracker,
 * a "Needs you" list of things only the client can do (approve, upload, sign, pay), shared files,
 * the next meeting, an open invoice and the account lead's contact card.
 *
 * Use when: an agency, consultancy, builder or accountant gives clients one place to see progress and
 * act, instead of chasing them over email.
 *
 * Usage:
 * ```tsx
 * <ClientPortal
 *   client="Harbor Dental"
 *   project="Website and booking rebuild"
 *   phases={[{ name: "Discovery", status: "done" }, { name: "Build", status: "current", date: "Due 20 Dec" }, { name: "Launch", status: "upcoming" }]}
 *   actions={[{ id: "1", kind: "approve", label: "Approve homepage design", due: "Fri" }]}
 *   files={[{ name: "Sitemap v2.pdf", meta: "PDF · 2 days ago" }]}
 *   meeting={{ title: "Weekly check-in", when: "Thu 18 Dec, 10:00" }}
 *   invoice={{ number: "INV-1042", amount: "$4,200", due: "Due 15 Dec" }}
 *   lead={{ name: "Dana Cho", role: "Project lead" }}
 * />
 * ```
 */
import * as React from "react";
import { ArrowUpRight, CalendarDays, Check, CreditCard, FileText, MessageSquare, PenLine, ThumbsUp, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

export type PortalPhase = { name: string; status: "done" | "current" | "upcoming"; date?: string };
export type PortalActionKind = "approve" | "upload" | "sign" | "pay" | "review";
export type PortalAction = { id: string; kind: PortalActionKind; label: string; due?: string; done?: boolean };
export type PortalFile = { name: string; meta: string; href?: string };

export type ClientPortalProps = {
  client: string;
  project: string;
  phases: PortalPhase[];
  actions?: PortalAction[];
  files?: PortalFile[];
  meeting?: { title: string; when: string; href?: string };
  invoice?: { number: string; amount: string; due: string; href?: string };
  lead?: { name: string; role: string; href?: string };
  onAction?: (action: PortalAction) => void;
  className?: string;
};

const actionIcon: Record<PortalActionKind, React.ComponentType<{ className?: string }>> = {
  approve: ThumbsUp,
  upload: Upload,
  sign: PenLine,
  pay: CreditCard,
  review: FileText,
};

const actionVerb: Record<PortalActionKind, string> = { approve: "Approve", upload: "Upload", sign: "Sign", pay: "Pay", review: "Review" };

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-ui border border-border bg-surface shadow-ui", className)} aria-label={title}>
      <h4 className="border-b border-border px-4 py-2.5 text-[13px] font-semibold">{title}</h4>
      {children}
    </section>
  );
}

export function ClientPortal({ client, project, phases, actions = [], files = [], meeting, invoice, lead, onAction, className }: ClientPortalProps) {
  const [done, setDone] = React.useState<Record<string, boolean>>(() => Object.fromEntries(actions.map((a) => [a.id, !!a.done])));
  const open = actions.filter((a) => !done[a.id]).length;
  const currentIdx = Math.max(0, phases.findIndex((p) => p.status === "current"));
  const doneCount = phases.filter((p) => p.status === "done").length;

  return (
    <div className={cn("@container w-full max-w-5xl rounded-[calc(var(--radius)+8px)] bg-surface-2 p-2", className)}>
      <div className="rounded-ui border border-border bg-surface p-5 shadow-ui">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted">{client}</p>
            <h3 className="mt-0.5 text-[20px] font-semibold tracking-tight">{project}</h3>
          </div>
          <span className="rounded-pill bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
            Phase {Math.min(currentIdx + 1, phases.length)} of {phases.length}: {phases[currentIdx]?.name}
          </span>
        </div>
        <ol className="mt-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${phases.length}, minmax(0,1fr))` }} aria-label={`${doneCount} of ${phases.length} phases done`}>
          {phases.map((p) => (
            <li key={p.name} className="min-w-0">
              <div
                className={cn(
                  "h-1.5 rounded-pill",
                  p.status === "done" ? "bg-success" : p.status === "current" ? "bg-accent" : "bg-surface-2",
                )}
              />
              <p className={cn("mt-2 truncate text-[12.5px] font-medium", p.status === "upcoming" && "text-muted")}>
                {p.status === "done" && <Check className="mr-1 inline size-3 text-success" strokeWidth={3} aria-hidden />}
                {p.name}
                <span className="sr-only">, {p.status}</span>
              </p>
              {p.date && <p className="truncate text-[11px] text-muted">{p.date}</p>}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2 @2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <Panel title={open ? `Needs you (${open})` : "Needs you"}>
            <ul className="divide-y divide-border">
              {actions.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-muted">Nothing needed from you right now.</li>}
              {actions.map((a) => {
                const Icon = actionIcon[a.kind];
                const isDone = !!done[a.id];
                return (
                  <li key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[9px]", isDone ? "bg-success/12 text-success" : "bg-accent/10 text-accent")} aria-hidden>
                      {isDone ? <Check className="size-4" /> : <Icon className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate text-[13px] font-medium", isDone && "text-muted line-through")}>{a.label}</p>
                      {a.due && !isDone && <p className="text-[11px] text-muted">Due {a.due}</p>}
                    </div>
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => {
                          setDone((d) => ({ ...d, [a.id]: true }));
                          onAction?.(a);
                        }}
                        className="shrink-0 rounded-pill bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        {actionVerb[a.kind]}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
          {files.length > 0 && (
            <Panel title="Shared files">
              <ul className="divide-y divide-border">
                {files.map((f) => (
                  <li key={f.name}>
                    <a href={f.href ?? "#"} className="group flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
                      <FileText className="size-4 shrink-0 text-muted" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{f.name}</span>
                        <span className="block truncate text-[11px] text-muted">{f.meta}</span>
                      </span>
                      <ArrowUpRight className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {meeting && (
            <Panel title="Next meeting">
              <div className="flex items-center gap-3 px-4 py-3">
                <CalendarDays className="size-5 shrink-0 text-accent" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{meeting.title}</p>
                  <p className="text-xs text-muted">{meeting.when}</p>
                </div>
                {meeting.href && (
                  <a href={meeting.href} className="text-xs font-medium text-accent hover:underline">
                    Join
                  </a>
                )}
              </div>
            </Panel>
          )}
          {invoice && (
            <Panel title="Open invoice">
              <div className="px-4 py-3">
                <p className="text-[24px] font-semibold tracking-tight tabular-nums">{invoice.amount}</p>
                <p className="text-xs text-muted">
                  {invoice.number} · {invoice.due}
                </p>
                <a
                  href={invoice.href ?? "#"}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-pill bg-accent px-3.5 py-1.5 text-xs font-medium text-accent-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <CreditCard className="size-3.5" aria-hidden />
                  Pay invoice
                </a>
              </div>
            </Panel>
          )}
          {lead && (
            <Panel title="Your team">
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/12 text-xs font-semibold text-accent" aria-hidden>
                  {initials(lead.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{lead.name}</p>
                  <p className="truncate text-xs text-muted">{lead.role}</p>
                </div>
                <a href={lead.href ?? "#"} aria-label={`Message ${lead.name}`} className="rounded-full border border-border p-2 text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent">
                  <MessageSquare className="size-3.5" aria-hidden />
                </a>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
