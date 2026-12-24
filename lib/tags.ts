import type { RegistryEntry } from "@/registry";

/**
 * The tags the gallery filters by. Every component starts its `tags` with some of these, then adds
 * free search words. Keep the list short: a filter is only useful when people can guess what it holds.
 */
export const tagGroups = [
  {
    slug: "kind",
    title: "Kind",
    tags: ["text", "button", "form", "navigation", "card", "gallery", "hero", "background", "chart", "table", "timeline", "loader", "success", "dialog", "ai"],
  },
  { slug: "moves", title: "Moves with", tags: ["autoplay", "hover", "cursor", "drag", "scroll", "click", "typing"] },
  {
    slug: "look",
    title: "Look",
    tags: ["3d", "glass", "liquid", "metal", "glow", "particles", "physics", "retro", "space", "nature", "paper", "playful"],
  },
] as const;

export const filterTags: string[] = tagGroups.flatMap((g) => [...g.tags]);

const LABELS: Record<string, string> = { "3d": "3D", ai: "AI", autoplay: "By itself" };
export const tagLabel = (tag: string) => LABELS[tag] ?? tag[0].toUpperCase() + tag.slice(1);

/** The component's filter tags, without its free search words. */
export const filterTagsOf = (entry: Pick<RegistryEntry, "tags">) => (entry.tags ?? []).filter((t) => filterTags.includes(t));
