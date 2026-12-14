import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { TemplateThumb } from "@/components/site/template-preview";
import { getTheme } from "@/lib/themes";
import { templates } from "@/registry/templates";
import { templatePages } from "@/registry/templates/index";

export const metadata: Metadata = {
  title: "Starter kits",
  description: "Whole pages built only from library components, each in one theme. Install one with a single command and swap in your data.",
};

export default function TemplatesPage() {
  return (
    <>
      <PageHeader
        eyebrow={`${templates.length} starter kits`}
        title="Start from a whole page."
        description="Each kit is one page file made only from library components, built in one theme. One command installs the theme, every component it uses and the page. Swap the sample data for yours and it's running."
      />
      <div className="mx-auto grid max-w-7xl gap-px border-x border-b border-border bg-border md:grid-cols-2">
        {templates.map((t, i) => {
          const Page = templatePages[t.slug];
          return (
            <article key={t.slug} className="group relative flex flex-col bg-background">
              <TemplateThumb theme={t.theme} className="border-b border-border">
                <Page />
              </TemplateThumb>
              <div className="flex flex-col gap-3 p-6">
                <p className="label text-muted">
                  <span className="text-accent">{String(i + 1).padStart(2, "0")}</span> · {getTheme(t.theme).name} theme
                </p>
                <h2 className="display text-3xl">
                  <Link href={`/templates/${t.slug}`} className="flex items-center gap-2 after:absolute after:inset-0">
                    {t.title}
                    <ArrowRight className="size-5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                  </Link>
                </h2>
                <p className="text-sm text-muted">{t.tagline}</p>
                <p className="label text-muted">{t.components.length} components · {t.example}</p>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
