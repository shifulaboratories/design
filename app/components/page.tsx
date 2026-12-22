import type { Metadata } from "next";
import { Gallery } from "@/components/site/gallery";
import { categories, registry } from "@/registry";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/components");

export default function ComponentsPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 md:py-16">
      <PageSchema path="/components" />
      <h1 className="display mb-8 text-4xl md:text-5xl">Components</h1>
      <Gallery
        items={categories.flatMap((c) =>
          registry
            .filter((e) => e.category === c.slug)
            .map((e) => ({
              name: e.name,
              title: e.title,
              category: e.category,
              keywords: [e.name, c.title, e.description, ...(e.tags ?? [])].join(" ").toLowerCase(),
            })),
        )}
        categories={categories.map(({ slug, title }) => ({ slug, title }))}
      />
    </div>
  );
}
