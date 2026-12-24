import type { SearchItem } from "@/components/site/command-menu";
import { categories, registry } from "@/registry";
import { examples } from "./examples";
import { filterTags, tagLabel } from "./tags";
import { featuredThemes } from "./themes";

/** Everything ⌘K can find. Served as /search.json. */
export function buildSearchIndex(): SearchItem[] {
  const catTitle = (slug: string) => categories.find((c) => c.slug === slug)?.title ?? slug;

  return [
    ...registry.map((e) => ({
      kind: "component" as const,
      title: e.title,
      hint: catTitle(e.category),
      href: `/components/${e.name}`,
      tags: e.tags ?? [],
      text: [e.name, e.category, e.description, e.useWhen, e.theme].join(" ").toLowerCase(),
    })),
    ...filterTags.map((tag) => ({
      kind: "tag" as const,
      title: tagLabel(tag),
      hint: `${registry.filter((e) => e.tags?.includes(tag)).length} components`,
      href: `/components?tag=${tag}`,
      tags: [tag],
      text: "",
    })),
    ...examples.map((x) => ({
      kind: "example" as const,
      title: x.title,
      hint: `${x.components.length} parts`,
      href: `/examples/${x.slug}`,
      tags: x.tags.map((t) => t.toLowerCase()),
      text: [x.slug, x.description, ...x.components].join(" ").toLowerCase(),
    })),
    ...featuredThemes.map((t) => ({
      kind: "theme" as const,
      title: t.name,
      hint: t.tagline,
      href: `/components?theme=${t.slug}`,
      tags: [t.slug, t.mode],
      text: t.description.toLowerCase(),
    })),
    ...[
      { title: "All components", href: "/components", tags: ["browse", "gallery", "grid"] },
      { title: "Saved components", href: "/components?category=saved", tags: ["favorites", "favourites", "hearts", "kit", "mcp", "agent", "claude", "cursor", "setup", "key"] },
      { title: "Examples", href: "/examples", tags: ["pages", "screens", "templates", "starter", "kits", "recipes", "showcase"] },
      { title: "Docs", href: "/docs", tags: ["install", "setup", "cli", "tailwind"] },
      { title: "Resources", href: "/resources", tags: ["guides", "reading", "essays", "taste", "guidelines", "apple", "links"] },
      { title: "Design Library for your business", href: "/library", tags: ["company", "business", "private", "self-host", "own library", "team", "brand", "white label", "mcp", "github", "template"] },
    ].map((p) => ({ kind: "page" as const, hint: "", text: "", ...p })),
  ];
}
