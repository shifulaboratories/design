import type { Metadata } from "next";
import { HoverLink as Link } from "@/components/site/hover-link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ComponentPreview } from "@/components/site/component-preview";
import { Command } from "@/components/site/copy-button";
import { KitPanel } from "@/components/site/kit-panel";
import { categories, getEntry, registry } from "@/registry";
import { demos } from "@/registry/demos";
import sources from "@/registry/__generated__/sources.json";

type Sources = Record<string, { source: string; sourceHtml: string; demo: string; demoHtml: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return registry.map((e) => ({ name: e.name }));
}

export async function generateMetadata(props: PageProps<"/components/[name]">): Promise<Metadata> {
  const { name } = await props.params;
  const entry = getEntry(name);
  return entry ? { title: entry.title, description: entry.description } : {};
}

export default async function ComponentPage(props: PageProps<"/components/[name]">) {
  const { name } = await props.params;
  const entry = getEntry(name);
  if (!entry) notFound();
  const Demo = demos[name];
  const src = (sources as Sources)[name];
  const i = registry.indexOf(entry);
  const prev = registry[i - 1];
  const next = registry[i + 1];
  const category = categories.find((c) => c.slug === entry.category)!;

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <Link href="/components" className="label flex items-center gap-2 text-muted hover:text-foreground">
        <ArrowLeft className="size-3" /> All components
      </Link>
      <div className="mt-8 mb-10 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="flex flex-col gap-4">
          <Eyebrow>{category.title}</Eyebrow>
          <h1 className="display text-5xl md:text-6xl">{entry.title}</h1>
          <p className="max-w-xl text-muted">{entry.description}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <p className="label text-muted">Install</p>
          <Command value={`npx shadcn@latest add https://design.shifulab.com/r/${entry.name}.json`} />
          <p className="text-xs text-muted">
            Or copy the file from the Component tab into <code className="font-mono">components/ui/{entry.name}.tsx</code>.
          </p>
        </div>
      </div>

      <ComponentPreview
        layout={entry.layout ?? "center"}
        source={src.source}
        sourceHtml={src.sourceHtml}
        demo={src.demo}
        demoHtml={src.demoHtml}
      >
        <Demo />
      </ComponentPreview>

      <KitPanel name={entry.name} title={entry.title} />

      <dl className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-3">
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

      <nav className="mt-12 grid gap-px border border-border bg-border sm:grid-cols-2">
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
