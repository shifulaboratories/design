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
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Drawer } from "@/components/ui/drawer";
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
