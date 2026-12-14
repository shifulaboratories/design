"use client";

import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { FavoriteButton, useKit } from "./kit";
import { LazyMount } from "./lazy-mount";
import { PreviewScope } from "./preview-theme";

export type GalleryItem = {
  name: string;
  title: string;
  description: string;
  category: string;
  layout: "center" | "full";
};

/** Filterable grid of live, theme-aware thumbnails. Thumbnails are passed in pre-rendered. */
export function Gallery({
  items,
  categories,
  thumbs,
}: {
  items: GalleryItem[];
  categories: { slug: string; title: string; description: string }[];
  thumbs: Record<string, React.ReactNode>;
}) {
  const [query, setQuery] = React.useState("");
  const [cat, setCat] = React.useState<string>("all");
  const { kit, ready } = useKit();
  const q = query.trim().toLowerCase();
  const saved = cat === "saved";
  const visible = items.filter(
    (i) =>
      (cat === "all" || saved || i.category === cat) &&
      (!saved || kit.favorites.includes(i.name)) &&
      (!q || i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)),
  );

  // The first row is on screen at load, so it renders on the server; the rest mount as they scroll in.
  const eager = new Set(visible.slice(0, 3).map((i) => i.name));

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex h-10 flex-1 items-center gap-3 border border-border px-3 focus-within:border-foreground">
          <Search className="size-4 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components…"
            className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
          />
        </label>
        <div className="flex flex-wrap gap-1">
          {[{ slug: "all", title: "All" }, ...categories, { slug: "saved", title: `Saved${ready && kit.favorites.length ? ` ${kit.favorites.length}` : ""}` }].map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCat(c.slug)}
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
                    className="group relative flex flex-col border border-border transition-colors hover:border-foreground"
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
                              : { zoom: item.category === "blocks" || item.category === "dashboard" ? 0.6 : 0.8 }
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
          <p className="text-sm text-muted">Nothing matches “{query}”.</p>
        ))}
    </div>
  );
}
