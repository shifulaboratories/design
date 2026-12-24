import type { Metadata } from "next";
import { HoverLink as Link } from "@/components/site/hover-link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ComponentPreview } from "@/components/site/component-preview";
import { UseActions } from "@/components/site/use-actions";
import { componentPrompt, installCommand } from "@/lib/links";
import { getEntry, registry } from "@/registry";
import { Demo } from "@/registry/demos";
import { ComponentDocsView } from "@/components/site/component-docs";
import type { ComponentDocs } from "@/lib/component-docs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isPrivate } from "@/lib/settings";
import { pageMetadata } from "@/lib/seo";
import { filterTagsOf, tagLabel } from "@/lib/tags";
import { PageSchema } from "@/components/site/page-schema";

type Sources = Record<string, { source: string; sourceHtml: string }>;

// Read from disk rather than imported: every page here is prerendered, and
// importing 5 MB of highlighted HTML would bloat the server bundle.
let sources: Sources | undefined;
const loadSources = () =>
  (sources ??= JSON.parse(readFileSync(join(process.cwd(), "registry/__generated__/sources.json"), "utf8")) as Sources);

let docs: Record<string, ComponentDocs> | undefined;
const loadDocs = () =>
  (docs ??= JSON.parse(readFileSync(join(process.cwd(), "registry/__generated__/docs.json"), "utf8")) as Record<string, ComponentDocs>);

export const dynamicParams = false;

export function generateStaticParams() {
  return registry.map((e) => ({ name: e.name }));
}

export async function generateMetadata(props: PageProps<"/components/[name]">): Promise<Metadata> {
  const { name } = await props.params;
  const entry = getEntry(name);
  return entry ? pageMetadata(`/components/${entry.name}`) : {};
}

export default async function ComponentPage(props: PageProps<"/components/[name]">) {
  const { name } = await props.params;
  const entry = getEntry(name);
  if (!entry) notFound();
  const src = loadSources()[name];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:py-14">
      <PageSchema path={`/components/${name}`} />
      <Link href="/components" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground">
        <ArrowLeft aria-hidden className="size-4" /> Components
      </Link>
      <div className="mt-6 mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          <h1 className="display text-4xl wrap-break-word md:text-5xl">{entry.title}</h1>
          <p className="max-w-xl text-muted">{entry.description}</p>
          <ul aria-label="Tags" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {filterTagsOf(entry).map((tag) => (
              <li key={tag}>
                <Link
                  href={`/components?tag=${tag}`}
                  className="inline-block py-1 text-muted underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {tagLabel(tag)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <UseActions command={installCommand([entry.name])} code={src.source} prompt={componentPrompt(entry)} v0Name={isPrivate ? undefined : entry.name} />
      </div>

      {/* Components title their own panels with h3, so give the preview an h2 to keep the heading order. */}
      <h2 className="sr-only">Preview</h2>
      <ComponentPreview name={entry.name} layout={entry.layout ?? "center"} sourceHtml={src.sourceHtml}>
        <Demo name={name} />
      </ComponentPreview>

      <ComponentDocsView docs={loadDocs()[name]} packages={["clsx", "tailwind-merge", ...(entry.dependencies ?? [])]} />
    </div>
  );
}
