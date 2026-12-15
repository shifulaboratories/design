import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Download, Mail } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ShowcaseFrame } from "@/components/site/showcase-frame";
import { examples } from "@/components/showcase";
import { getEntry } from "@/registry";
import { getExample, services, showcase, WORK_WITH_US_URL } from "@/lib/showcase";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const dynamicParams = false;

export function generateStaticParams() {
  return showcase.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata(props: PageProps<"/showcase/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const ex = getExample(slug);
  return ex ? pageMetadata(`/showcase/${ex.slug}`) : {};
}

export default async function ShowcaseExamplePage(props: PageProps<"/showcase/[slug]">) {
  const { slug } = await props.params;
  const ex = getExample(slug);
  if (!ex) notFound();
  const Example = examples[ex.slug];
  const service = services[ex.service];
  const i = showcase.indexOf(ex);
  const next = showcase[(i + 1) % showcase.length];

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <PageSchema path={`/showcase/${slug}`} />
      <Link href="/showcase" className="label flex items-center gap-2 text-muted hover:text-foreground">
        <ArrowLeft className="size-3" /> All examples
      </Link>
      <div className="mt-8 mb-10 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div className="flex flex-col gap-4">
          <Eyebrow>{ex.kind} · Example site</Eyebrow>
          <h1 className="display text-4xl wrap-break-word sm:text-5xl md:text-6xl">{ex.brand}</h1>
          <p className="max-w-xl text-muted">{ex.description}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <p className="label text-muted">Made from {ex.components.length} parts</p>
          <ul className="flex flex-wrap gap-1.5">
            {ex.components.map((name) => (
              <li key={name}>
                <Link
                  href={`/components/${name}`}
                  className="label flex h-8 items-center border border-border px-2.5 text-muted transition-colors hover:border-muted hover:text-foreground"
                >
                  {getEntry(name)?.title ?? name}
                </Link>
              </li>
            ))}
          </ul>
          {ex.kit && (
            <Link href={`/templates/${ex.kit}`} className="label mt-1 flex items-center gap-2 text-foreground hover:text-accent">
              <Download className="size-3" /> Install the matching starter kit
            </Link>
          )}
        </div>
      </div>

      <ShowcaseFrame designedIn={ex.theme} label="Theme">
        <Example />
      </ShowcaseFrame>

      <div className="mt-10 grid gap-px border border-border bg-border md:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-3 bg-background p-6 md:p-8">
          <p className="label text-accent">Built by Shifu · {service.title}</p>
          <p className="max-w-xl text-muted">
            {service.summary} The names and numbers here are made up. Shifu Labs builds the real thing for clients, wired to
            your data and your tools.
          </p>
          <a href={WORK_WITH_US_URL} className="label mt-2 flex items-center gap-2 text-foreground hover:text-accent">
            <Mail className="size-3" /> Email Shifu
          </a>
        </div>
        <Link href={`/showcase/${next.slug}`} className="group flex flex-col justify-between gap-6 bg-background p-6 md:p-8">
          <p className="label text-muted">Next example</p>
          <p className="flex items-center justify-between text-2xl font-medium">
            {next.brand}
            <ArrowRight className="size-5 text-muted transition-colors group-hover:text-accent" />
          </p>
        </Link>
      </div>
    </div>
  );
}
