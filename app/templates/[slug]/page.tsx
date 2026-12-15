import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Command } from "@/components/site/copy-button";
import { TemplatePreview } from "@/components/site/template-preview";
import { getTheme } from "@/lib/themes";
import { getEntry } from "@/registry";
import { getTemplate, templateTarget, templates } from "@/registry/templates";
import { templatePages } from "@/registry/templates/index";
import sources from "@/registry/__generated__/templates.json";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

type Sources = Record<string, { source: string; sourceHtml: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return templates.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata(props: PageProps<"/templates/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const t = getTemplate(slug);
  return t ? pageMetadata(`/templates/${t.slug}`) : {};
}

export default async function TemplatePage(props: PageProps<"/templates/[slug]">) {
  const { slug } = await props.params;
  const t = getTemplate(slug);
  if (!t) notFound();
  const Page = templatePages[t.slug];
  const src = (sources as Sources)[t.slug];
  const theme = getTheme(t.theme);
  const target = templateTarget(t);

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <PageSchema path={`/templates/${slug}`} />
      <Link href="/templates" className="label flex items-center gap-2 text-muted hover:text-foreground">
        <ArrowLeft className="size-3" /> All starter kits
      </Link>
      <div className="mt-8 mb-10 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="flex flex-col gap-4">
          <Eyebrow>Starter kit · {theme.name} theme</Eyebrow>
          <h1 className="display text-4xl wrap-break-word sm:text-5xl md:text-6xl">{t.title}</h1>
          <p className="max-w-xl text-muted">{t.description}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <p className="label text-muted">Install the theme, components and page</p>
          <Command value={`npx shadcn@latest add https://design.shifulab.com/r/template-${t.slug}.json`} />
          <p className="text-xs text-muted">
            Writes the page to <code className="font-mono">{target}</code>. Or copy the page source and install the
            components listed below.
          </p>
        </div>
      </div>

      <TemplatePreview
        theme={t.theme}
        kind={t.kind}
        url={`yourdomain.com/${t.route}`}
        source={src.source}
        sourceHtml={src.sourceHtml}
      >
        <Page />
      </TemplatePreview>

      <div className="mt-8 grid gap-px border border-border bg-border md:grid-cols-3">
        <dl className="bg-background p-5">
          <dt className="label text-muted">On the page</dt>
          <dd className="mt-2">
            <ol className="flex flex-col gap-1 text-sm">
              {t.sections.map((s, i) => (
                <li key={s}>
                  <span className="mr-2 font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                  {s}
                </li>
              ))}
            </ol>
          </dd>
        </dl>
        <dl className="bg-background p-5">
          <dt className="label text-muted">Components</dt>
          <dd className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {t.components.map((c) => (
              <Link key={c} href={`/components/${c}`} className="underline decoration-border underline-offset-4 hover:text-accent">
                {getEntry(c)?.title ?? c}
              </Link>
            ))}
          </dd>
        </dl>
        <dl className="flex flex-col gap-4 bg-background p-5">
          <div>
            <dt className="label text-muted">Theme</dt>
            <dd className="mt-2 text-sm">
              <Link href={`/themes#${theme.slug}`} className="underline decoration-border underline-offset-4 hover:text-accent">
                {theme.name}
              </Link>
              <span className="text-muted"> · load {new Intl.ListFormat("en").format(theme.fonts.map((f) => f.name))}</span>
            </dd>
          </div>
          <div>
            <dt className="label text-muted">Sample data</dt>
            <dd className="mt-2 text-sm">{t.example}</dd>
          </div>
          <div>
            <dt className="label text-muted">Registry JSON</dt>
            <dd className="mt-2 text-sm">
              <a href={`/r/template-${t.slug}.json`} className="underline decoration-border underline-offset-4 hover:text-accent">
                /r/template-{t.slug}.json
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
