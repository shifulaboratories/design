"use client";
/**
 * CommandSearch: an inline command palette panel with grouped results, keyboard
 * shortcuts and a footer of key hints. Typing filters rows; ArrowUp/ArrowDown move the
 * active row; Enter calls `onSelect`.
 *
 * Use when: a product UI or landing page needs a ⌘K-style quick search or a picture of one (it renders inline, not as a modal).
 *
 * Usage:
 *   <CommandSearch
 *     groups={[{ label: "Patients", items: [{ id: "p1", title: "Rosa Delgado", meta: "Referral · Cardiology" }] }]}
 *     onSelect={(item) => console.log(item.id)}
 *   />
 */
import * as React from "react";
import { ArrowRight, CornerDownLeft, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type CommandItem = {
  id: string;
  title: string;
  meta?: string;
  /** Small icon shown in a tinted tile. */
  icon?: React.ReactNode;
  /** Keyboard shortcut keys, like ["⌘", "N"]. Shows an arrow when absent. */
  shortcut?: string[];
  /** Extra words that should match when searching. */
  keywords?: string;
};

export type CommandGroup = { label: string; items: CommandItem[] };

export type CommandSearchProps = {
  groups: CommandGroup[];
  placeholder?: string;
  /** Key hint shown at the right of the input. */
  hint?: string;
  defaultQuery?: string;
  onSelect?: (item: CommandItem) => void;
  className?: string;
};

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-surface px-1 font-mono text-[10px] font-medium text-muted shadow-[0_1px_0_var(--color-border)]">
      {children}
    </kbd>
  );
}

export function CommandSearch({
  groups,
  placeholder = "Search or jump to…",
  hint = "⌘K",
  defaultQuery = "",
  onSelect,
  className,
}: CommandSearchProps) {
  const [query, setQuery] = React.useState(defaultQuery);
  const [active, setActive] = React.useState(0);
  const listId = React.useId();

  const q = query.trim().toLowerCase();
  const filtered = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => !q || `${i.title} ${i.meta ?? ""} ${i.keywords ?? ""} ${g.label}`.toLowerCase().includes(q)),
    }))
    .filter((g) => g.items.length > 0);
  const flat = filtered.flatMap((g) => g.items);
  const activeIndex = Math.min(active, Math.max(flat.length - 1, 0));
  const activeItem = flat[activeIndex];

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!flat.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIndex + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((activeIndex - 1 + flat.length) % flat.length);
    } else if (e.key === "Enter" && activeItem) {
      e.preventDefault();
      onSelect?.(activeItem);
    }
  }

  const offsets = filtered.map((_, gi) => filtered.slice(0, gi).reduce((sum, g) => sum + g.items.length, 0));
  return (
    <div className={cn("w-full max-w-xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}>
      <div className="overflow-hidden rounded-ui border border-border bg-surface shadow-ui transition-shadow focus-within:ring-2 focus-within:ring-accent/25">
        <div className="flex items-center gap-2.5 border-b border-border px-3.5">
          <Search className="size-4 shrink-0 text-muted" aria-hidden />
          <input
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeItem ? `${listId}-${activeItem.id}` : undefined}
            aria-label="Search commands"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className="h-12 min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted"
          />
          {hint && <Kbd>{hint}</Kbd>}
        </div>

        <div id={listId} role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-1.5">
          {flat.length === 0 && <p className="px-3 py-8 text-center text-[13px] text-muted">No results for &ldquo;{query}&rdquo;</p>}
          {filtered.map((g, gi) => (
            <div key={g.label} role="group" aria-label={g.label} className="pb-1">
              <p className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-muted">{g.label}</p>
              {g.items.map((item, ii) => {
                const index = offsets[gi] + ii;
                const isActive = index === activeIndex;
                return (
                  <div
                    key={item.id}
                    id={`${listId}-${item.id}`}
                    role="option"
                    aria-selected={isActive}
                    onMouseMove={() => setActive(index)}
                    onClick={() => onSelect?.(item)}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-control px-2.5 py-2",
                      isActive ? "bg-surface-2" : "hover:bg-surface-2/60",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-md [&_svg]:size-3.5",
                        isActive ? "bg-primary text-primary-foreground" : "bg-accent/10 text-accent",
                      )}
                      aria-hidden
                    >
                      {item.icon ?? <ArrowRight />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px]">
                      <span className="font-medium">{item.title}</span>
                      {item.meta && <span className="ml-2 text-muted">{item.meta}</span>}
                    </span>
                    {item.shortcut ? (
                      <span className="hidden shrink-0 items-center gap-1 sm:flex">
                        {item.shortcut.map((k) => (
                          <Kbd key={k}>{k}</Kbd>
                        ))}
                      </span>
                    ) : (
                      <ArrowRight className={cn("size-3.5 shrink-0 text-muted", !isActive && "opacity-0")} aria-hidden />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-surface-2/50 px-3.5 py-2 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> to move
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>
              <CornerDownLeft className="size-3" aria-hidden />
              <span className="sr-only">Enter</span>
            </Kbd>
            to open
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>esc</Kbd> to close
          </span>
          <span className="ml-auto tabular-nums">{flat.length} results</span>
        </div>
      </div>
    </div>
  );
}
