import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BuiltByShifu } from "@/components/site/built-by-shifu";
import { PageHeader } from "@/components/site/page-header";
import { ThemeScope } from "@/components/site/preview-theme";
import { examples } from "@/components/showcase";
import { getTheme } from "@/lib/themes";
import { showcase } from "@/lib/showcase";

export const metadata: Metadata = {
  title: "Showcase",
  description: "Full example sites, a CRM, an ops dashboard and a landing page, made only from library components. Switch themes on each one.",
};

export default function ShowcasePage() {
  return (
    <>
      <PageHeader
        eyebrow={`${showcase.length} example sites`}
        title="Whole sites, made only from library parts."
        description="Each example is a full page put together from the components in this library, with nothing custom underneath. Open one, switch its theme, and copy the parts you need."
      />
      <section className="mx-auto max-w-7xl px-5 py-14">
        <ul className="grid gap-px border border-border bg-border lg:grid-cols-3">
          {showcase.map((ex) => {
            const Example = examples[ex.slug];
            const theme = getTheme(ex.theme);
            return (
              <li key={ex.slug} className="group relative flex flex-col bg-background">
                <div className="relative aspect-[4/3] overflow-hidden border-b border-border [content-visibility:auto]">
                  <ThemeScope
                    theme={theme}
                    className="pointer-events-none absolute top-0 left-0 origin-top-left"
                    style={{ width: 1280, transform: "scale(0.32)" }}
                  >
                    <div inert>
                      <Example />
                    </div>
                  </ThemeScope>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="label text-accent">{ex.kind}</p>
                    <span className="label text-muted">{ex.components.length} parts</span>
                  </div>
                  <h2 className="text-2xl font-medium">{ex.brand}</h2>
                  <p className="text-sm leading-relaxed text-muted">{ex.description}</p>
                  <p className="label mt-auto pt-2 text-muted">Designed in {theme.name}</p>
                  <span className="label flex items-center gap-2 text-muted transition-colors group-hover:text-accent">
                    Open the example <ArrowRight className="size-3" />
                  </span>
                </div>
                <Link
                  href={`/showcase/${ex.slug}`}
                  className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                  aria-label={`${ex.title}: ${ex.brand}`}
                />
              </li>
            );
          })}
        </ul>
      </section>
      <BuiltByShifu />
    </>
  );
}
