"use client";
/**
 * AppSidebar: a dashboard sidebar on a grey tray with a workspace switcher, search hint, grouped nav
 * (icons, count badges, a raised white active item, collapsible groups) and a footer with a usage meter and user row.
 *
 * Use when: you are laying out a SaaS dashboard or admin app and need the left-hand navigation column.
 *
 * Usage:
 * ```tsx
 * <AppSidebar
 *   workspace={{ name: "Northwind", plan: "Pro plan" }}
 *   groups={[{ label: "Main", items: [{ label: "Overview", icon: <Home />, href: "#", active: true }] }]}
 *   user={{ name: "Ana Ruiz", email: "ana@northwind.io" }}
 * />
 * ```
 */
import * as React from "react";
import { ChevronDown, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type AppSidebarItem = {
  label: string;
  href?: string;
  /** A lucide icon element; sized automatically. */
  icon?: React.ReactNode;
  /** Optional count badge, like 12 or "3 new". */
  count?: number | string;
  active?: boolean;
};

export type AppSidebarGroup = {
  /** Small group heading. Omit for an unlabeled group. */
  label?: string;
  items: AppSidebarItem[];
  /** Lets the group fold away under its label. */
  collapsible?: boolean;
  defaultCollapsed?: boolean;
};

export type AppSidebarProps = {
  workspace: { name: string; plan?: string; logo?: React.ReactNode };
  groups: AppSidebarGroup[];
  /** Placeholder for the search hint; set to null to hide it. */
  searchLabel?: string | null;
  /** Keyboard shortcut keys shown in the search hint. */
  searchKeys?: string[];
  onSearch?: () => void;
  onWorkspaceClick?: () => void;
  usage?: { label: string; used: number; total: number; unit?: string };
  user?: { name: string; email?: string };
  className?: string;
};

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

const focus = "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

const tints = [
  "bg-[#dde8fd] text-[#1d4ed8]",
  "bg-[#dcf3e4] text-[#15803d]",
  "bg-[#ede4fd] text-[#6d28d9]",
  "bg-[#fdebd8] text-[#c2410c]",
  "bg-[#d8f1f4] text-[#0e7490]",
  "bg-[#fde4e4] text-[#b42318]",
];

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
  for (const c of name) h = (h + c.charCodeAt(0)) % tints.length;
  return tints[h];
}

function NavItem({ item }: { item: AppSidebarItem }) {
  return (
    <a
      href={item.href ?? "#"}
      aria-current={item.active ? "page" : undefined}
      className={cn(
        "flex h-8 items-center gap-2.5 rounded-[10px] px-2 text-[13px] transition-colors",
        item.active
          ? "border border-border bg-surface font-medium text-foreground shadow-ui"
          : "border border-transparent text-muted hover:bg-foreground/[0.04] hover:text-foreground",
        focus,
      )}
    >
      {item.icon && (
        <span aria-hidden className={cn("flex size-4 shrink-0 items-center justify-center [&>svg]:size-4", item.active && "text-accent")}>
          {item.icon}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.count !== undefined && (
        <span
          className={cn(
            "shrink-0 rounded-md px-1.5 py-px text-[11px] font-medium tabular-nums",
            item.active ? "bg-accent/12 text-accent" : "bg-foreground/[0.06] text-muted",
          )}
        >
          {item.count}
        </span>
      )}
    </a>
  );
}

function NavGroup({ group, index }: { group: AppSidebarGroup; index: number }) {
  const [open, setOpen] = React.useState(!group.defaultCollapsed);
  const id = React.useId();
  const listId = `${id}-g${index}`;
  const list = (
    <ul id={listId} className="flex flex-col gap-0.5" hidden={group.collapsible ? !open : undefined}>
      {group.items.map((item) => (
        <li key={item.label}>
          <NavItem item={item} />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="flex flex-col gap-1">
      {group.label &&
        (group.collapsible ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((o) => !o)}
            className={cn("flex h-6 items-center gap-1 rounded-md px-2 text-left text-xs font-medium text-muted hover:text-foreground", focus)}
          >
            <span className="flex-1">{group.label}</span>
            <ChevronDown aria-hidden className={cn("size-3.5 transition-transform", !open && "-rotate-90")} />
          </button>
        ) : (
          <p className="flex h-6 items-center px-2 text-xs font-medium text-muted">{group.label}</p>
        ))}
      {list}
    </div>
  );
}

export function AppSidebar({
  workspace,
  groups,
  searchLabel = "Search",
  searchKeys = ["⌘", "K"],
  onSearch,
  onWorkspaceClick,
  usage,
  user,
  className,
}: AppSidebarProps) {
  const pct = usage ? Math.min(100, Math.round((usage.used / Math.max(usage.total, 1)) * 100)) : 0;
  const filled = Math.round(pct / 10);
  return (
    <aside
      aria-label={`${workspace.name} navigation`}
      className={cn("flex h-full w-full max-w-[260px] flex-col gap-2 rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}
    >
      <button
        type="button"
        onClick={onWorkspaceClick}
        aria-label={`Switch workspace, current: ${workspace.name}`}
        className={cn(
          "flex items-center gap-2.5 rounded-ui border border-border bg-surface p-2 text-left shadow-ui transition-colors hover:bg-surface/80",
          focus,
        )}
      >
        <span
          aria-hidden
          className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-primary text-[13px] font-semibold text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] [&>svg]:size-4"
        >
          {workspace.logo ?? workspace.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold leading-tight">{workspace.name}</span>
          {workspace.plan && <span className="block truncate text-xs leading-tight text-muted">{workspace.plan}</span>}
        </span>
        <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-muted" />
      </button>

      {searchLabel !== null && (
        <button
          type="button"
          onClick={onSearch}
          className={cn(
            "mx-0.5 flex h-8 items-center gap-2 rounded-[10px] border border-border bg-background/60 px-2 text-[13px] text-muted transition-colors hover:text-foreground",
            focus,
          )}
        >
          <Search aria-hidden className="size-3.5" />
          <span className="flex-1 text-left">{searchLabel}</span>
          <span className="flex gap-0.5" aria-label={`Shortcut ${searchKeys.join(" ")}`}>
            {searchKeys.map((k) => (
              <kbd
                key={k}
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-surface px-1 font-mono text-[10px] font-medium text-muted shadow-[0_1px_0_var(--color-border)]"
              >
                {k}
              </kbd>
            ))}
          </span>
        </button>
      )}

      <nav className="-mx-0.5 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 py-1">
        {groups.map((g, i) => (
          <NavGroup key={g.label ?? i} group={g} index={i} />
        ))}
      </nav>

      {(usage || user) && (
        <div className="flex flex-col gap-1.5">
          {usage && (
            <div className="rounded-ui border border-border bg-surface p-2.5 shadow-ui">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-medium">{usage.label}</span>
                <span className="text-muted tabular-nums">
                  {compact.format(usage.used)} / {compact.format(usage.total)}
                  {usage.unit ? ` ${usage.unit}` : ""}
                </span>
              </div>
              <div
                className="mt-2 flex gap-0.5"
                role="meter"
                aria-label={usage.label}
                aria-valuemin={0}
                aria-valuemax={usage.total}
                aria-valuenow={usage.used}
              >
                {Array.from({ length: 10 }, (_, i) => (
                  <span
                    key={i}
                    className={cn("h-1.5 flex-1 rounded-pill", i < filled ? (pct >= 90 ? "bg-warning" : "bg-accent") : "bg-foreground/10")}
                  />
                ))}
              </div>
            </div>
          )}
          {user && (
            <div className="flex items-center gap-2.5 px-1.5 py-1">
              <span
                aria-hidden
                className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", tintFor(user.name))}
              >
                {initials(user.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium leading-tight">{user.name}</span>
                {user.email && <span className="block truncate text-xs leading-tight text-muted">{user.email}</span>}
              </span>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
