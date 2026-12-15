"use client";
/**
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
import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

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

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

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
