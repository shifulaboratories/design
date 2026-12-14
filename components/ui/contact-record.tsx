"use client";
/**
 * ContactRecord: a CRM contact page in one card. Header with avatar, role and quick actions,
 * a properties list, tags and linked deals on the left; an Activity / Notes timeline with a
 * note composer on the right. Has loading, empty and error states.
 *
 * Use when: you need the detail view for one person or account in a CRM, client portal or
 * back-office tool, with their key fields and everything that has happened with them.
 *
 * Usage:
 * ```tsx
 * <ContactRecord
 *   contact={{ name: "Maya Chen", title: "Head of Ops", company: "Northwind", email: "maya@northwind.co", lifecycle: "Customer" }}
 *   fields={[{ label: "Owner", value: "Ana Ruiz" }, { label: "Source", value: "Referral" }]}
 *   deals={[{ name: "Annual renewal", stage: "Proposal", amount: "$24,000" }]}
 *   activity={[{ id: "1", kind: "email", title: "Sent proposal", time: "2h ago" }]}
 *   onAddNote={(text) => save(text)}
 * />
 * ```
 */
import * as React from "react";
import {
  AlertTriangle,
  CalendarDays,
  Mail,
  MessageSquare,
  Phone,
  RotateCw,
  StickyNote,
  Workflow,
  CircleDollarSign,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ContactRecordState = "ready" | "loading" | "empty" | "error";
export type ContactActivityKind = "email" | "call" | "meeting" | "note" | "deal" | "automation";

export type ContactRecordContact = {
  name: string;
  title?: string;
  company?: string;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  /** Lifecycle stage, like "Lead", "Customer" or "Churned". */
  lifecycle?: string;
  /** 0 to 100 lead or health score; shown as a small meter. */
  score?: number;
  tags?: string[];
};

export type ContactRecordField = { label: string; value: React.ReactNode };

export type ContactRecordDeal = {
  name: string;
  stage: string;
  amount: string;
  tone?: "default" | "success" | "danger";
  href?: string;
};

export type ContactActivity = {
  id: string;
  kind: ContactActivityKind;
  title: string;
  detail?: string;
  /** Pre-formatted, like "2h ago" or "Mar 4". */
  time: string;
  by?: string;
};

export type ContactRecordProps = {
  contact?: ContactRecordContact;
  fields?: ContactRecordField[];
  deals?: ContactRecordDeal[];
  activity?: ContactActivity[];
  state?: ContactRecordState;
  /** Shown in the error state. */
  error?: string;
  onRetry?: () => void;
  onEmail?: () => void;
  onCall?: () => void;
  /** Called with the note text. The note is also added to the timeline locally. */
  onAddNote?: (text: string) => void;
  className?: string;
};

const kindIcon: Record<ContactActivityKind, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  email: Mail,
  call: Phone,
  meeting: CalendarDays,
  note: StickyNote,
  deal: CircleDollarSign,
  automation: Workflow,
};

const kindTint: Record<ContactActivityKind, string> = {
  email: "bg-accent/12 text-accent",
  call: "bg-success/12 text-success",
  meeting: "bg-warning/12 text-warning",
  note: "bg-foreground/8 text-foreground",
  deal: "bg-success/12 text-success",
  automation: "bg-accent/12 text-accent",
};

const dealTone = { default: "text-foreground", success: "text-success", danger: "text-danger line-through" };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-md bg-surface-2 motion-reduce:animate-none", className)} />;
}

function Shell({ children, className, busy }: { children: React.ReactNode; className?: string; busy?: boolean }) {
  return (
    <div className={cn("w-full rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className)} aria-busy={busy || undefined}>
      <div className="overflow-hidden rounded-ui border border-border bg-surface shadow-ui">{children}</div>
    </div>
  );
}

function QuickAction({ icon: Icon, label, onClick, href }: { icon: typeof Mail; label: string; onClick?: () => void; href?: string }) {
  const cls = cn(
    "flex flex-1 flex-col items-center gap-1 rounded-[calc(var(--radius)*0.7)] border border-border bg-surface px-2 py-2 text-[11px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground",
    focus,
  );
  const body = (
    <>
      <Icon className="size-4" strokeWidth={2} />
      {label}
    </>
  );
  return href && !onClick ? (
    <a href={href} className={cls}>
      {body}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

export function ContactRecord({
  contact,
  fields = [],
  deals = [],
  activity = [],
  state = "ready",
  error = "We couldn't load this contact.",
  onRetry,
  onEmail,
  onCall,
  onAddNote,
  className,
}: ContactRecordProps) {
  const [tab, setTab] = React.useState<"activity" | "notes">("activity");
  const [added, setAdded] = React.useState<ContactActivity[]>([]);
  const [draft, setDraft] = React.useState("");
  const noteRef = React.useRef<HTMLTextAreaElement>(null);
  const tabsId = React.useId();

  if (state === "loading") {
    return (
      <Shell className={className} busy>
        <span className="sr-only">Loading contact</span>
        <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4 border-b border-border p-5 md:border-r md:border-b-0">
            <div className="flex items-center gap-3">
              <Bone className="size-12 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Bone className="h-4 w-32" />
                <Bone className="h-3 w-24" />
              </div>
            </div>
            <Bone className="h-12 w-full" />
            {Array.from({ length: 5 }).map((_, i) => (
              <Bone key={i} className="h-3.5 w-full" />
            ))}
          </div>
          <div className="flex flex-col gap-4 p-5">
            <Bone className="h-8 w-40" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Bone className="size-8 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Bone className="h-3.5 w-2/3" />
                  <Bone className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Shell>
    );
  }

  if (state === "error" || state === "empty" || !contact) {
    const isError = state === "error";
    return (
      <Shell className={className}>
        <div role={isError ? "alert" : undefined} className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span
            className={cn(
              "flex size-11 items-center justify-center rounded-full",
              isError ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted",
            )}
          >
            {isError ? <AlertTriangle className="size-5" /> : <UserRound className="size-5" />}
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">{isError ? "Contact didn't load" : "No contact selected"}</p>
            <p className="mt-1 max-w-xs text-[13px] text-muted">
              {isError ? error : "Pick someone from the list, or create a contact to start their record."}
            </p>
          </div>
          {isError && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2",
                focus,
              )}
            >
              <RotateCw className="size-3.5" /> Try again
            </button>
          )}
        </div>
      </Shell>
    );
  }

  const timeline = [...added, ...activity];
  const notes = timeline.filter((a) => a.kind === "note");
  const shown = tab === "notes" ? notes : timeline;

  function addNote(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setAdded((a) => [{ id: `note-${Date.now()}`, kind: "note", title: text, time: "Just now", by: "You" }, ...a]);
    setDraft("");
    onAddNote?.(text);
  }

  return (
    <Shell className={className}>
      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        {/* Left: identity, actions, properties */}
        <aside className="flex flex-col gap-5 border-b border-border p-5 md:border-r md:border-b-0">
          <div className="flex items-center gap-3">
            {contact.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={contact.avatarUrl} alt="" className="size-12 rounded-full object-cover" />
            ) : (
              <span aria-hidden className="flex size-12 items-center justify-center rounded-full bg-accent/12 text-sm font-semibold text-accent">
                {initials(contact.name)}
              </span>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold leading-tight text-foreground">{contact.name}</h3>
              {(contact.title || contact.company) && (
                <p className="truncate text-[13px] text-muted">
                  {[contact.title, contact.company].filter(Boolean).join(" · ")}
                </p>
              )}
              {contact.lifecycle && (
                <span className="mt-1 inline-flex rounded-pill bg-success/12 px-2 py-0.5 text-[11px] font-medium text-success">
                  {contact.lifecycle}
                </span>
              )}
            </div>
          </div>

          <div className="flex gap-1.5">
            <QuickAction icon={Mail} label="Email" onClick={onEmail} href={contact.email ? `mailto:${contact.email}` : undefined} />
            <QuickAction icon={Phone} label="Call" onClick={onCall} href={contact.phone ? `tel:${contact.phone}` : undefined} />
            <QuickAction
              icon={StickyNote}
              label="Note"
              onClick={() => {
                setTab("activity");
                requestAnimationFrame(() => noteRef.current?.focus());
              }}
            />
          </div>

          <dl className="flex flex-col gap-2.5 text-[13px]">
            {contact.email && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Email</dt>
                <dd className="truncate text-foreground">{contact.email}</dd>
              </div>
            )}
            {contact.phone && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Phone</dt>
                <dd className="truncate tabular-nums text-foreground">{contact.phone}</dd>
              </div>
            )}
            {fields.map((f) => (
              <div key={f.label} className="flex justify-between gap-3">
                <dt className="shrink-0 text-muted">{f.label}</dt>
                <dd className="min-w-0 truncate text-right text-foreground">{f.value}</dd>
              </div>
            ))}
            {contact.score !== undefined && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Score</dt>
                <dd className="flex items-center gap-2">
                  <span className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-2">
                    <span
                      className={cn("block h-full rounded-full", contact.score >= 70 ? "bg-success" : contact.score >= 40 ? "bg-warning" : "bg-danger")}
                      style={{ width: `${Math.max(0, Math.min(100, contact.score))}%` }}
                    />
                  </span>
                  <span className="tabular-nums text-foreground">{contact.score}</span>
                </dd>
              </div>
            )}
          </dl>

          {contact.tags && contact.tags.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
              {contact.tags.map((t) => (
                <li key={t} className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted">
                  {t}
                </li>
              ))}
            </ul>
          )}

          <section aria-label="Deals" className="flex flex-col gap-1.5">
            <h4 className="text-xs font-medium text-muted">Deals · {deals.length}</h4>
            {deals.length === 0 ? (
              <p className="rounded-[calc(var(--radius)*0.7)] border border-dashed border-border px-3 py-2.5 text-xs text-muted">No open deals.</p>
            ) : (
              deals.map((d) => {
                const body = (
                  <>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-foreground">{d.name}</span>
                      <span className="block text-[11px] text-muted">{d.stage}</span>
                    </span>
                    <span className={cn("shrink-0 text-[13px] font-semibold tabular-nums", dealTone[d.tone ?? "default"])}>{d.amount}</span>
                  </>
                );
                const cls = "flex items-center justify-between gap-3 rounded-[calc(var(--radius)*0.7)] border border-border px-3 py-2";
                return d.href ? (
                  <a key={d.name} href={d.href} className={cn(cls, "transition-colors hover:bg-surface-2", focus)}>
                    {body}
                  </a>
                ) : (
                  <div key={d.name} className={cls}>
                    {body}
                  </div>
                );
              })
            )}
          </section>
        </aside>

        {/* Right: timeline */}
        <div className="flex min-w-0 flex-col">
          <div role="tablist" aria-label="Record views" className="flex gap-1 border-b border-border px-4 pt-3">
            {(["activity", "notes"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                id={`${tabsId}-${t}`}
                aria-selected={tab === t}
                aria-controls={`${tabsId}-panel`}
                onClick={() => setTab(t)}
                className={cn(
                  "-mb-px border-b-2 px-2.5 pb-2.5 text-[13px] font-medium capitalize transition-colors",
                  tab === t ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground",
                  focus,
                )}
              >
                {t}
                <span className="ml-1.5 text-xs tabular-nums text-muted">{t === "notes" ? notes.length : timeline.length}</span>
              </button>
            ))}
          </div>

          <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${tab}`} className="flex flex-col gap-4 p-4 sm:p-5">
            <form onSubmit={addNote} className="rounded-[calc(var(--radius)*0.7)] border border-border bg-surface focus-within:border-accent/60">
              <label htmlFor={`${tabsId}-note`} className="sr-only">
                Add a note
              </label>
              <textarea
                id={`${tabsId}-note`}
                ref={noteRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) addNote(e);
                }}
                rows={2}
                placeholder="Add a note…"
                className="block w-full resize-none bg-transparent px-3 pt-2.5 text-[13px] text-foreground placeholder:text-muted focus:outline-none"
              />
              <div className="flex items-center justify-between px-2 pb-2">
                <span className="px-1 text-[11px] text-muted">⌘ Enter to save</span>
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className={cn(
                    "rounded-pill bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40",
                    focus,
                  )}
                >
                  Save note
                </button>
              </div>
            </form>

            {shown.length === 0 ? (
              <p className="flex items-center gap-2 py-6 text-[13px] text-muted">
                <MessageSquare className="size-4" /> {tab === "notes" ? "No notes yet. Add the first one above." : "Nothing has happened with this contact yet."}
              </p>
            ) : (
              <ol className="relative flex flex-col gap-4 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-border">
                {shown.map((a) => {
                  const Icon = kindIcon[a.kind];
                  return (
                    <li key={a.id} className="relative flex gap-3">
                      <span className={cn("relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-surface", kindTint[a.kind])}>
                        <Icon className="size-3.5" strokeWidth={2.25} />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-[13px] font-medium text-foreground">{a.title}</p>
                          <time className="shrink-0 text-[11px] tabular-nums text-muted">{a.time}</time>
                        </div>
                        {(a.detail || a.by) && (
                          <p className="mt-0.5 text-xs text-muted">{[a.detail, a.by && `by ${a.by}`].filter(Boolean).join(" · ")}</p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
