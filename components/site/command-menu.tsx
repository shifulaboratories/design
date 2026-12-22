"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Box, CornerDownLeft, FileText, LayoutTemplate, Palette, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type SearchItem = {
  kind: "component" | "example" | "theme" | "page";
  label: string;
  hint: string;
  href: string;
  /** Extra words that should match: tags, category, description. */
  keywords: string;
};

const KIND: Record<SearchItem["kind"], { title: string; icon: React.ComponentType<{ className?: string }> }> = {
  component: { title: "Components", icon: Box },
  example: { title: "Examples", icon: LayoutTemplate },
  theme: { title: "Themes", icon: Palette },
  page: { title: "Pages", icon: FileText },
};
const ORDER: SearchItem["kind"][] = ["component", "example", "theme", "page"];

/** Ranks an item for a query: label prefix > label word > label substring > keywords. 0 = no match. */
function score(item: SearchItem, terms: string[]) {
  let total = 0;
  const label = item.label.toLowerCase();
  const words = item.keywords.toLowerCase();
  for (const t of terms) {
    if (label.startsWith(t)) total += 8;
    else if (label.includes(` ${t}`) || label.includes(`-${t}`)) total += 6;
    else if (label.includes(t)) total += 4;
    else if (words.includes(t)) total += 1;
    else return 0;
  }
  return total;
}

/**
 * ⌘K / Ctrl+K (or "/") search across components, examples and themes.
 * The index (/search.json) is fetched once, on hover, focus or first open.
 */
export function CommandMenu() {
  const [items, setItems] = React.useState<SearchItem[]>([]);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const requested = React.useRef(false);
  const load = React.useCallback(async () => {
    if (requested.current) return;
    requested.current = true;
    setStatus("loading");
    try {
      const res = await fetch("/search.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setItems(await res.json());
      setStatus("ready");
    } catch {
      requested.current = false; // let the next open try again
      setStatus("error");
    }
  }, []);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const returnFocus = React.useRef<HTMLElement | null>(null);
  const [mac, setMac] = React.useState(true);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- platform is only known in the browser
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        returnFocus.current = document.activeElement as HTMLElement | null;
        void load();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [load]);

  React.useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      returnFocus.current?.focus?.();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = React.useMemo(() => {
    if (!terms.length) {
      // Empty query: a short tour of each kind.
      return ORDER.flatMap((k) => items.filter((i) => i.kind === k).slice(0, k === "component" ? 6 : 4));
    }
    return items
      .map((item) => ({ item, s: score(item, terms) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s || ORDER.indexOf(a.item.kind) - ORDER.indexOf(b.item.kind))
      .slice(0, 40)
      .map((r) => r.item);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- terms derives from query
  }, [items, query]);

  const groups = ORDER.map((k) => ({ kind: k, items: results.filter((r) => r.kind === k) })).filter((g) => g.items.length);
  const flat = groups.flatMap((g) => g.items);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  const go = (item: SearchItem | undefined) => {
    if (!item) return;
    close();
    const url = new URL(item.href, window.location.origin);
    if (url.pathname === window.location.pathname) {
      // Same page with new filters: update the URL and let the page re-read it.
      window.history.pushState(null, "", item.href);
      window.dispatchEvent(new PopStateEvent("popstate"));
    } else {
      router.push(item.href);
    }
  };

  React.useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <>
      <button
        type="button"
        onPointerEnter={load}
        onFocus={load}
        onClick={() => {
          void load();
          returnFocus.current = document.activeElement as HTMLElement | null;
          setOpen(true);
        }}
        className="label flex h-8 items-center gap-2 border border-border px-2.5 text-muted transition-colors hover:border-muted hover:text-foreground focus-visible:outline focus-visible:outline-accent"
        aria-keyshortcuts="Meta+K Control+K"
      >
        <Search className="size-3.5" />
        <span className="sr-only xl:not-sr-only">Search</span>
        <kbd aria-hidden className="hidden whitespace-nowrap text-xs text-muted sm:inline">{mac ? "⌘K" : "Ctrl K"}</kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search the library"
            className="flex max-h-[70vh] w-full max-w-xl flex-col border border-border bg-background shadow-2xl"
            onMouseDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                close();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, flat.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(flat[active]);
              } else if (e.key === "Tab") {
                e.preventDefault(); // keep focus in the dialog
              }
            }}
          >
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="size-4 text-muted" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder="Search components and examples…"
                className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
                role="combobox"
                aria-expanded="true"
                aria-controls="sd-command-list"
                aria-activedescendant={flat[active] ? `sd-cmd-${active}` : undefined}
                aria-autocomplete="list"
              />
              <kbd className="label text-muted">Esc</kbd>
            </div>
            <ul ref={listRef} id="sd-command-list" role="listbox" aria-label="Results" className="flex-1 overflow-y-auto p-2">
              {groups.map((g) => {
                const Icon = KIND[g.kind].icon;
                return (
                  <li key={g.kind} role="presentation">
                    <p className="label px-2 pt-3 pb-1.5 text-muted" aria-hidden>
                      {KIND[g.kind].title}
                    </p>
                    <ul role="group" aria-label={KIND[g.kind].title}>
                      {g.items.map((item) => {
                        const i = flat.indexOf(item);
                        return (
                          <li
                            key={`${item.kind}-${item.href}`}
                            id={`sd-cmd-${i}`}
                            data-index={i}
                            role="option"
                            aria-selected={i === active}
                            onMouseMove={() => setActive(i)}
                            onClick={() => go(item)}
                            className={cn(
                              "flex cursor-pointer items-center gap-3 px-2 py-2 text-sm",
                              i === active ? "bg-surface text-foreground" : "text-muted",
                            )}
                          >
                            <Icon className="size-3.5 shrink-0" />
                            <span className={cn("truncate", i === active && "text-foreground")}>{item.label}</span>
                            <span className="ml-auto truncate pl-3 text-xs text-muted">{item.hint}</span>
                            {i === active && <CornerDownLeft className="size-3 shrink-0 text-accent" aria-hidden />}
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })}
              {!flat.length && (
                <li className="px-3 py-8 text-center text-sm text-muted">
                  {status === "loading" ? "Loading…" : status === "error" ? "Search didn’t load. Close it and try again." : `No matches for “${query}”.`}
                </li>
              )}
            </ul>
            <div className="label flex gap-4 border-t border-border px-4 py-2 text-muted">
              <span>↑↓ to move</span>
              <span>↵ to open</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
