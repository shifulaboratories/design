"use client";
/**
 * Dock: a row of icons that swell as the cursor passes, like the one on a Mac. Neighbours grow
 * by how close they are, names pop up above, and an icon hops when you click it.
 *
 * Use when: a site or app wants a playful floating nav or launcher with four to eight destinations.
 *
 * Usage:
 * ```tsx
 * <Dock
 *   items={[
 *     { label: "Home", icon: <House />, href: "/" },
 *     { label: "Inbox", icon: <Inbox />, badge: 3 },
 *     { label: "Settings", icon: <Settings />, divider: true },
 *   ]}
 *   defaultActive="Home"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";

export type DockItem = {
  /** Name shown above the icon and read by screen readers. Must be unique. */
  label: string;
  icon: React.ReactNode;
  /** Makes it a link. Without it, the item is a button. */
  href?: string;
  onClick?: () => void;
  /** Count shown on the corner. */
  badge?: number;
  /** Draws a line before this item, to split the dock into groups. */
  divider?: boolean;
  /** Classes for the tile, e.g. a background. */
  className?: string;
};

export type DockProps = {
  items: DockItem[];
  /** Label of the current item, when you control it. */
  active?: string;
  /** Label of the item that starts as current. */
  defaultActive?: string;
  onActiveChange?: (label: string) => void;
  /**
   * Icon tile size at rest, in pixels.
   * @default 44
   */
  size?: number;
  /**
   * How much the icon under the cursor grows.
   * @default 1.7
   */
  magnify?: number;
  /**
   * How far the swell spreads to each side, in pixels.
   * @default 130
   */
  spread?: number;
  /**
   * Accessible name of the nav.
   * @default "Dock"
   */
  label?: string;
  className?: string;
};

export function Dock({
  items,
  active,
  defaultActive,
  onActiveChange,
  size = 44,
  magnify = 1.7,
  spread = 130,
  label = "Dock",
  className,
}: DockProps) {
  const [inner, setInner] = React.useState(defaultActive);
  const current = active ?? inner;
  const list = React.useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const el = list.current;
    if (!el) return;
    const tiles = () => [...el.querySelectorAll<HTMLElement>("[data-tile]")];
    const scale = new WeakMap<HTMLElement, number>();
    let cursor: number | null = null;
    let frame = 0;

    const step = () => {
      const all = tiles();
      const centres = all.map((t) => {
        const r = t.getBoundingClientRect();
        return r.left + r.width / 2;
      });
      let moving = false;
      all.forEach((t, i) => {
        const distance = cursor === null ? Infinity : Math.abs(cursor - centres[i]);
        // A cosine hill: full size under the cursor, back to normal at `spread`.
        const goal = distance < spread ? 1 + (magnify - 1) * Math.cos((distance / spread) * (Math.PI / 2)) ** 2 : 1;
        const from = scale.get(t) ?? 1;
        const next = Math.abs(goal - from) < 0.004 ? goal : from + (goal - from) * 0.22;
        if (next !== goal) moving = true;
        scale.set(t, next);
        t.style.setProperty("--grow", next.toFixed(3));
      });
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const aim = (x: number | null) => {
      cursor = reduced ? null : x;
      frame ||= requestAnimationFrame(step);
    };

    const move = (e: PointerEvent) => e.pointerType !== "touch" && aim(e.clientX);
    const leave = () => aim(null);
    // Keyboard users get the same swell, centred on the focused icon.
    const focus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (!t.matches(":focus-visible")) return;
      const r = t.getBoundingClientRect();
      aim(r.left + r.width / 2);
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focusin", focus);
    el.addEventListener("focusout", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focusin", focus);
      el.removeEventListener("focusout", leave);
      cancelAnimationFrame(frame);
    };
  }, [magnify, spread, reduced]);

  const pick = (item: DockItem, tile: HTMLElement) => {
    if (!reduced)
      tile.animate(
        [
          { translate: "0 0", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
          { translate: "0 -45%", easing: "cubic-bezier(0.6, 0, 0.8, 0.3)" },
          { translate: "0 0", easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
          { translate: "0 -14%", easing: "cubic-bezier(0.6, 0, 0.8, 0.3)" },
          { translate: "0 0" },
        ],
        { duration: 620 },
      );
    setInner(item.label);
    onActiveChange?.(item.label);
    item.onClick?.();
  };

  return (
    <nav aria-label={label} className={cn("inline-flex max-w-full", className)} style={{ "--tile": `${size}px` } as React.CSSProperties}>
      {/* The shelf keeps its height while icons grow out of the top of it. */}
      <ul
        ref={list}
        className="flex h-[calc(var(--tile)+20px)] max-w-full items-end gap-1.5 rounded-[calc(var(--radius)*1.3)] border border-border bg-surface px-2.5 pb-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_18px_40px_-18px_rgb(0_0_0/0.45)]"
      >
        {items.map((item) => {
          const isCurrent = item.label === current;
          const Tag = item.href ? "a" : "button";
          return (
              <li
                key={item.label}
                data-tile
                className={cn(
                  "relative aspect-square w-[calc(var(--tile)*var(--grow,1))] min-w-0 shrink",
                  item.divider && "ml-3 before:absolute before:-left-2.5 before:bottom-0 before:h-[var(--tile)] before:w-px before:bg-border",
                )}
              >
                <Tag
                  {...(item.href ? { href: item.href } : { type: "button" as const })}
                  aria-label={item.badge ? `${item.label}, ${item.badge} new` : item.label}
                  aria-current={isCurrent ? (item.href ? "page" : "true") : undefined}
                  onClick={(e: React.MouseEvent<HTMLElement>) => pick(item, e.currentTarget)}
                  className={cn(
                    "group/tile relative flex size-full items-center justify-center rounded-[calc(var(--radius)*0.8)] border border-border bg-surface-2 text-foreground",
                    "shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_4px_10px_-5px_rgb(0_0_0/0.4)] [&_svg]:size-[46%]",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    item.className,
                  )}
                >
                  {item.icon}
                  {item.badge ? (
                    <span
                      aria-hidden
                      className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-accent-foreground"
                    >
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  ) : null}
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute bottom-full left-1/2 z-10 mb-2.5 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-[calc(var(--radius)*0.5)] bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0",
                      "transition-[opacity,translate] duration-150 group-hover/tile:translate-y-0 group-hover/tile:opacity-100 group-focus-visible/tile:translate-y-0 group-focus-visible/tile:opacity-100 motion-reduce:transition-none",
                    )}
                  >
                    {item.label}
                  </span>
                </Tag>
                {isCurrent && <span aria-hidden className="absolute -bottom-[7px] left-1/2 size-1 -translate-x-1/2 rounded-full bg-foreground" />}
              </li>
          );
        })}
      </ul>
    </nav>
  );
}
