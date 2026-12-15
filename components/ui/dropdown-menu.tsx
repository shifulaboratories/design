"use client";
/**
 * DropdownMenu: a button that opens a menu of actions, with icons, shortcuts, group labels,
 * separators, checkbox and radio items, and a danger item. Full menu-button keyboard support:
 * Enter, Space or arrows open it, arrows / Home / End move, typing jumps to an item, Escape
 * closes and returns focus to the button.
 *
 * Use when: a row, card or top bar needs several actions behind one button, like a "…" menu,
 * a user menu or a sort / view picker.
 *
 * Usage:
 * ```tsx
 * <DropdownMenu
 *   label="Actions"
 *   items={[
 *     { label: "Rename", icon: <Pencil />, shortcut: "R", onSelect: rename },
 *     { type: "separator" },
 *     { label: "Delete", icon: <Trash2 />, danger: true, onSelect: remove },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type DropdownMenuEntry =
  | {
      type?: "item";
      label: string;
      icon?: React.ReactNode;
      /** Shown on the right, like "⌘D". Display only: bind the key yourself. */
      shortcut?: string;
      href?: string;
      onSelect?: () => void;
      disabled?: boolean;
      danger?: boolean;
    }
  | { type: "checkbox"; label: string; checked: boolean; onCheckedChange?: (checked: boolean) => void; disabled?: boolean }
  | { type: "radio"; label: string; checked: boolean; onSelect?: () => void; disabled?: boolean }
  | { type: "label"; label: string }
  | { type: "separator" };

export type DropdownMenuProps = {
  items: DropdownMenuEntry[];
  /** Button text. Also the menu's accessible name. */
  label: string;
  /** Replace the default button content, e.g. an avatar or a "…" icon. `label` stays the accessible name. */
  triggerContent?: React.ReactNode;
  triggerClassName?: string;
  /** Hide the chevron on the default trigger. */
  hideChevron?: boolean;
  align?: "start" | "end";
  side?: "bottom" | "top";
  /** Start open (for previews). */
  defaultOpen?: boolean;
  className?: string;
  menuClassName?: string;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const isItem = (e: DropdownMenuEntry) => e.type !== "label" && e.type !== "separator";

export function DropdownMenu({
  items,
  label,
  triggerContent,
  triggerClassName,
  hideChevron,
  align = "start",
  side = "bottom",
  defaultOpen = false,
  className,
  menuClassName,
}: DropdownMenuProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [active, setActive] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const typed = React.useRef({ text: "", at: 0 });
  const id = React.useId();

  const enabled = items.map((e, i) => (isItem(e) && !("disabled" in e && e.disabled) ? i : -1)).filter((i) => i >= 0);

  const focusItem = React.useCallback((index: number) => {
    setActive(index);
    menuRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.focus();
  }, []);

  const openMenu = (focus: "first" | "last") => {
    setOpen(true);
    setActive(focus === "first" ? enabled[0] : enabled[enabled.length - 1]);
  };

  const close = React.useCallback((returnFocus = true) => {
    setOpen(false);
    setActive(-1);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  // Focus the active item once the menu has rendered.
  React.useEffect(() => {
    if (open && active >= 0) menuRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.focus({ preventScroll: true });
  }, [open, active]);

  // Click outside closes without stealing focus back.
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  const onTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openMenu("first");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      openMenu("last");
    }
  };

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    const pos = enabled.indexOf(active);
    const move = (to: number) => {
      e.preventDefault();
      focusItem(enabled[(to + enabled.length) % enabled.length]);
    };
    if (e.key === "ArrowDown") move(pos + 1);
    else if (e.key === "ArrowUp") move(pos - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(enabled.length - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "Tab") close(false);
    else if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey) {
      // Typeahead: jump to the next item starting with what was typed in the last half second.
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 500 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const order = [...enabled.slice(pos + 1), ...enabled.slice(0, pos + 1)];
      const hit = order.find((i) => (items[i] as { label: string }).label.toLowerCase().startsWith(typed.current.text));
      if (hit !== undefined) focusItem(hit);
    }
  };

  const choose = (entry: DropdownMenuEntry) => {
    if (entry.type === "checkbox") {
      entry.onCheckedChange?.(!entry.checked);
      return; // Checkbox menus stay open so several can be toggled.
    }
    if (entry.type === "label" || entry.type === "separator") return;
    entry.onSelect?.();
    close();
  };

  return (
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      <button
        ref={triggerRef}
        id={`${id}-trigger`}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        onClick={() => (open ? close(false) : openMenu("first"))}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          !triggerContent &&
            "inline-flex h-[calc(var(--control-height,2.5rem)*0.85)] items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-sm font-medium text-foreground shadow-ui transition-colors hover:bg-surface-2",
          triggerContent && "inline-flex items-center rounded-control transition-colors hover:bg-surface-2",
          focusRing,
          triggerClassName,
        )}
      >
        {triggerContent && <span className="sr-only">{label}</span>}
        {triggerContent ?? (
          <>
            {label}
            {!hideChevron && <ChevronDown aria-hidden className={cn("size-4 text-muted transition-transform", open && "rotate-180")} />}
          </>
        )}
      </button>

      {open && (
        <div
          ref={menuRef}
          id={`${id}-menu`}
          role="menu"
          aria-labelledby={`${id}-trigger`}
          onKeyDown={onMenuKeyDown}
          className={cn(
            "absolute z-50 min-w-[13rem] rounded-ui border border-border p-1 text-sm text-foreground shadow-xl",
            // Opaque even in themes with a translucent surface (Glass).
            "[background:linear-gradient(var(--surface),var(--surface)),var(--background)]",
            "transition-[opacity,transform] duration-100 starting:scale-95 starting:opacity-0 motion-reduce:transition-none",
            side === "bottom" ? "top-full mt-1.5" : "bottom-full mb-1.5",
            align === "start" ? "left-0 origin-top-left" : "right-0 origin-top-right",
            menuClassName,
          )}
        >
          {items.map((entry, i) => {
            if (entry.type === "separator") return <div key={i} role="separator" className="-mx-1 my-1 h-px bg-border" />;
            if (entry.type === "label")
              return (
                <div key={i} role="presentation" className="label px-2.5 pb-1 pt-2 text-muted">
                  {entry.label}
                </div>
              );
            const checkable = entry.type === "checkbox" || entry.type === "radio";
            const danger = entry.type !== "checkbox" && entry.type !== "radio" && entry.danger;
            const rowClass = cn(
              "flex w-full cursor-default items-center gap-2.5 rounded-[calc(var(--radius)*0.6)] px-2.5 py-1.5 text-left outline-none transition-colors",
              "focus:bg-surface-2 hover:bg-surface-2 aria-disabled:pointer-events-none aria-disabled:opacity-45",
              danger && "text-danger",
            );
            const common = {
              "data-index": i,
              tabIndex: -1,
              "aria-disabled": entry.disabled || undefined,
              onClick: () => !entry.disabled && choose(entry),
              onMouseMove: () => !entry.disabled && active !== i && focusItem(i),
              className: rowClass,
            };
            const inner = (
              <>
                {checkable ? (
                  <span aria-hidden className="grid size-4 place-items-center text-accent">
                    {entry.checked &&
                      (entry.type === "radio" ? <span className="size-1.5 rounded-pill bg-current" /> : <Check className="size-3.5" />)}
                  </span>
                ) : (
                  entry.icon && (
                    <span aria-hidden className={cn("grid size-4 place-items-center [&>svg]:size-4", !danger && "text-muted")}>
                      {entry.icon}
                    </span>
                  )
                )}
                <span className="flex-1 truncate">{entry.label}</span>
                {!checkable && entry.shortcut && <kbd className="font-sans text-xs tracking-wide text-muted">{entry.shortcut}</kbd>}
              </>
            );
            if (checkable)
              return (
                <div key={i} role={entry.type === "radio" ? "menuitemradio" : "menuitemcheckbox"} aria-checked={entry.checked} {...common}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (!entry.disabled) choose(entry);
                    }
                  }}
                >
                  {inner}
                </div>
              );
            if (entry.href && !entry.disabled)
              return (
                <a key={i} role="menuitem" href={entry.href} {...common}>
                  {inner}
                </a>
              );
            return (
              <div key={i} role="menuitem" {...common}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!entry.disabled) choose(entry);
                  }
                }}
              >
                {inner}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
