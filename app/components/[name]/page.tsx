import type { Metadata } from "next";
import { HoverLink as Link } from "@/components/site/hover-link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ComponentPreview } from "@/components/site/component-preview";
import { UseActions } from "@/components/site/use-actions";
import { componentPrompt, installCommand } from "@/lib/links";
import { hasPlayground } from "@/registry/playground-names";
import { KitPanel } from "@/components/site/kit-panel";
import { categories, getEntry, registry } from "@/registry";
import { demos } from "@/registry/demos";
import { ComponentDocsView } from "@/components/site/component-docs";
import type { ComponentDocs } from "@/lib/component-docs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

type Sources = Record<string, { source: string; sourceHtml: string; demo: string; demoHtml: string }>;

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
  const Demo = demos[name];
  const src = loadSources()[name];
  const i = registry.indexOf(entry);
  const prev = registry[i - 1];
  const next = registry[i + 1];
  const category = categories.find((c) => c.slug === entry.category)!;

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <PageSchema path={`/components/${name}`} />
      <Link href="/components" className="label flex items-center gap-2 text-muted hover:text-foreground">
        <ArrowLeft className="size-3" /> All components
      </Link>
      <div className="mt-8 mb-10 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="flex flex-col gap-4">
          <Eyebrow>{category.title}</Eyebrow>
          <h1 className="display text-4xl wrap-break-word sm:text-5xl md:text-6xl">{entry.title}</h1>
          <p className="max-w-xl text-muted">{entry.description}</p>
          {entry.tags?.length ? (
            <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
              {entry.tags.map((t) => (
                <li key={t}>
                  <Link
                    href={`/components?tag=${encodeURIComponent(t)}`}
                    className="label inline-flex h-7 items-center border border-border px-2.5 text-muted transition-colors hover:border-foreground hover:text-foreground"
                  >
                    #{t}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <UseActions
          command={installCommand([entry.name])}
          code={src.source}
          prompt={componentPrompt(entry)}
          v0Name={entry.name}
        />
      </div>

      {/* Components title their own panels with h3, so give the preview an h2 to keep the heading order. */}
      <h2 className="sr-only">Preview</h2>
      <ComponentPreview
        name={entry.name}
        hasPlayground={hasPlayground(entry.name)}
        layout={entry.layout ?? "center"}
        source={src.source}
        sourceHtml={src.sourceHtml}
        demo={src.demo}
        demoHtml={src.demoHtml}
      >
        <Demo />
      </ComponentPreview>

      <KitPanel name={entry.name} title={entry.title} />

      <ComponentDocsView docs={loadDocs()[name]} />

      <dl className="mt-14 grid gap-px border border-border bg-border sm:grid-cols-3">
        <div className="bg-background p-5">
          <dt className="label text-muted">Uses</dt>
          <dd className="mt-2 flex flex-wrap gap-2 text-sm">
            {entry.registryDependencies?.length
              ? entry.registryDependencies.map((d) => (
                  <Link key={d} href={`/components/${d}`} className="underline decoration-border underline-offset-4 hover:text-accent">
                    {d}
                  </Link>
                ))
              : "Nothing else"}
          </dd>
        </div>
        <div className="bg-background p-5">
          <dt className="label text-muted">Packages</dt>
          <dd className="mt-2 font-mono text-xs">{["clsx", "tailwind-merge", ...(entry.dependencies ?? [])].join(" · ")}</dd>
        </div>
        <div className="bg-background p-5">
          <dt className="label text-muted">Registry JSON</dt>
          <dd className="mt-2 text-sm">
            <a href={`/r/${entry.name}.json`} className="underline decoration-border underline-offset-4 hover:text-accent">
              /r/{entry.name}.json
            </a>
          </dd>
        </div>
      </dl>

      <nav aria-label="More components" className="mt-12 grid gap-px border border-border bg-border sm:grid-cols-2">
        {prev ? (
          <Link href={`/components/${prev.name}`} className="flex flex-col gap-1 bg-background p-5 hover:bg-surface">
            <span className="label text-muted">← Previous</span>
            <span>{prev.title}</span>
          </Link>
        ) : (
          <span className="bg-background" />
        )}
        {next ? (
          <Link href={`/components/${next.name}`} className="flex flex-col items-end gap-1 bg-background p-5 hover:bg-surface">
            <span className="label flex items-center gap-1 text-muted">
              Next <ArrowRight className="size-3" />
            </span>
            <span>{next.title}</span>
          </Link>
        ) : (
          <span className="bg-background" />
        )}
      </nav>
    </div>
  );
}
