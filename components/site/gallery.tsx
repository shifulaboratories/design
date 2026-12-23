"use client";

import * as React from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { featuredThemes } from "@/lib/themes";
import { installCommand } from "@/lib/links";
import { search, type Searchable } from "@/lib/search";
import { filterTags, tagGroups, tagLabel } from "@/lib/tags";
import { AgentConnect } from "./agent-connect";
import { PreviewsToggle } from "./clip";
import { ComponentCard, useThumbTheme } from "./component-card";
import { CopyButton } from "./copy-button";
import { useKit } from "./kit";
import { ThemePicker, usePreviewTheme } from "./preview-theme";

export type GalleryItem = Searchable & {
  name: string;
  category: string;
  /** Whether it has a moving preview. */
  clip: boolean;
};

type Category = { slug: string; title: string };
type Filters = { q: string; cat: string; tags: string[] };
const NONE: Filters = { q: "", cat: "all", tags: [] };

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

/** Reads ?q, ?category and ?tag=3d,scroll. Older links used a #category hash, or ?tag with any search word. */
function readFilters(categories: Category[]): Filters {
  const p = new URLSearchParams(window.location.search);
  const raw = p.get("category") ?? window.location.hash.slice(1);
  const slug = OLD_CATEGORIES[raw] ?? raw;
  const tags = (p.get("tag") ?? "").toLowerCase().split(",").filter(Boolean);
  return {
    q: [p.get("q") ?? "", ...tags.filter((t) => !filterTags.includes(t))].join(" ").trim(),
    tags: tags.filter((t) => filterTags.includes(t)),
    cat: slug === SAVED || categories.some((c) => c.slug === slug) ? slug : ALL,
  };
}

/** The component gallery: search, categories, tags, a theme picker and a grid of previews. */
export function Gallery({ items, categories }: { items: GalleryItem[]; categories: Category[] }) {
  const [{ q, cat, tags }, setFilters] = React.useState<Filters>(NONE);
  const [tagsOpen, setTagsOpen] = React.useState(false);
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
    const next = { q, cat, tags, ...patch };
    setFilters(next);
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.cat !== ALL) p.set("category", next.cat);
    if (next.tags.length) p.set("tag", next.tags.join(","));
    const qs = p.toString().replaceAll("%2C", ",");
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  };

  const matches = React.useMemo(() => search(items, q), [items, q]);
  const inCategory = matches.filter((i) => cat === ALL || (cat === SAVED ? kit.favorites.includes(i.name) : i.category === cat));
  const visible = inCategory.filter((i) => tags.every((t) => i.tags.includes(t)));
  const toggleTag = (tag: string) => update({ tags: tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag] });
  /** How many components picking this tag as well would leave. */
  const countWith = (tag: string) => visible.reduce((n, i) => n + (i.tags.includes(tag) ? 1 : 0), 0);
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
        <button
          type="button"
          aria-expanded={tagsOpen}
          aria-controls="gallery-tags"
          onClick={() => setTagsOpen(!tagsOpen)}
          className="flex h-11 items-center justify-center gap-2 border border-border text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:hidden"
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          {tagsOpen ? "Hide tags" : "Filter by tag"}
          {tags.length > 0 && ` (${tags.length})`}
        </button>
        <div id="gallery-tags" className={cn("flex-col gap-4 border-y border-border py-5 md:flex md:gap-2", tagsOpen ? "flex" : "hidden")}>
          {tagGroups.map((group) => (
            <div key={group.slug} role="group" aria-labelledby={`tags-${group.slug}`} className="flex flex-col gap-1 md:flex-row md:items-baseline">
              <span id={`tags-${group.slug}`} className="shrink-0 text-sm font-medium md:w-28">
                {group.title}
              </span>
              <div className="flex flex-wrap gap-x-4">
                {group.tags.map((tag) => {
                  const on = tags.includes(tag);
                  const count = countWith(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={on}
                      disabled={!on && count === 0}
                      onClick={() => toggleTag(tag)}
                      className={cn(
                        "flex items-center gap-1 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40",
                        on ? "text-accent" : "text-muted enabled:hover:text-foreground",
                      )}
                    >
                      {tagLabel(tag)}
                      {on && <X aria-hidden className="size-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <h2 className="sr-only">Results</h2>
      <div className="-mt-3 flex min-h-6 items-center justify-between gap-4 text-sm text-muted">
        <p aria-live="polite">
          {visible.length} {visible.length === 1 ? "component" : "components"}
          {(q || tags.length > 0 || cat !== ALL) && (
            <button
              type="button"
              onClick={() => update(NONE)}
              className="ml-4 text-foreground underline underline-offset-4 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Clear filters
            </button>
          )}
        </p>
        <PreviewsToggle />
      </div>
      {visible.length ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-10 lg:grid-cols-3">
          {visible.map((item, i) => (
            <ComponentCard key={item.name} name={item.name} title={item.title} clip={item.clip} eager={i < 6} />
          ))}
        </div>
      ) : cat === SAVED && !kit.favorites.length ? (
        <p className="py-12 text-muted">{ready ? "Nothing saved yet. Tap the heart on any component to keep it here." : ""}</p>
      ) : (
        <p className="py-12 text-muted">No matches. Try fewer tags or another word.</p>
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
