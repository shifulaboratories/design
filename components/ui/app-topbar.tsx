"use client";
/**
 * AppTopbar: the bar across the top of an app page. Breadcrumbs or a title on the left; a search
 * button with its shortcut, your own actions, a notifications bell with an unread count and a
 * user menu on the right. Every control is a real button with a name screen readers can say.
 *
 * Use when: a dashboard or admin page needs a header that shows where you are and holds global
 * search, notifications and the account menu. Pairs with AppShell.
 *
 * Usage:
 * ```tsx
 * <AppTopbar
 *   breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: "Atlas" }]}
 *   search={{ onClick: openPalette }}
 *   notifications={{ count: 3, onClick: openInbox }}
 *   user={{ name: "Ana Ruiz", email: "ana@northwind.io" }}
 *   userMenu={[{ label: "Profile", href: "/me" }, { type: "separator" }, { label: "Sign out", onSelect: signOut }]}
 * />
 * ```
 */
import * as React from "react";
import { Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { DropdownMenu, type DropdownMenuEntry } from "@/components/ui/dropdown-menu";

export type AppTopbarProps = {
  /** Shown when there are no breadcrumbs. */
  title?: string;
  breadcrumbs?: BreadcrumbItem[];
  /** A search button that looks like a field. Wire `onClick` to a CommandDialog. */
  search?: { label?: string; keys?: string[]; onClick?: () => void };
  /** Your own buttons, placed before the bell. */
  actions?: React.ReactNode;
  notifications?: { count?: number; onClick?: () => void };
  user?: { name: string; email?: string; avatarUrl?: string };
  userMenu?: DropdownMenuEntry[];
  /** Anything to put before the title, like AppShell's menu button. */
  leading?: React.ReactNode;
  className?: string;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function UserAvatar({ name, avatarUrl, className }: { name: string; avatarUrl?: string; className?: string }) {
  return avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatarUrl} alt="" className={cn("size-8 rounded-pill object-cover", className)} />
  ) : (
    <span aria-hidden className={cn("grid size-8 place-items-center rounded-pill border border-border bg-surface-2 text-xs font-semibold text-foreground", className)}>
      {initials(name)}
    </span>
  );
}

export function AppTopbar({ title, breadcrumbs, search, actions, notifications, user, userMenu, leading, className }: AppTopbarProps) {
  const unread = notifications?.count ?? 0;
  return (
    <header className={cn("flex h-14 items-center gap-3 border-b border-border bg-surface px-4 text-foreground", className)}>
      {leading}
      <div className="min-w-0 flex-1">
        {breadcrumbs?.length ? (
          <Breadcrumbs items={breadcrumbs} maxItems={3} />
        ) : (
          title && <h1 className="truncate text-sm font-semibold">{title}</h1>
        )}
      </div>

      {search && (
        <button
          type="button"
          onClick={search.onClick}
          aria-keyshortcuts={search.keys?.join("+").replace("⌘", "Meta")}
          className={cn(
            "flex h-8 w-9 items-center gap-2 rounded-control border border-border bg-background px-2.5 text-sm text-muted transition-colors hover:text-foreground sm:w-56",
            focusRing,
          )}
        >
          <Search aria-hidden className="size-4 shrink-0" />
          <span className="sr-only sm:not-sr-only sm:flex-1 sm:text-left">{search.label ?? "Search…"}</span>
          {search.keys && (
            <span aria-hidden className="hidden gap-0.5 sm:flex">
              {search.keys.map((k) => (
                <kbd key={k} className="min-w-5 rounded-[calc(var(--radius)*0.4)] border border-border bg-surface px-1 text-center font-sans text-[11px]">
                  {k}
                </kbd>
              ))}
            </span>
          )}
        </button>
      )}

      {actions}

      {notifications && (
        <button
          type="button"
          onClick={notifications.onClick}
          aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
          className={cn("relative grid size-8 place-items-center rounded-control text-muted transition-colors hover:bg-surface-2 hover:text-foreground", focusRing)}
        >
          <Bell aria-hidden className="size-[18px]" />
          {unread > 0 && (
            <span aria-hidden className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-pill bg-danger px-1 text-[10px] font-semibold leading-none text-background ring-2 ring-surface">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      )}

      {user &&
        (userMenu?.length ? (
          <DropdownMenu
            label={`Account menu for ${user.name}`}
            align="end"
            triggerContent={<UserAvatar name={user.name} avatarUrl={user.avatarUrl} />}
            triggerClassName="rounded-pill"
            items={userMenu}
          />
        ) : (
          <span title={user.name}>
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
            <span className="sr-only">Signed in as {user.name}</span>
          </span>
        ))}
    </header>
  );
}
