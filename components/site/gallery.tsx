"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { featuredThemes } from "@/lib/themes";
import { installCommand } from "@/lib/links";
import { AgentConnect } from "./agent-connect";
import { ComponentCard, useThumbTheme } from "./component-card";
import { CopyButton } from "./copy-button";
import { useKit } from "./kit";
import { ThemePicker, usePreviewTheme } from "./preview-theme";

export type GalleryItem = {
  name: string;
  title: string;
  category: string;
  /** Lowercase words search looks through besides the title. */
  keywords: string;
};

type Category = { slug: string; title: string };
type Filters = { q: string; cat: string };

const ALL = "all";
const SAVED = "saved";

/** Category slugs from before the library had six, so old links still land in the right place. */
const OLD_CATEGORIES: Record<string, string> = {
  primitives: "basics",
  forms: "basics",
  blocks: "data",
  dashboard: "data",
  agent: "ai",
  automation: "crm",
  ops: "crm",
};

/** Reads ?q and ?category. Older links used ?tag or a #category hash. */
function readFilters(categories: Category[]): Filters {
  const p = new URLSearchParams(window.location.search);
  const raw = p.get("category") ?? window.location.hash.slice(1);
  const slug = OLD_CATEGORIES[raw] ?? raw;
  return {
    q: p.get("q") ?? p.get("tag") ?? "",
    cat: slug === SAVED || categories.some((c) => c.slug === slug) ? slug : ALL,
  };
}

/** The component gallery: search, categories, a theme picker and a grid of static thumbnails. */
export function Gallery({ items, categories }: { items: GalleryItem[]; categories: Category[] }) {
  const [{ q, cat }, setFilters] = React.useState<Filters>({ q: "", cat: ALL });
  const { kit, ready } = useKit();
  const { setTheme } = usePreviewTheme();
  const theme = useThumbTheme();

  // Follow the URL on load and on back/forward, so a filtered view can be linked to.
  React.useEffect(() => {
    const read = () => {
      setFilters(readFilters(categories));
      const linked = new URLSearchParams(window.location.search).get("theme");
      if (featuredThemes.some((t) => t.slug === linked)) setTheme(linked!);
    };
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("hashchange", read);
    };
  }, [categories, setTheme]);

  const update = (patch: Partial<Filters>) => {
    const next = { q, cat, ...patch };
    setFilters(next);
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.cat !== ALL) p.set("category", next.cat);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  };

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = items.filter(
    (i) =>
      (cat === ALL || (cat === SAVED ? kit.favorites.includes(i.name) : i.category === cat)) &&
      terms.every((t) => i.title.toLowerCase().includes(t) || i.keywords.includes(t)),
  );
  const chips = [{ slug: ALL, title: "All" }, ...categories, { slug: SAVED, title: "Saved" }];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <label className="flex h-11 shrink-0 items-center gap-3 border border-border px-4 focus-within:border-foreground md:flex-1">
            <Search aria-hidden className="size-4 text-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="Search components"
              aria-label="Search components"
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
            />
          </label>
          <div className="flex items-center gap-3">
            <ThemePicker value={theme} className="h-11 px-3" />
            <CopyButton label="Copy theme" value={installCommand([`theme-${theme.slug}`])} className="h-11 whitespace-nowrap" />
          </div>
        </div>
        <div role="group" aria-label="Category" className="flex flex-wrap gap-x-6 gap-y-1">
          {chips.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => update({ cat: c.slug })}
              aria-pressed={cat === c.slug}
              className={cn(
                "border-b py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                cat === c.slug ? "border-foreground text-foreground" : "border-transparent text-muted hover:text-foreground",
              )}
            >
              {c.title}
            </button>
          ))}
        </div>
      </div>

      <h2 className="sr-only">Results</h2>
      <p className="sr-only" aria-live="polite">
        {visible.length} components
      </p>
      {visible.length ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-10 lg:grid-cols-3">
          {visible.map((item, i) => (
            <ComponentCard key={item.name} name={item.name} title={item.title} eager={i < 6} />
          ))}
        </div>
      ) : cat === SAVED && !kit.favorites.length ? (
        <p className="py-12 text-muted">{ready ? "Nothing saved yet. Tap the heart on any component to keep it here." : ""}</p>
      ) : (
        <p className="py-12 text-muted">
          No matches.{" "}
          <button type="button" onClick={() => update({ q: "", cat: ALL })} className="text-foreground underline underline-offset-4 hover:text-accent">
            Show all
          </button>
        </p>
      )}

      {cat === SAVED && (
        <details className="group border-t border-border">
          <summary className="cursor-pointer py-5 text-sm font-medium hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            Use your saved components with an AI agent
          </summary>
          <AgentConnect />
        </details>
      )}
    </div>
  );
}
