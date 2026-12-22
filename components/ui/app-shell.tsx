"use client";
/**
 * AppShell: the whole layout of a product app. A sidebar with brand, grouped nav (icons, counts,
 * the current page marked) and a footer; a top bar slot; and the main content. The sidebar
 * collapses to an icon rail with tooltips, and below 768px of its own width it becomes a menu
 * button that opens the nav in a drawer. Includes a "Skip to content" link.
 *
 * Use when: you are starting a dashboard, admin or internal tool and need the frame every page
 * sits in. Put AppTopbar in `topbar` and the page in `children`.
 *
 * Usage:
 * ```tsx
 * <AppShell
 *   className="h-dvh"
 *   brand={{ name: "Northwind", logo: <Zap /> }}
 *   nav={[{ items: [{ label: "Home", icon: <Home />, href: "/", active: true }] }]}
 *   topbar={<AppTopbar title="Home" />}
 * >
 *   <Dashboard />
 * </AppShell>
 * ```
 */
import * as React from "react";
import { ArrowRight, Bell, ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Drawer } from "@/components/ui/dialog";
import { DropdownMenu, type DropdownMenuEntry } from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";


export type AppShellNavItem = {
  label: string;
  href?: string;
  icon?: React.ReactNode;
  count?: number | string;
  active?: boolean;
  onClick?: () => void;
};

export type AppShellNavGroup = { label?: string; items: AppShellNavItem[] };

export type AppShellProps = {
  brand: { name: string; logo?: React.ReactNode; href?: string };
  nav: AppShellNavGroup[];
  /** Bottom of the sidebar: a user row, usage meter or help link. Hidden when collapsed. */
  sidebarFooter?: React.ReactNode;
  /** Usually an AppTopbar. The shell adds the mobile menu button before it. */
  topbar?: React.ReactNode;
  children: React.ReactNode;
  /** Show the collapse-to-rail button. Default true. */
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  /** Keep the mobile drawer inside the shell instead of the viewport, for previews and docs. */
  contained?: boolean;
  /**
   * Render <aside> and <main> landmarks. Default true. Set false when the shell sits inside a page
   * that already has a <main>, like a docs preview, so landmarks don't nest.
   */
  landmarks?: boolean;
  className?: string;
  mainClassName?: string;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function NavList({ groups, collapsed, onNavigate }: { groups: AppShellNavGroup[]; collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group, gi) => (
        <div key={group.label ?? gi}>
          {group.label &&
            (collapsed ? (
              <div aria-hidden className="mx-3 mb-2 h-px bg-border" />
            ) : (
              <div className="label mb-1.5 px-2.5 text-muted">{group.label}</div>
            ))}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const body = (
                <>
                  {item.icon && (
                    <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center [&>svg]:size-[18px]", item.active ? "text-foreground" : "text-muted")}>
                      {item.icon}
                    </span>
                  )}
                  <span className={cn("flex-1 truncate", collapsed && "sr-only")}>{item.label}</span>
                  {item.count !== undefined && !collapsed && (
                    <span className="rounded-pill bg-surface-2 px-1.5 text-[11px] font-medium tabular-nums text-muted">{item.count}</span>
                  )}
                </>
              );
              const cls = cn(
                "flex h-9 w-full items-center gap-2.5 rounded-[calc(var(--radius)*0.6)] px-2.5 text-sm transition-colors",
                collapsed && "justify-center px-0",
                item.active ? "bg-surface-2 font-medium text-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground",
                focusRing,
              );
              const click = () => {
                item.onClick?.();
                onNavigate?.();
              };
              const link = item.href ? (
                <a href={item.href} aria-current={item.active ? "page" : undefined} onClick={click} className={cls}>
                  {body}
                </a>
              ) : (
                <button type="button" aria-current={item.active ? "page" : undefined} onClick={click} className={cls}>
                  {body}
                </button>
              );
              return (
                <li key={item.label}>
                  {collapsed ? (
                    <Tooltip content={item.label} side="right" delay={150}>
                      {link}
                    </Tooltip>
                  ) : (
                    link
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Brand({ brand, collapsed }: { brand: AppShellProps["brand"]; collapsed?: boolean }) {
  const inner = (
    <>
      {brand.logo && (
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius)*0.6)] bg-primary text-primary-foreground [&>svg]:size-4">
          {brand.logo}
        </span>
      )}
      <span className={cn("truncate text-sm font-semibold text-foreground", collapsed && "sr-only")}>{brand.name}</span>
    </>
  );
  const cls = cn("flex min-w-0 items-center gap-2.5 rounded-[calc(var(--radius)*0.6)]", collapsed && "justify-center");
  return brand.href ? (
    <a href={brand.href} className={cn(cls, focusRing)}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function AppShell({
  brand,
  nav,
  sidebarFooter,
  topbar,
  children,
  collapsible = true,
  defaultCollapsed = false,
  contained = false,
  landmarks = true,
  className,
  mainClassName,
}: AppShellProps) {
  const Aside = landmarks ? "aside" : "div";
  const Main = landmarks ? "main" : "div";
  const [collapsed, setCollapsed] = React.useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const id = React.useId();
  const mainId = `${id}-main`;

  return (
    <div className={cn("@container relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground", className)}>
      <a
        href={`#${mainId}`}
        className="sr-only z-50 rounded-control bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Skip to content
      </a>

      <Aside
        id={`${id}-sidebar`}
        aria-label={landmarks ? "Sidebar" : undefined}
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 motion-reduce:transition-none @3xl:flex",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className={cn("flex h-14 items-center gap-2 border-b border-border px-3", collapsed && "justify-center px-0")}>
          <Brand brand={brand} collapsed={collapsed} />
        </div>
        <nav aria-label="Main" className={cn("min-h-0 flex-1 overflow-y-auto py-3", collapsed ? "px-2" : "px-3")}>
          <NavList groups={nav} collapsed={collapsed} />
        </nav>
        {sidebarFooter && !collapsed && <div className="border-t border-border p-3">{sidebarFooter}</div>}
        {collapsible && (
          <div className={cn("border-t border-border p-2", collapsed && "flex justify-center")}>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-expanded={!collapsed}
              aria-controls={`${id}-sidebar`}
              className={cn(
                "flex h-8 items-center gap-2 rounded-[calc(var(--radius)*0.6)] px-2 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-foreground",
                focusRing,
              )}
            >
              {collapsed ? <PanelLeftOpen aria-hidden className="size-4" /> : <PanelLeftClose aria-hidden className="size-4" />}
              <span className={cn(collapsed && "sr-only")}>{collapsed ? "Expand sidebar" : "Collapse sidebar"}</span>
            </button>
          </div>
        )}
      </Aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 items-stretch">
          <div className="flex items-center border-b border-border bg-surface pl-3 @3xl:hidden">
            <Drawer
              side="left"
              width="17rem"
              title={`${brand.name} navigation`}
              hideHeader
              contained={contained}
              open={mobileOpen}
              onOpenChange={setMobileOpen}
              trigger={
                <button
                  type="button"
                  aria-label="Open navigation"
                  className={cn("grid size-8 place-items-center rounded-control text-muted transition-colors hover:bg-surface-2 hover:text-foreground", focusRing)}
                >
                  <Menu aria-hidden className="size-5" />
                </button>
              }
            >
              <div className="-mx-2 flex flex-col gap-5">
                <div className="px-2">
                  <Brand brand={brand} />
                </div>
                <nav aria-label="Main">
                  <NavList groups={nav} onNavigate={() => setMobileOpen(false)} />
                </nav>
                {sidebarFooter && <div className="border-t border-border px-2 pt-4">{sidebarFooter}</div>}
              </div>
            </Drawer>
          </div>
          <div className="min-w-0 flex-1">{topbar}</div>
        </div>
        <Main id={mainId} tabIndex={-1} className={cn("min-h-0 flex-1 overflow-y-auto outline-none", mainClassName)}>
          {children}
        </Main>
      </div>
    </div>
  );
}

/*
 * Breadcrumbs: the trail from the top of an app or site to the current page, in a labelled nav
 * with aria-current on the last item. Long trails fold their middle into a "…" button that
 * expands in place. Chevron or slash separators, optional icons.
 *
 * Use when: pages nest more than two levels deep, like Workspace / Projects / Atlas / Settings,
 * and people need to see where they are and step back up.
 *
 * Usage:
 * ```tsx
 * <Breadcrumbs items={[{ label: "Projects", href: "/projects" }, { label: "Atlas", href: "/projects/atlas" }, { label: "Settings" }]} />
 * ```
 */
export type BreadcrumbItem = {
  label: string;
  href?: string;
  icon?: React.ReactNode;
};

export type BreadcrumbsProps = {
  items: BreadcrumbItem[];
  /** Fold the middle once there are more than this many items. Default 4. */
  maxItems?: number;
  separator?: "chevron" | "slash";
  className?: string;
};

export function Breadcrumbs({ items, maxItems = 4, separator = "chevron", className }: BreadcrumbsProps) {
  const [expanded, setExpanded] = React.useState(false);
  const firstHiddenRef = React.useRef<HTMLAnchorElement>(null);
  const fold = !expanded && items.length > maxItems;
  // Keep the first item and the last (maxItems - 2) items; hide the rest behind "…".
  const tail = Math.max(1, maxItems - 2);
  const hidden = fold ? items.slice(1, items.length - tail) : [];

  React.useEffect(() => {
    if (expanded) firstHiddenRef.current?.focus();
  }, [expanded]);

  // Separators sit inside the list items (hidden from screen readers) so the list holds only <li>s.
  const sep = (
    <span aria-hidden className="flex items-center text-muted">
      {separator === "chevron" ? <ChevronRight className="size-3.5" /> : <span className="px-0.5">/</span>}
    </span>
  );

  const crumb = (item: BreadcrumbItem, index: number, last: boolean) => (
    <li className="flex min-w-0 items-center gap-1">
      {last || !item.href ? (
        <span
          aria-current={last ? "page" : undefined}
          className={cn("flex min-w-0 items-center gap-1.5 truncate px-1 py-0.5", last ? "font-medium text-foreground" : "text-muted")}
        >
          {item.icon && <span aria-hidden className="[&>svg]:size-3.5">{item.icon}</span>}
          <span className="truncate">{item.label}</span>
        </span>
      ) : (
        <a
          ref={expanded && index === 1 ? firstHiddenRef : undefined}
          href={item.href}
          className={cn(
            "flex min-w-0 items-center gap-1.5 rounded-[calc(var(--radius)*0.5)] px-1 py-0.5 text-muted transition-colors hover:text-foreground",
            focusRing,
          )}
        >
          {item.icon && <span aria-hidden className="[&>svg]:size-3.5">{item.icon}</span>}
          <span className="truncate">{item.label}</span>
        </a>
      )}
      {!last && sep}
    </li>
  );

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex min-w-0 flex-wrap items-center gap-1 text-sm">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          if (fold && hidden.includes(item)) {
            if (i !== 1) return null;
            return (
              <React.Fragment key="more">
                <li className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    aria-label={`Show ${hidden.length} more: ${hidden.map((h) => h.label).join(", ")}`}
                    className={cn(
                      "rounded-[calc(var(--radius)*0.5)] px-1.5 py-0.5 text-muted transition-colors hover:bg-surface-2 hover:text-foreground",
                      focusRing,
                    )}
                  >
                    …
                  </button>
                  {sep}
                </li>
              </React.Fragment>
            );
          }
          return (
            <React.Fragment key={`${item.label}-${i}`}>
              {crumb(item, i, last)}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/*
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

/*
 * PageHeader: the top of a dashboard page with a breadcrumb trail, title and status chip, description,
 * right-side secondary and primary actions, and an optional tab row with counts.
 *
 * Use when: a dashboard or admin screen needs its title area: where you are, what this is, the main actions and sub-views.
 *
 * Usage:
 * ```tsx
 * <PageHeader
 *   breadcrumbs={[{ label: "Projects", href: "#" }, { label: "Checkout API" }]}
 *   title="Checkout API"
 *   primaryAction={{ label: "Deploy", href: "#" }}
 *   tabs={[{ label: "Overview", href: "#", active: true }, { label: "Logs", href: "#", count: 12 }]}
 * />
 * ```
 */
export type PageHeaderTone = "neutral" | "accent" | "success" | "warning" | "danger";

export type PageHeaderCrumb = { label: string; href?: string };

export type PageHeaderAction = {
  label: string;
  href?: string;
  onClick?: () => void;
  /** A lucide icon element shown before the label (secondary) or in the tile (primary; defaults to an arrow). */
  icon?: React.ReactNode;
};

export type PageHeaderTab = { label: string; href?: string; count?: number | string; active?: boolean };

export type PageHeaderProps = {
  title: string;
  breadcrumbs?: PageHeaderCrumb[];
  description?: React.ReactNode;
  /** Small chip next to the title, like "Live" or "Draft". */
  status?: { label: string; tone?: PageHeaderTone };
  secondaryAction?: PageHeaderAction;
  primaryAction?: PageHeaderAction;
  tabs?: PageHeaderTab[];
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const chip: Record<PageHeaderTone, string> = {
  neutral: "bg-surface-2 text-muted",
  accent: "bg-accent/12 text-accent",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/10 text-danger",
};

const dot: Record<PageHeaderTone, string> = {
  neutral: "bg-muted",
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

const secondaryClass = cn(
  "inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-control border border-border bg-surface px-3.5 text-[13px] font-medium text-foreground shadow-ui transition-colors hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted",
  focus,
);

const primaryClass = cn(
  "group/cta inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-control bg-primary pl-3.5 pr-1.5 text-[13px] font-medium text-primary-foreground",
  "ring-[3px] ring-primary/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_8px_20px_-8px_var(--color-primary)]",
  "transition-shadow duration-150 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_10px_26px_-8px_var(--color-primary)]",
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
);

function ActionEl({ action, className, children }: { action: PageHeaderAction; className: string; children: React.ReactNode }) {
  if (action.href) {
    return (
      <a href={action.href} onClick={action.onClick} className={className}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={action.onClick} className={className}>
      {children}
    </button>
  );
}

export function PageHeader({
  title,
  breadcrumbs,
  description,
  status,
  secondaryAction,
  primaryAction,
  tabs,
  className,
}: PageHeaderProps) {
  const tone = status?.tone ?? "neutral";
  return (
    <header className={cn("w-full", className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-3 overflow-x-auto">
          <ol className="flex items-center gap-1 whitespace-nowrap text-xs text-muted">
            {breadcrumbs.map((c, i) => {
              const last = i === breadcrumbs.length - 1;
              return (
                <li key={`${c.label}-${i}`} className="flex items-center gap-1">
                  {c.href && !last ? (
                    <a href={c.href} className={cn("rounded-sm transition-colors hover:text-foreground", focus)}>
                      {c.label}
                    </a>
                  ) : (
                    <span aria-current={last ? "page" : undefined} className={cn(last && "font-medium text-foreground")}>
                      {c.label}
                    </span>
                  )}
                  {!last && <ChevronRight aria-hidden className="size-3.5 text-muted/70" />}
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="display text-2xl leading-tight text-foreground sm:text-[28px]">{title}</h1>
            {status && (
              <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium", chip[tone])}>
                <span aria-hidden className={cn("size-1.5 rounded-full", dot[tone])} />
                {status.label}
              </span>
            )}
          </div>
          {description && <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted">{description}</p>}
        </div>
        {(secondaryAction || primaryAction) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {secondaryAction && (
              <ActionEl action={secondaryAction} className={secondaryClass}>
                {secondaryAction.icon && <span aria-hidden className="inline-flex">{secondaryAction.icon}</span>}
                {secondaryAction.label}
              </ActionEl>
            )}
            {primaryAction && (
              <ActionEl action={primaryAction} className={primaryClass}>
                {primaryAction.label}
                <span
                  aria-hidden
                  className="inline-flex size-6 items-center justify-center rounded-[7px] bg-primary-foreground text-primary shadow-[0_1px_2px_rgb(0_0_0/0.12)] [&_svg]:size-3.5"
                >
                  {primaryAction.icon ?? (
                    <ArrowRight
                      className="transition-transform duration-150 group-hover/cta:translate-x-0.5 motion-reduce:transition-none"
                      strokeWidth={2.25}
                    />
                  )}
                </span>
              </ActionEl>
            )}
          </div>
        )}
      </div>

      {tabs && tabs.length > 0 && (
        <nav aria-label={`${title} sections`} className="mt-5 overflow-x-auto border-b border-border">
          <ul className="flex min-w-max items-end gap-1">
            {tabs.map((t) => (
              <li key={t.label}>
                <a
                  href={t.href ?? "#"}
                  aria-current={t.active ? "page" : undefined}
                  className={cn(
                    "relative -mb-px flex h-10 items-center gap-2 rounded-t-md px-3 text-[13px] transition-colors",
                    t.active
                      ? "font-medium text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-pill after:bg-accent"
                      : "text-muted hover:text-foreground",
                    focus,
                  )}
                >
                  {t.label}
                  {t.count !== undefined && (
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-px text-[11px] font-medium tabular-nums",
                        t.active ? "border border-border bg-surface text-foreground shadow-ui" : "bg-surface-2 text-muted",
                      )}
                    >
                      {t.count}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
