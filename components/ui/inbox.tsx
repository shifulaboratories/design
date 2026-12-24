"use client";
/**
 * Inbox: a shared team inbox. Conversations from email, SMS, chat and web forms in one list with
 * search, Open / Mine / Closed tabs, unread dots and assignees; the open thread shows messages and
 * internal notes, with assign-to-me, close/reopen and a reply box that switches to an internal note.
 * Stacks to list-then-thread on small screens. Has loading, empty and error states.
 *
 * Use when: a CRM, help desk or ops tool needs one place where a team answers customers across
 * channels and can see who owns each conversation.
 *
 * Usage:
 * ```tsx
 * <Inbox
 *   me="Ana Ruiz"
 *   conversations={[
 *     {
 *       id: "c1", contact: "Maya Chen", channel: "email", subject: "Quote for the rebuild", preview: "Can we start in March?",
 *       time: "9:41", unread: true, status: "open",
 *       messages: [{ id: "m1", from: "them", body: "Can we start in March?", time: "9:41" }],
 *     },
 *   ]}
 *   onSend={(id, text, kind) => api.reply(id, text, kind)}
 * />
 * ```
 */
import * as React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Inbox as InboxIcon,
  Mail,
  MessageCircle,
  MessageSquareText,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  StickyNote,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type InboxChannel = "email" | "sms" | "chat" | "form";
export type InboxState = "ready" | "loading" | "empty" | "error";

export type InboxMessage = {
  id: string;
  /** "them" is the customer, "us" a teammate's reply, "note" an internal note. */
  from: "them" | "us" | "note";
  author?: string;
  body: string;
  time: string;
};

export type InboxConversation = {
  id: string;
  contact: string;
  channel: InboxChannel;
  subject?: string;
  preview: string;
  time: string;
  unread?: boolean;
  assignee?: string;
  status: "open" | "closed";
  messages: InboxMessage[];
};

export type InboxProps = {
  conversations?: InboxConversation[];
  /** The current user's name, for "Mine" and assign-to-me. */
  me?: string;
  defaultSelected?: string;
  state?: InboxState;
  error?: string;
  onRetry?: () => void;
  onSend?: (conversationId: string, text: string, kind: "reply" | "note") => void;
  onAssign?: (conversationId: string, assignee: string) => void;
  onStatusChange?: (conversationId: string, status: "open" | "closed") => void;
  className?: string;
};

type Tab = "open" | "mine" | "closed";

const channelMeta: Record<InboxChannel, { label: string; Icon: typeof Mail }> = {
  email: { label: "Email", Icon: Mail },
  sms: { label: "SMS", Icon: MessageSquareText },
  chat: { label: "Chat", Icon: MessageCircle },
  form: { label: "Form", Icon: FileText },
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const NONE: InboxConversation[] = [];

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

export function Inbox({
  conversations = NONE,
  me = "You",
  defaultSelected,
  state = "ready",
  error = "We couldn't load your conversations.",
  onRetry,
  onSend,
  onAssign,
  onStatusChange,
  className,
}: InboxProps) {
  const [items, setItems] = React.useState(conversations);
  const [source, setSource] = React.useState(conversations);
  if (source !== conversations) {
    setSource(conversations);
    setItems(conversations);
  }
  const [tab, setTab] = React.useState<Tab>("open");
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<string | null>(defaultSelected ?? conversations.find((c) => c.status === "open")?.id ?? null);
  const [mobileThread, setMobileThread] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [mode, setMode] = React.useState<"reply" | "note">("reply");
  const threadRef = React.useRef<HTMLDivElement>(null);
  const ids = React.useId();

  const wrap = cn("@container w-full rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className);
  const card = "overflow-hidden rounded-ui border border-border bg-surface shadow-ui";

  const current = items.find((c) => c.id === selected) ?? null;
  const messageCount = current?.messages.length ?? 0;
  React.useEffect(() => {
    // Scroll only the thread pane, never the page.
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [selected, messageCount]);

  if (state === "loading") {
    return (
      <div className={wrap} aria-busy>
        <span className="sr-only">Loading inbox</span>
        <div className={cn(card, "grid h-[30rem] @2xl:grid-cols-[18rem_1fr]")}>
          <div className="flex flex-col gap-3 border-r border-border p-3">
            <Bone className="h-8 w-full rounded-pill" />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-2.5">
                <Bone className="size-8 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Bone className="h-3.5 w-2/3" />
                  <Bone className="h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
          <div className="hidden flex-col gap-4 p-5 @2xl:flex">
            <Bone className="h-5 w-1/3" />
            <Bone className="h-16 w-2/3 rounded-ui" />
            <Bone className="h-12 w-1/2 self-end rounded-ui" />
            <Bone className="h-16 w-3/5 rounded-ui" />
          </div>
        </div>
      </div>
    );
  }

  if (state === "error" || state === "empty") {
    const isError = state === "error";
    return (
      <div className={wrap}>
        <div role={isError ? "alert" : undefined} className={cn(card, "flex flex-col items-center gap-3 px-6 py-16 text-center")}>
          <span className={cn("flex size-11 items-center justify-center rounded-full", isError ? "bg-danger/10 text-danger" : "bg-success/12 text-success")}>
            {isError ? <AlertTriangle className="size-5" /> : <CheckCircle2 className="size-5" />}
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">{isError ? "Inbox didn't load" : "Inbox zero"}</p>
            <p className="mt-1 max-w-xs text-[13px] text-muted">
              {isError ? error : "No conversations waiting. New emails, texts and form fills will land here."}
            </p>
          </div>
          {isError && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={cn("inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-surface-2", focus)}
            >
              <RotateCw className="size-3.5" /> Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const tabFilter = (c: InboxConversation) =>
    tab === "closed" ? c.status === "closed" : c.status === "open" && (tab === "open" || c.assignee === me);
  const list = items.filter(
    (c) => tabFilter(c) && (!q || [c.contact, c.subject, c.preview].some((v) => v?.toLowerCase().includes(q))),
  );
  const counts: Record<Tab, number> = {
    open: items.filter((c) => c.status === "open").length,
    mine: items.filter((c) => c.status === "open" && c.assignee === me).length,
    closed: items.filter((c) => c.status === "closed").length,
  };

  function update(id: string, patch: Partial<InboxConversation>) {
    setItems((all) => all.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function open(id: string) {
    setSelected(id);
    setMobileThread(true);
    update(id, { unread: false });
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!current || !text) return;
    const msg: InboxMessage = { id: `m-${Date.now()}`, from: mode === "note" ? "note" : "us", author: me, body: text, time: "Now" };
    update(current.id, {
      messages: [...current.messages, msg],
      preview: mode === "reply" ? text : current.preview,
      time: mode === "reply" ? "Now" : current.time,
    });
    setDraft("");
    onSend?.(current.id, text, mode);
  }

  return (
    <div className={wrap}>
      <div className={cn(card, "grid h-[34rem] grid-cols-[minmax(0,1fr)] @2xl:grid-cols-[18rem_minmax(0,1fr)]")}>
        {/* Conversation list */}
        <div className={cn("flex min-h-0 flex-col border-border @2xl:border-r", mobileThread && "hidden @2xl:flex")}>
          <div className="flex flex-col gap-2 border-b border-border p-3">
            <label className="relative block">
              <span className="sr-only">Search conversations</span>
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="w-full rounded-pill border border-border bg-surface-2/60 py-1.5 pr-3 pl-8 text-[13px] text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </label>
            <div role="tablist" aria-label="Conversation filters" className="flex gap-1">
              {(["open", "mine", "closed"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  aria-controls={`${ids}-list`}
                  onClick={() => setTab(t)}
                  className={cn(
                    "rounded-pill px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                    tab === t ? "bg-foreground text-background" : "text-muted hover:bg-surface-2 hover:text-foreground",
                    focus,
                  )}
                >
                  {t} <span className="tabular-nums opacity-70">{counts[t]}</span>
                </button>
              ))}
            </div>
          </div>
          <div id={`${ids}-list`} role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
          <ul>
            {list.length === 0 && (
              <li className="flex flex-col items-center gap-2 px-4 py-10 text-center text-[13px] text-muted">
                <InboxIcon className="size-5" />
                {q ? `Nothing matches "${query}".` : tab === "mine" ? "Nothing assigned to you." : "Nothing here."}
              </li>
            )}
            {list.map((c) => {
              const { Icon, label } = channelMeta[c.channel];
              const active = c.id === selected;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => open(c.id)}
                    aria-current={active || undefined}
                    className={cn(
                      "flex w-full gap-2.5 border-b border-border px-3 py-2.5 text-left transition-colors",
                      active ? "bg-surface-2 shadow-[inset_2px_0_0_var(--accent)]" : "hover:bg-surface-2/60",
                      focus,
                      "focus-visible:outline-offset-[-2px]",
                    )}
                  >
                    <span className="relative shrink-0">
                      <span aria-hidden className={cn("flex size-8 items-center justify-center rounded-full text-[11px] font-semibold text-accent", active ? "bg-surface" : "bg-accent/12")}>
                        {initials(c.contact)}
                      </span>
                      <span className="absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full bg-surface text-muted ring-1 ring-border">
                        <Icon className="size-2.5" aria-label={label} />
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-[13px] text-foreground", c.unread ? "font-semibold" : "font-medium")}>{c.contact}</span>
                        <span className="shrink-0 text-[11px] tabular-nums text-muted">{c.time}</span>
                      </span>
                      {c.subject && <span className="block truncate text-xs text-foreground/80">{c.subject}</span>}
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-xs text-muted">{c.preview}</span>
                        {c.unread && <span className="ml-auto size-2 shrink-0 rounded-full bg-accent" aria-label="Unread" role="img" />}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          </div>
        </div>

        {/* Thread */}
        <div className={cn("flex min-h-0 flex-col", !mobileThread && "hidden @2xl:flex")}>
          {!current ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-[13px] text-muted">
              <InboxIcon className="size-5" />
              Pick a conversation to read it.
            </div>
          ) : (
            <>
              <header className="flex items-center gap-2 border-b border-border px-3 py-2.5 @md:px-4">
                <button
                  type="button"
                  aria-label="Back to conversations"
                  onClick={() => setMobileThread(false)}
                  className={cn("rounded-md p-1 text-muted hover:bg-surface-2 @2xl:hidden", focus)}
                >
                  <ArrowLeft className="size-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-foreground">{current.subject ?? current.contact}</h3>
                  <p className="truncate text-xs text-muted">
                    {current.contact} · via {channelMeta[current.channel].label}
                    {current.assignee ? ` · ${current.assignee === me ? "Assigned to you" : current.assignee}` : " · Unassigned"}
                  </p>
                </div>
                {current.assignee !== me && (
                  <button
                    type="button"
                    onClick={() => {
                      update(current.id, { assignee: me });
                      onAssign?.(current.id, me);
                    }}
                    className={cn("inline-flex items-center gap-1.5 rounded-pill border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-surface-2", focus)}
                  >
                    <UserPlus className="size-3.5" /> <span className="hidden @md:inline">Assign to me</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const status = current.status === "open" ? "closed" : "open";
                    update(current.id, { status });
                    onStatusChange?.(current.id, status);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium",
                    current.status === "open" ? "bg-success/12 text-success hover:bg-success/20" : "border border-border text-foreground hover:bg-surface-2",
                    focus,
                  )}
                >
                  {current.status === "open" ? <CheckCircle2 className="size-3.5" /> : <RotateCcw className="size-3.5" />}
                  {current.status === "open" ? "Close" : "Reopen"}
                </button>
              </header>

              <div ref={threadRef} className="min-h-0 flex-1 overflow-y-auto bg-surface-2/30 px-3 py-4 @md:px-4" aria-live="polite">
                <ol className="flex flex-col gap-3">
                  {current.messages.map((m) => (
                    <li key={m.id} className={cn("flex max-w-[85%] flex-col gap-1", m.from === "them" ? "self-start" : "items-end self-end")}>
                      <div
                        className={cn(
                          "max-w-full rounded-ui px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]",
                          m.from === "them" && "border border-border bg-surface text-foreground",
                          m.from === "us" && "bg-primary text-primary-foreground",
                          m.from === "note" && "border border-warning/30 bg-warning/10 text-foreground",
                        )}
                      >
                        {m.from === "note" && (
                          <span className="mb-0.5 flex items-center gap-1 text-[11px] font-medium text-warning">
                            <StickyNote className="size-3" /> Internal note
                          </span>
                        )}
                        {m.body}
                      </div>
                      <span className="px-1 text-[11px] text-muted">
                        {m.from === "them" ? current.contact : (m.author ?? me)} · {m.time}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <form onSubmit={send} className={cn("border-t border-border p-2.5", mode === "note" && "bg-warning/5")}>
                <div className="mb-1.5 flex gap-1" role="group" aria-label="Message type">
                  {(["reply", "note"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={mode === m}
                      onClick={() => setMode(m)}
                      className={cn(
                        "rounded-pill px-2.5 py-0.5 text-xs font-medium transition-colors",
                        mode === m ? (m === "note" ? "bg-warning/15 text-warning" : "bg-surface-2 text-foreground") : "text-muted hover:text-foreground",
                        focus,
                      )}
                    >
                      {m === "reply" ? "Reply" : "Internal note"}
                    </button>
                  ))}
                </div>
                <div className="flex items-end gap-2">
                  <label htmlFor={`${ids}-reply`} className="sr-only">
                    {mode === "reply" ? `Reply to ${current.contact}` : "Internal note"}
                  </label>
                  <textarea
                    id={`${ids}-reply`}
                    rows={2}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e);
                    }}
                    placeholder={mode === "reply" ? `Reply by ${channelMeta[current.channel].label.toLowerCase()}…` : "Only your team sees this…"}
                    className="min-h-10 flex-1 resize-none rounded-[calc(var(--radius)*0.7)] border border-border bg-surface px-3 py-2 text-[13px] text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    aria-label={mode === "reply" ? "Send reply" : "Save note"}
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40",
                      focus,
                    )}
                  >
                    {mode === "reply" ? <Send className="size-4" /> : <StickyNote className="size-4" />}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
