import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { PageSchema } from "@/components/site/page-schema";
import { resourceGroups } from "@/lib/resources";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("/resources");

export default function ResourcesPage() {
  return (
    <>
      <PageSchema path="/resources" />
      <PageHeader title="Resources" description="The design guides and essays we think are worth your time, and why." />
      <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 py-14 md:gap-24">
        {resourceGroups.map((group) => (
          <section key={group.id} aria-labelledby={group.id} className="grid gap-4 lg:grid-cols-[220px_1fr] lg:gap-12">
            <h2 id={group.id} className="scroll-mt-24 font-medium lg:sticky lg:top-24 lg:self-start lg:py-6">
              {group.title}
            </h2>
            <ul className="border-t border-border">
              {group.items.map((r) => (
                <li
                  key={r.href}
                  className="group relative grid gap-3 border-b border-border py-6 transition-colors hover:border-foreground md:grid-cols-2 md:gap-10"
                >
                  <div className="flex flex-col gap-1">
                    <h3 className="font-medium">
                      <a
                        href={r.href}
                        className="underline-offset-4 after:absolute after:inset-0 group-hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                      >
                        {r.title}
                      </a>
                    </h3>
                    <p className="text-sm text-muted">{r.by}</p>
                  </div>
                  <p className="leading-relaxed text-muted">{r.why}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
