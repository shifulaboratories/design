import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Command } from "@/components/site/copy-button";
import { TemplatePreview } from "@/components/site/template-preview";
import { getTheme } from "@/lib/themes";
import { getEntry } from "@/registry";
import { examplePages, examples, getExample } from "@/lib/examples";
import { installCommand } from "@/lib/links";
import templateSources from "@/registry/__generated__/templates.json";
import recipeSources from "@/registry/__generated__/recipes.json";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

type Sources = Record<string, { source: string; sourceHtml: string }>;
const sources: Sources = { ...(recipeSources as Sources), ...(templateSources as Sources) };

export const dynamicParams = false;

export function generateStaticParams() {
  return examples.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata(props: PageProps<"/examples/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return getExample(slug) ? pageMetadata(`/examples/${slug}`) : {};
}

export default async function ExamplePage(props: PageProps<"/examples/[slug]">) {
  const { slug } = await props.params;
  const ex = getExample(slug);
  if (!ex) notFound();
  const Page = examplePages[ex.slug];
  const src = sources[ex.slug];

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <PageSchema path={`/examples/${slug}`} />
      <Link href="/examples" className="label flex items-center gap-2 text-muted hover:text-foreground">
        <ArrowLeft className="size-3" /> Examples
      </Link>
      <div className="mt-8 mb-10 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="flex flex-col gap-4">
          <h1 className="display text-4xl wrap-break-word sm:text-5xl md:text-6xl">{ex.title}</h1>
          <p className="max-w-xl text-muted">{ex.description}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Command value={installCommand([ex.item])} />
          <p className="text-xs text-muted">
            Adds <code className="font-mono">{ex.target}</code> and every component it uses
            {ex.installsTheme ? `, plus the ${getTheme(ex.theme).name} theme` : ""}.
          </p>
        </div>
      </div>

      <TemplatePreview theme={ex.theme} kind={ex.frame} url={ex.url} source={src.source} sourceHtml={src.sourceHtml}>
        <Page />
      </TemplatePreview>

      <p className="mt-6 text-sm text-muted">
        Built from{" "}
        {ex.components.map((c, i) => (
          <span key={c}>
            {i > 0 && (i === ex.components.length - 1 ? " and " : ", ")}
            <Link href={`/components/${c}`} className="text-foreground underline decoration-border underline-offset-4 hover:text-accent">
              {getEntry(c)?.title ?? c}
            </Link>
          </span>
        ))}
        .
      </p>
    </div>
  );
}
