"use client";
/**
 * NotificationList: an inbox card with a title, unread count, "Mark all read" and All / Unread / Mentions tabs,
 * and rows grouped by Today / Earlier. Each row has an avatar or icon tile, a rich one-line sentence (actor and
 * target in bold), a time, an unread dot and optional inline actions. Clicking a row marks it read.
 *
 * Use when: a dashboard needs a notifications popover, inbox page or activity-for-you panel.
 *
 * Usage:
 * ```tsx
 * <NotificationList
 *   items={[{ id: "1", actor: "Mei Lin", action: "commented on", target: "Q3 roadmap", time: "4m", group: "today", unread: true }]}
 * />
 * ```
 */
import * as React from "react";
import { Check, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type NotificationTab = "all" | "unread" | "mentions";
export type NotificationTint = "blue" | "green" | "violet" | "orange" | "teal" | "rose";

export type NotificationAction = {
  label: string;
  /** "primary" is a small cobalt button; "secondary" is outlined. */
  variant?: "primary" | "secondary";
  onClick?: (id: string) => void;
};

export type NotificationItem = {
  id: string;
  /** Who did it; shown bold and as initials when no icon is given. */
  actor: string;
  /** Plain verb phrase, like "approved" or "mentioned you in". */
  action: string;
  /** What it happened to; shown bold. */
  target?: string;
  /** Short trailing text after the target, like "for $4,200". */
  detail?: string;
  /** Short time label, like "4m" or "Tue". */
  time: string;
  /** Group heading key: "today" or "earlier" (or any custom label). */
  group?: string;
  unread?: boolean;
  mention?: boolean;
  /** Replaces the initials avatar with a tinted icon tile (for system events). */
  icon?: React.ReactNode;
  tint?: NotificationTint;
  actions?: NotificationAction[];
  href?: string;
};

export type NotificationListProps = {
  items: NotificationItem[];
  title?: string;
  defaultTab?: NotificationTab;
  /** Labels for group keys; unknown keys are shown as-is. */
  groupLabels?: Record<string, string>;
  onMarkRead?: (ids: string[]) => void;
  emptyText?: string;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const tintClass: Record<NotificationTint, string> = {
  blue: "bg-[#dde8fd] text-[#1d4ed8]",
  green: "bg-[#dcf3e4] text-[#166534]",
  violet: "bg-[#ede4fd] text-[#6d28d9]",
  orange: "bg-[#fdebd8] text-[#9a3412]",
  teal: "bg-[#d8f1f4] text-[#0e7490]",
  rose: "bg-[#fde4e4] text-[#b42318]",
};
const tintKeys = Object.keys(tintClass) as NotificationTint[];

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h + c.charCodeAt(0)) % tintKeys.length;
  return tintKeys[h];
}

const tabs: { value: NotificationTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "mentions", label: "Mentions" },
];

export function NotificationList({
  items,
  title = "Notifications",
  defaultTab = "all",
  groupLabels = { today: "Today", earlier: "Earlier" },
  onMarkRead,
  emptyText,
  className,
}: NotificationListProps) {
  const [tab, setTab] = React.useState<NotificationTab>(defaultTab);
  const [read, setRead] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(items.map((n) => [n.id, !n.unread])),
  );

  const isUnread = (n: NotificationItem) => !read[n.id];
  const unreadCount = items.filter(isUnread).length;
  const counts: Record<NotificationTab, number> = {
    all: items.length,
    unread: unreadCount,
    mentions: items.filter((n) => n.mention).length,
  };

  const visible = items.filter((n) => (tab === "unread" ? isUnread(n) : tab === "mentions" ? n.mention : true));
  const groups: { key: string; items: NotificationItem[] }[] = [];
  for (const n of visible) {
    const key = n.group ?? "earlier";
    const g = groups.find((x) => x.key === key);
    if (g) g.items.push(n);
    else groups.push({ key, items: [n] });
  }

  function markRead(ids: string[]) {
    const fresh = ids.filter((id) => !read[id]);
    if (fresh.length === 0) return;
    setRead((r) => ({ ...r, ...Object.fromEntries(fresh.map((id) => [id, true])) }));
    onMarkRead?.(fresh);
  }

  return (
    <section aria-label={title} className={cn("w-full max-w-xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}>
      <header className="flex flex-col gap-2.5 px-2.5 pt-1.5 pb-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
            {unreadCount > 0 && (
              <span className="rounded-pill bg-accent px-1.5 py-px text-[11px] font-semibold text-accent-foreground tabular-nums">
                {unreadCount}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => markRead(items.map((n) => n.id))}
            disabled={unreadCount === 0}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-control px-2 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
              focus,
            )}
          >
            <CheckCheck aria-hidden className="size-3.5" />
            Mark all read
          </button>
        </div>
        <div className="flex w-fit items-center gap-0.5 rounded-pill bg-background/60 p-0.5 ring-1 ring-border" role="tablist" aria-label="Filter notifications">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => setTab(t.value)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-medium transition-colors",
                tab === t.value ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
                focus,
              )}
            >
              {t.label}
              <span className={cn("tabular-nums", tab === t.value ? "text-muted" : "text-muted/80")}>{counts[t.value]}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="overflow-hidden rounded-ui border border-border bg-surface shadow-ui" role="tabpanel">
        {visible.length === 0 && (
          <p className="px-4 py-10 text-center text-[13px] text-muted">
            {emptyText ?? (tab === "unread" ? "You're all caught up." : "Nothing here yet.")}
          </p>
        )}
        {groups.map((g) => (
          <div key={g.key}>
            <p className="border-b border-border bg-surface-2/50 px-3.5 py-1.5 text-xs font-medium text-muted">{groupLabels[g.key] ?? g.key}</p>
            <ul className="divide-y divide-border">
              {g.items.map((n) => {
                const unread = isUnread(n);
                const tint = n.tint ?? tintFor(n.actor);
                const sentence = (
                  <>
                    <span className="font-semibold text-foreground">{n.actor}</span> <span className="text-muted">{n.action}</span>
                    {n.target && (
                      <>
                        {" "}
                        <span className="font-semibold text-foreground">{n.target}</span>
                      </>
                    )}
                    {n.detail && <span className="text-muted"> {n.detail}</span>}
                  </>
                );
                return (
                  <li key={n.id} className={cn("relative flex items-start gap-3 px-3.5 py-3 transition-colors", unread && "bg-accent/[0.035]")}>
                    {n.icon ? (
                      <span aria-hidden className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg [&>svg]:size-3.5", tintClass[tint])}>
                        {n.icon}
                      </span>
                    ) : (
                      <span aria-hidden className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold", tintClass[tint])}>
                        {initials(n.actor)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2">
                        {n.href ? (
                          <a
                            href={n.href}
                            onClick={() => markRead([n.id])}
                            className={cn("min-w-0 flex-1 truncate rounded-sm text-[13px] leading-6 before:absolute before:inset-0", focus)}
                          >
                            {sentence}
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => markRead([n.id])}
                            className={cn("min-w-0 flex-1 truncate rounded-sm text-left text-[13px] leading-6 before:absolute before:inset-0", focus)}
                          >
                            {sentence}
                          </button>
                        )}
                        <span className="shrink-0 text-xs leading-6 text-muted tabular-nums">{n.time}</span>
                        <span
                          className={cn("mt-2.5 size-2 shrink-0 rounded-full", unread ? "bg-accent" : "bg-transparent")}
                          role={unread ? "img" : undefined}
                          aria-label={unread ? "Unread" : undefined}
                        />
                      </div>
                      {n.actions && n.actions.length > 0 && (
                        <div className="relative mt-2 flex flex-wrap gap-1.5">
                          {n.actions.map((a) => (
                            <button
                              key={a.label}
                              type="button"
                              onClick={() => {
                                markRead([n.id]);
                                a.onClick?.(n.id);
                              }}
                              className={cn(
                                "inline-flex h-7 items-center gap-1 rounded-[9px] px-2.5 text-xs font-medium transition-[opacity,background-color]",
                                a.variant === "primary"
                                  ? "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] hover:opacity-90"
                                  : "border border-border bg-surface text-foreground shadow-ui hover:bg-surface-2",
                                focus,
                              )}
                            >
                              {a.variant === "primary" && <Check aria-hidden className="size-3.5" strokeWidth={2.5} />}
                              {a.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
