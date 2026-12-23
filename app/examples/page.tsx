import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/site/page-header";
import { examples } from "@/lib/examples";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = examples.length ? pageMetadata("/examples") : {};

export default function ExamplesPage() {
  if (!examples.length) notFound();
  return (
    <>
      <PageSchema path="/examples" />
      <PageHeader
        title="Examples"
        description="Whole pages you can install with one command."
      />
      <ul className="mx-auto grid max-w-7xl gap-x-6 gap-y-12 px-5 py-14 md:grid-cols-2">
        {examples.map((ex, i) => (
          <li key={ex.slug} className="group relative flex flex-col gap-4">
            <div className="overflow-hidden border border-border transition-colors group-hover:border-foreground">
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer */}
              <img
                src={`/thumbs/examples/${ex.slug}.webp`}
                alt=""
                width={1200}
                height={750}
                loading={i < 2 ? "eager" : "lazy"}
                decoding="async"
                className="aspect-[16/10] w-full object-cover"
              />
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
        ))}
      </ul>
    </>
  );
}
