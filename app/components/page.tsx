import type { Metadata } from "next";
import { Gallery } from "@/components/site/gallery";
import { categories, registry, type RegistryEntry } from "@/registry";
import { clipNames } from "@/lib/clips";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/components");

/** What the full gallery opens on, so the first screen shows the range. Everything else follows, motion first. */
const OPENING = [
  "burn-away", "retro-tv", "squish-button",
  "jelly-pile", "liquid-metal", "agent-cursors",
  "yarn-to-jumper", "pull-cord", "keyboard-3d",
];

export default function ComponentsPage() {
  const clips = clipNames();
  const rank = (e: RegistryEntry) => {
    const opening = OPENING.indexOf(e.name);
    return opening >= 0 ? opening : e.category === "motion" ? OPENING.length : OPENING.length + 1;
  };
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 md:py-16">
      <PageSchema path="/components" />
      <h1 className="display mb-8 text-4xl md:text-5xl">Components</h1>
      <Gallery
        items={[...registry]
          .sort((a, b) => rank(a) - rank(b))
          .map((e) => ({
            name: e.name,
            title: e.title,
            category: e.category,
            tags: e.tags ?? [],
            text: [categories.find((c) => c.slug === e.category)?.title, e.description, e.useWhen].join(" ").toLowerCase(),
            clip: clips.has(e.name),
          }))}
        categories={categories.map(({ slug, title }) => ({ slug, title }))}
      />
    </div>
  );
}
