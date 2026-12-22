import type { SearchItem } from "@/components/site/command-menu";
import { categories, registry } from "@/registry";
import { examples } from "./examples";
import { themes } from "./themes";

/** Everything ⌘K can find. Built at render time on the server; no fetch on the client. */
export function buildSearchIndex(): SearchItem[] {
  const catTitle = (slug: string) => categories.find((c) => c.slug === slug)?.title ?? slug;
  const tagCounts = new Map<string, number>();
  for (const e of registry) for (const t of e.tags ?? []) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);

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
    ...themes.map((t) => ({
      kind: "theme" as const,
      label: t.name,
      hint: t.tagline,
      href: `/themes#${t.slug}`,
      keywords: [t.slug, t.mode, t.description].join(" "),
    })),
    ...[...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({
        kind: "tag" as const,
        label: `#${tag}`,
        hint: `${count} component${count === 1 ? "" : "s"}`,
        href: `/components?tag=${encodeURIComponent(tag)}`,
        keywords: tag,
      })),
    ...[
      { label: "All components", href: "/components", keywords: "browse gallery grid" },
      { label: "Saved components", href: "/components?category=saved", keywords: "favorites favourites hearts kit" },
      { label: "Examples", href: "/examples", keywords: "pages screens templates starter kits recipes showcase" },
      { label: "Themes", href: "/themes", keywords: "tokens colours colors" },
      { label: "Docs", href: "/docs", keywords: "install setup cli tailwind" },
      { label: "Your kit and agent setup", href: "/kit", keywords: "mcp agent claude cursor setup key" },
    ].map((p) => ({ kind: "page" as const, hint: "", ...p })),
  ];
}
