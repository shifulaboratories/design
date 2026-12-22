import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/page-header";
import { TemplateThumb } from "@/components/site/template-preview";
import { LazyMount } from "@/components/site/lazy-mount";
import { examplePages, examples } from "@/lib/examples";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/examples");

export default function ExamplesPage() {
  return (
    <>
      <PageSchema path="/examples" />
      <PageHeader
        eyebrow="Examples"
        title="Whole pages, made from the parts."
        description="Each one installs with a single command, along with every component it uses."
      />
      <ul className="mx-auto grid max-w-7xl gap-x-6 gap-y-12 px-5 py-14 md:grid-cols-2">
        {examples.map((ex, i) => {
          const Page = examplePages[ex.slug];
          return (
            <li key={ex.slug} className="group relative flex flex-col gap-4">
              <div className="overflow-hidden border border-border transition-colors group-hover:border-foreground">
                <LazyMount eager={i < 2} className="aspect-[16/10]">
                  <TemplateThumb theme={ex.theme}>
                    <Page />
                  </TemplateThumb>
                </LazyMount>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-medium">
                  <Link
                    href={`/examples/${ex.slug}`}
                    className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    {ex.title}
                  </Link>
                </h2>
                <p className="text-sm text-muted">{ex.tagline}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
