/**
 * FloatingDock: a frosted, floating dock of icon buttons that swell under the pointer, with tooltips and an active dot.
 *
 * Use when: a landing page or app needs a playful floating nav or toolbar with five to eight icon actions.
 *
 * Usage:
 * ```tsx
 * <FloatingDock
 *   items={[
 *     { label: "Home", icon: <Home />, href: "/" },
 *     { label: "Inbox", icon: <Inbox />, badge: 3 },
 *     { label: "Settings", icon: <Settings /> },
 *   ]}
 *   defaultActive="Home"
 * />
 * ```
 */
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type DockItem = {
  label: string;
  icon: React.ReactNode;
  href?: string;
  onClick?: () => void;
  badge?: number;
};

const SCALE = [1.45, 1.2, 1.06];

export function FloatingDock({
  items,
  active,
  defaultActive,
  onActiveChange,
  className,
}: {
  items: DockItem[];
  active?: string;
  defaultActive?: string;
  onActiveChange?: (label: string) => void;
  className?: string;
}) {
  const [inner, setInner] = React.useState(defaultActive);
  const current = active ?? inner;
  const [hover, setHover] = React.useState<number | null>(null);

  return (
    <nav
      aria-label="Dock"
      onMouseLeave={() => setHover(null)}
      className={cn(
        "inline-flex items-end gap-1.5 rounded-[calc(var(--radius)+6px)] border border-border bg-surface p-2 shadow-ui",
        className,
      )}
    >
      {items.map((item, i) => {
        const distance = hover === null ? 99 : Math.abs(hover - i);
        const scale = SCALE[distance] ?? 1;
        const isActive = current === item.label;
        const Tag = item.href ? "a" : "button";
        return (
          <div key={item.label} className="group relative flex flex-col items-center">
            <span
              role="tooltip"
              className="pointer-events-none absolute -top-9 whitespace-nowrap rounded-pill bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
            >
              {item.label}
            </span>
            <Tag
              {...(item.href ? { href: item.href } : { type: "button" as const })}
              aria-label={item.badge ? `${item.label} ${item.badge}` : item.label}
              aria-current={isActive ? "page" : undefined}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => {
                setInner(item.label);
                onActiveChange?.(item.label);
                item.onClick?.();
              }}
              style={{ transform: `scale(${scale})` }}
              className={cn(
                "relative flex size-11 origin-bottom items-center justify-center rounded-[calc(var(--radius)-4px)] bg-surface-2 text-foreground shadow-ui outline-none",
                "transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transform-none motion-reduce:transition-none",
                "focus-visible:ring-2 focus-visible:ring-accent [&_svg]:size-5",
                isActive && "text-accent",
              )}
            >
              {item.icon}
              {item.badge ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-pill bg-accent px-1 text-[9px] font-semibold text-accent-foreground">
                  {item.badge}
                </span>
              ) : null}
            </Tag>
            <span className={cn("mt-1 size-1 rounded-full bg-foreground transition-opacity", isActive ? "opacity-60" : "opacity-0")} aria-hidden />
          </div>
        );
      })}
    </nav>
  );
}
