import type { Metadata } from "next";
import { Gallery } from "@/components/site/gallery";
import { PageHeader } from "@/components/site/page-header";
import { categories, registry } from "@/registry";
import { demos } from "@/registry/demos";
import { themes } from "@/lib/themes";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/components");

export default function ComponentsPage() {
  const thumbs = Object.fromEntries(
    registry.map((e) => {
      const Demo = demos[e.name];
      return [e.name, <Demo key={e.name} />];
    }),
  );
  return (
    <>
      <PageSchema path="/components" />
      <PageHeader
        eyebrow={`${registry.length} components`}
        title="Every part, live in your theme."
        description="Primitives, product blocks, agent UI and full marketing sections. Switch the preview theme at the top right to see each one restyle, or press ⌘K to jump anywhere. Click through for the source, a playground and one-click copy."
      />
      <div className="mx-auto max-w-7xl px-5 py-12">
        <Gallery
          items={registry.map((e) => ({
            name: e.name,
            title: e.title,
            description: e.description,
            category: e.category,
            layout: e.layout ?? "center",
            tags: e.tags ?? [],
            theme: e.theme,
          }))}
          themes={themes.map((t) => ({ slug: t.slug, name: t.name }))}
          categories={categories}
          thumbs={thumbs}
        />
      </div>
    </>
  );
}
