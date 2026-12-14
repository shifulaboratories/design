"use client";

import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FavoriteButton, useKit } from "./kit";
import { LazyMount } from "./lazy-mount";
import { PreviewScope, usePreviewTheme } from "./preview-theme";

export type GalleryItem = {
  name: string;
  title: string;
  description: string;
  category: string;
  layout: "center" | "full";
  tags: string[];
  /** Theme it was designed in; undefined means the original Soft set. */
  theme?: string;
};

type Filters = { q: string; cat: string; theme: string; tag: string };
const EMPTY: Filters = { q: "", cat: "all", theme: "all", tag: "" };
const PARAM: Record<keyof Filters, string> = { q: "q", cat: "category", theme: "theme", tag: "tag" };

/**
 * Filterable grid of live, theme-aware thumbnails. Thumbnails are passed in
 * pre-rendered. Filters (search, category, designed-for theme, tag, saved)
 * live in the URL so a filtered view can be shared and ⌘K can link to one.
 */
export function Gallery({
  items,
  categories,
  thumbs,
  themes,
}: {
  items: GalleryItem[];
  categories: { slug: string; title: string; description: string }[];
  thumbs: Record<string, React.ReactNode>;
  themes: { slug: string; name: string }[];
}) {
  const [f, setF] = React.useState<Filters>(EMPTY);
  const { kit, ready } = useKit();
  const { setTheme } = usePreviewTheme();

  // Read filters from the URL on load and on back/forward.
  React.useEffect(() => {
    const read = () => {
      const p = new URLSearchParams(window.location.search);
      setF({
        q: p.get(PARAM.q) ?? "",
        cat: p.get(PARAM.cat) ?? "all",
        theme: p.get(PARAM.theme) ?? "all",
        tag: p.get(PARAM.tag) ?? "",
      });
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const update = (patch: Partial<Filters>) => {
    const next = { ...f, ...patch };
    setF(next);
    const p = new URLSearchParams();
    for (const key of Object.keys(PARAM) as (keyof Filters)[]) {
      if (next[key] && next[key] !== EMPTY[key]) p.set(PARAM[key], next[key]);
    }
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  };

  const query = f.q;
  const cat = f.cat;
  const q = query.trim().toLowerCase();
  const saved = cat === "saved";
  const visible = items.filter(
    (i) =>
      (cat === "all" || saved || i.category === cat) &&
      (!saved || kit.favorites.includes(i.name)) &&
      (f.theme === "all" || (i.theme ?? "general") === f.theme) &&
      (!f.tag || i.tags.includes(f.tag)) &&
      (!q ||
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.tags.some((t) => t.includes(q))),
  );
  const designedIn = [...new Set(items.map((i) => i.theme ?? "general"))];
  const themeOptions = [
    { slug: "all", name: "Any theme" },
    ...designedIn.map((slug) => ({
      slug,
      name: slug === "general" ? "Core set" : (themes.find((t) => t.slug === slug)?.name ?? slug),
    })),
  ];
  const filtered = f.q || f.tag || f.theme !== "all" || f.cat !== "all";

  // The first row is on screen at load, so it renders on the server; the rest mount as they scroll in.
  const eager = new Set(visible.slice(0, 3).map((i) => i.name));

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex h-10 flex-1 items-center gap-3 border border-border px-3 focus-within:border-foreground">
          <Search className="size-4 text-muted" />
          <input
            value={query}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search names, descriptions and tags…"
            aria-label="Search components"
            className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
          />
        </label>
        <div className="flex flex-wrap gap-1">
          {[{ slug: "all", title: "All" }, ...categories, { slug: "saved", title: `Saved${ready && kit.favorites.length ? ` ${kit.favorites.length}` : ""}` }].map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => update({ cat: c.slug })}
              aria-pressed={cat === c.slug}
              className={cn(
                "label h-10 border px-4 transition-colors",
                cat === c.slug ? "border-foreground text-foreground" : "border-border text-muted hover:text-foreground",
              )}
            >
              {c.title}
            </button>
          ))}
        </div>
      </div>
      <div className="-mt-6 flex flex-wrap items-center gap-2">
        <label htmlFor="gallery-theme" className="label text-muted">
          Designed in
        </label>
        <select
          id="gallery-theme"
          value={f.theme}
          onChange={(e) => {
            const theme = e.target.value;
            update({ theme });
            // Show the set in the theme it was made for.
            if (theme !== "all" && theme !== "general") setTheme(theme);
          }}
          className="label h-8 border border-border bg-background px-2 text-foreground hover:border-muted focus-visible:outline focus-visible:outline-accent"
        >
          {themeOptions.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
        {f.tag && (
          <button
            type="button"
            onClick={() => update({ tag: "" })}
            className="label inline-flex h-8 items-center gap-1.5 border border-foreground px-2.5 text-foreground"
            aria-label={`Remove tag filter ${f.tag}`}
          >
            #{f.tag} <X className="size-3" />
          </button>
        )}
        {filtered && (
          <button
            type="button"
            onClick={() => update(EMPTY)}
            className="label h-8 px-2 text-muted underline-offset-4 hover:text-foreground hover:underline"
          >
            Clear filters
          </button>
        )}
        <p className="label ml-auto text-muted" aria-live="polite">
          {visible.length} of {items.length}
        </p>
      </div>

      {categories
        .filter((c) => cat === "all" || saved || c.slug === cat)
        .map((c) => {
          const group = visible.filter((i) => i.category === c.slug);
          if (!group.length) return null;
          return (
            <section key={c.slug} id={c.slug} className="flex flex-col gap-5 scroll-mt-24">
              <div className="flex items-baseline justify-between border-b border-border pb-3">
                <h2 className="text-xl font-medium">{c.title}</h2>
                <p className="label text-muted">{group.length} items</p>
              </div>
              <div className={cn("grid gap-4 [&>*]:min-w-0", c.slug === "sections" ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")}>
                {group.map((item) => (
                  <div
                    key={item.name}
                    className="group relative flex flex-col border border-border transition-colors focus-within:border-foreground hover:border-foreground"
                  >
                    <PreviewScope
                      className={cn(
                        "pointer-events-none relative h-60 overflow-hidden border-b border-border",
                        item.layout === "center" && "flex items-center justify-center p-6",
                      )}
                    >
                      <LazyMount
                        eager={eager.has(item.name)}
                        className={cn(item.layout === "center" && "flex items-center justify-center")}
                      >
                        <div
                          className={cn(
                            item.layout === "full" ? "absolute inset-x-0 top-0 origin-top-left" : "flex w-full justify-center",
                          )}
                          style={
                            item.layout === "full"
                              ? { width: "200%", transform: "scale(0.5)" }
                              : { zoom: ["blocks", "dashboard", "crm"].includes(item.category) ? 0.6 : 0.8 }
                          }
                          inert
                        >
                          {thumbs[item.name]}
                        </div>
                      </LazyMount>
                    </PreviewScope>
                    <div className="flex items-start justify-between gap-4 p-4">
                      <div>
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="mt-1 text-xs text-muted">{item.description}</p>
                      </div>
                      <FavoriteButton name={item.name} label={item.title} />
                    </div>
                    <Link href={`/components/${item.name}`} className="absolute inset-0" aria-label={item.title} />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      {!visible.length &&
        (saved && !kit.favorites.length ? (
          <p className="text-sm text-muted">Nothing saved yet. Tap the heart on any component to add it to your kit.</p>
        ) : (
          <div className="flex flex-col items-start gap-3 border border-dashed border-border p-8">
            <p className="text-sm">Nothing matches those filters.</p>
            <button type="button" onClick={() => update(EMPTY)} className="label text-accent hover:underline">
              Clear filters
            </button>
          </div>
        ))}
    </div>
  );
}
