import type { SearchItem } from "@/components/site/command-menu";
import { categories, registry } from "@/registry";
import { examples } from "./examples";
import { featuredThemes } from "./themes";

/** Everything ⌘K can find. Built at render time on the server; no fetch on the client. */
export function buildSearchIndex(): SearchItem[] {
  const catTitle = (slug: string) => categories.find((c) => c.slug === slug)?.title ?? slug;

  return [
    ...registry.map((e) => ({
      kind: "component" as const,
      label: e.title,
      hint: catTitle(e.category),
      href: `/components/${e.name}`,
      keywords: [e.name, e.category, e.description, e.useWhen ?? "", ...(e.tags ?? []), e.theme ?? ""].join(" "),
    })),
    ...examples.map((x) => ({
      kind: "example" as const,
      label: x.title,
      hint: `${x.components.length} parts`,
      href: `/examples/${x.slug}`,
      keywords: [x.slug, x.description, ...x.tags, ...x.components].join(" "),
    })),
    ...featuredThemes.map((t) => ({
      kind: "theme" as const,
      label: t.name,
      hint: t.tagline,
      href: `/components?theme=${t.slug}`,
      keywords: [t.slug, t.mode, t.description].join(" "),
    })),
    ...[
      { label: "All components", href: "/components", keywords: "browse gallery grid" },
      { label: "Saved components", href: "/components?category=saved", keywords: "favorites favourites hearts kit mcp agent claude cursor setup key" },
      { label: "Examples", href: "/examples", keywords: "pages screens templates starter kits recipes showcase" },
      { label: "Docs", href: "/docs", keywords: "install setup cli tailwind" },
    ].map((p) => ({ kind: "page" as const, hint: "", ...p })),
  ];
}
