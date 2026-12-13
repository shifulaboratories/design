import type { Metadata } from "next";
import { Gallery } from "@/components/site/gallery";
import { PageHeader } from "@/components/site/page-header";
import { categories, registry } from "@/registry";
import { demos } from "@/registry/demos";

export const metadata: Metadata = {
  title: "Components",
  description: "Every component in the Shifu Design Library, live in your chosen theme.",
};

export default function ComponentsPage() {
  const thumbs = Object.fromEntries(
    registry.map((e) => {
      const Demo = demos[e.name];
      return [e.name, <Demo key={e.name} />];
    }),
  );
  return (
    <>
      <PageHeader
        eyebrow={`${registry.length} components`}
        title="Every part, live in your theme."
        description="Primitives, product blocks, agent UI and full marketing sections. Switch the preview theme at the top right to see each one restyle. Click through for the source."
      />
      <div className="mx-auto max-w-7xl px-5 py-12">
        <Gallery
          items={registry.map((e) => ({
            name: e.name,
            title: e.title,
            description: e.description,
            category: e.category,
            layout: e.layout ?? "center",
          }))}
          categories={categories}
          thumbs={thumbs}
        />
      </div>
    </>
  );
}
