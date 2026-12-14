/**
 * ShortcutList: keyboard shortcut hints. `Kbd` draws one key cap; `ShortcutList` groups actions with their key combos, and can filter as you type.
 *
 * Use when: a tool is keyboard-first and needs a shortcuts sheet, a help panel, or key hints next to menu items and buttons.
 *
 * Usage:
 * ```tsx
 * <Button>Create issue <Kbd>C</Kbd></Button>
 * <ShortcutList groups={[{ title: "Navigation", items: [{ label: "Go to inbox", keys: ["G", "I"], sequence: true }, { label: "Search", keys: ["⌘", "K"] }] }]} />
 * ```
 */
"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[4px] border border-border bg-surface-2 px-1 font-mono text-[10px] font-medium leading-none text-muted shadow-[inset_0_-1px_0_var(--border)]",
        className,
      )}
      {...props}
    />
  );
}

/** Renders ["⌘","K"] as two caps, or ["G","I"] with "then" between them when `sequence` is set. */
export function KeyCombo({ keys, sequence, className }: { keys: string[]; sequence?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {keys.map((k, i) => (
        <React.Fragment key={`${k}-${i}`}>
          {sequence && i > 0 && <span className="text-[10px] text-muted">then</span>}
          <Kbd>{k}</Kbd>
        </React.Fragment>
      ))}
    </span>
  );
}

export type Shortcut = { label: string; keys: string[]; sequence?: boolean };
export type ShortcutGroup = { title: string; items: Shortcut[] };

export function ShortcutList({
  groups,
  title = "Keyboard shortcuts",
  searchable = true,
  className,
}: {
  groups: ShortcutGroup[];
  title?: string;
  searchable?: boolean;
  className?: string;
}) {
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const shown = groups
    .map((g) => ({ ...g, items: g.items.filter((s) => !q || s.label.toLowerCase().includes(q)) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className={cn("flex flex-col overflow-hidden rounded-ui border border-border bg-surface text-sm shadow-ui", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2.5">
        <p className="font-medium">{title}</p>
        <KeyCombo keys={["?"]} />
      </div>
      {searchable && (
        <label className="flex h-9 items-center gap-2 border-b border-border px-3 text-muted">
          <Search className="size-3.5" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter shortcuts"
            className="h-full flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted"
          />
        </label>
      )}
      <div className="flex flex-col py-1">
        {shown.map((g) => (
          <div key={g.title} className="flex flex-col py-1">
            <p className="label px-3 pb-1 pt-1.5 text-muted">{g.title}</p>
            {g.items.map((s) => (
              <div key={s.label} className="flex h-8 items-center justify-between gap-4 px-3 hover:bg-surface-2">
                <span className="truncate text-[13px]">{s.label}</span>
                <KeyCombo keys={s.keys} sequence={s.sequence} />
              </div>
            ))}
          </div>
        ))}
        {shown.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">No shortcut matches “{query}”.</p>}
      </div>
    </div>
  );
}
