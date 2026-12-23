"use client";
/**
 * CommandDialog: a ⌘K command palette in a modal. A search field filters grouped commands
 * (icons, hints, shortcut keys); arrow keys move, Enter runs, Escape clears then closes.
 * Built on the ARIA combobox + listbox pattern, with a live result count for screen readers
 * and an optional global hotkey.
 *
 * Use when: an app has more pages and actions than fit in its nav, and power users want to
 * jump anywhere or run any action from the keyboard.
 *
 * Usage:
 * ```tsx
 * <CommandDialog
 *   hotkey="k"
 *   trigger={<button>Search…</button>}
 *   groups={[{ label: "Go to", items: [{ id: "deals", label: "Deals", icon: <Briefcase />, href: "/deals" }] }]}
 *   onSelect={(item) => router.push(item.href!)}
 * />
 * ```
 */
import * as React from "react";
import { CornerDownLeft, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { overlaySurface, renderTrigger, useModal, useOpenState } from "@/components/ui/dialog";

export type CommandDialogItem = {
  id: string;
  label: string;
  /** Secondary text on the right, like a page path or "Action". */
  hint?: string;
  icon?: React.ReactNode;
  /** Keys shown as caps, like ["G", "D"]. Display only. */
  shortcut?: string[];
  /** Extra words that should match, like synonyms. */
  keywords?: string[];
  href?: string;
  onSelect?: () => void;
};

export type CommandDialogGroup = { label: string; items: CommandDialogItem[] };

export type CommandDialogProps = {
  groups: CommandDialogGroup[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement<{ onClick?: (e: React.MouseEvent<HTMLElement>) => void }>;
  /** Letter that opens the palette with ⌘ or Ctrl, e.g. "k". Off by default so it can't clash with your app's keys. */
  hotkey?: string;
  placeholder?: string;
  /** Called for every chosen item (after its own onSelect). Use it to route `href`s with your router. */
  onSelect?: (item: CommandDialogItem) => void;
  /** Position inside the nearest `relative` parent instead of the viewport, for previews and docs. */
  contained?: boolean;
  className?: string;
};

function matches(item: CommandDialogItem, q: string) {
  if (!q) return true;
  const hay = [item.label, item.hint, ...(item.keywords ?? [])].join(" ").toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((word) => hay.includes(word));
}

export function CommandDialog({
  groups,
  open: openProp,
  defaultOpen,
  onOpenChange,
  trigger,
  hotkey,
  placeholder = "Search pages and actions…",
  onSelect,
  contained = false,
  className,
}: CommandDialogProps) {
  const [open, setOpenState] = useOpenState(openProp, defaultOpen, onOpenChange);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const id = React.useId();

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!next) {
        setQuery("");
        setActive(0);
      }
      setOpenState(next);
    },
    [setOpenState],
  );
  const close = React.useCallback(() => setOpen(false), [setOpen]);
  const { onKeyDown: modalKeyDown } = useModal({ open, onClose: close, panelRef, initialFocusRef: inputRef, returnFocusRef, contained });

  React.useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === hotkey.toLowerCase()) {
        e.preventDefault();
        if (!open && document.activeElement instanceof HTMLElement) returnFocusRef.current = document.activeElement;
        setOpen(!open);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkey, open, setOpen]);

  const filtered = groups.map((g) => ({ ...g, items: g.items.filter((i) => matches(i, query.trim())) })).filter((g) => g.items.length);
  const flat = filtered.flatMap((g) => g.items);
  const current = Math.min(active, Math.max(flat.length - 1, 0));
  const optionId = (i: number) => `${id}-opt-${i}`;

  React.useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${current}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, current]);

  const run = (item: CommandDialogItem | undefined) => {
    if (!item) return;
    item.onSelect?.();
    onSelect?.(item);
    if (item.href && !onSelect) window.location.assign(item.href);
    close();
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      setActive((current + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(flat[current]);
    } else if (e.key === "Escape" && query) {
      e.stopPropagation();
      setQuery("");
      setActive(0);
    }
  };

  // Index of each group's first item in `flat`, for option ids and the active highlight.
  const starts = filtered.map((_, gi) => filtered.slice(0, gi).reduce((n, g) => n + g.items.length, 0));
  return (
    <>
      {renderTrigger(trigger, open, () => setOpen(true), returnFocusRef)}
      {open && (
        <div className={cn(contained ? "absolute" : "fixed", "inset-0 z-50 flex justify-center px-4 pt-[12vh]", contained && "pt-10")}>
          <div aria-hidden onClick={close} className="absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none" />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal={contained ? undefined : true}
            aria-label="Command menu"
            onKeyDown={modalKeyDown}
            className={cn(
              "@container relative flex h-fit max-h-[min(30rem,calc(100%_-_2rem))] w-full max-w-xl flex-col overflow-hidden rounded-ui border border-border text-foreground shadow-2xl",
              overlaySurface,
              "transition-[opacity,transform] duration-150 starting:scale-[0.98] starting:opacity-0 motion-reduce:transition-none",
              className,
            )}
          >
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search aria-hidden className="size-4 shrink-0 text-muted" />
              <input
                ref={inputRef}
                role="combobox"
                aria-expanded
                aria-controls={`${id}-list`}
                aria-autocomplete="list"
                aria-activedescendant={flat.length ? optionId(current) : undefined}
                aria-label="Search commands"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onInputKeyDown}
                placeholder={placeholder}
                autoComplete="off"
                spellCheck={false}
                className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted"
              />
              <kbd className="rounded-[calc(var(--radius)*0.4)] border border-border bg-surface-2 px-1.5 py-0.5 font-sans text-[11px] text-muted">Esc</kbd>
            </div>

            <div ref={listRef} id={`${id}-list`} role="listbox" aria-label="Commands" className="min-h-0 flex-1 overflow-y-auto p-1.5">
              {filtered.map((g, gi) => (
                <div key={g.label} role="group" aria-labelledby={`${id}-g-${gi}`} className="pb-1">
                  <div id={`${id}-g-${gi}`} role="presentation" className="label px-2.5 pb-1 pt-2 text-muted">
                    {g.label}
                  </div>
                  {g.items.map((item, ii) => {
                    const i = starts[gi] + ii;
                    const selected = i === current;
                    return (
                      <div
                        key={item.id}
                        id={optionId(i)}
                        role="option"
                        aria-selected={selected}
                        data-index={i}
                        onMouseMove={() => !selected && setActive(i)}
                        onClick={() => run(item)}
                        className={cn(
                          "flex cursor-default items-center gap-3 rounded-[calc(var(--radius)*0.6)] px-2.5 py-2 text-sm",
                          selected ? "bg-surface-2 text-foreground" : "text-foreground",
                        )}
                      >
                        {item.icon && (
                          <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center [&>svg]:size-4", selected ? "text-foreground" : "text-muted")}>
                            {item.icon}
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {item.hint && <span className="hidden max-w-[40%] shrink-0 truncate text-xs text-muted @xs:block">{item.hint}</span>}
                        {item.shortcut && (
                          <span className="flex shrink-0 gap-1">
                            {item.shortcut.map((k) => (
                              <kbd key={k} className="min-w-5 rounded-[calc(var(--radius)*0.4)] border border-border bg-surface px-1 text-center font-sans text-[11px] text-muted">
                                {k}
                              </kbd>
                            ))}
                          </span>
                        )}
                        {selected && <CornerDownLeft aria-hidden className="size-3.5 shrink-0 text-muted" />}
                      </div>
                    );
                  })}
                </div>
              ))}
              {!flat.length && (
                <p className="px-3 py-10 text-center text-sm text-muted">
                  No results for <span className="font-medium text-foreground">“{query}”</span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 border-t border-border bg-surface-2/60 px-4 py-2 text-xs text-muted">
              <span>
                <kbd className="font-sans">↑</kbd> <kbd className="font-sans">↓</kbd> to move
              </span>
              <span>
                <kbd className="font-sans">↵</kbd> to open
              </span>
              <span className="ml-auto" aria-live="polite">
                {flat.length} {flat.length === 1 ? "result" : "results"}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
