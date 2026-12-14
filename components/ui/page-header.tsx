/**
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
import * as React from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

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
