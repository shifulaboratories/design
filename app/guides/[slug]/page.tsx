import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { highlight } from "@/lib/highlight";
import { ArrowLeft, ArrowRight, Clock, Lightbulb } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { CopyButton } from "@/components/site/copy-button";
import { ConsultCta } from "@/components/site/consult-cta";
import { MediaSlot } from "@/components/site/media-slot";
import { getGuide, guides, type GuideBlock } from "@/content/guides";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const dynamicParams = false;

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata(props: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const g = getGuide((await props.params).slug);
  return g ? pageMetadata(`/guides/${g.slug}`) : {};
}

const anchor = (s: string) => s.toLowerCase().replace(/^\d+\.\s*/, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function Block({ b }: { b: GuideBlock }) {
  switch (b.kind) {
    case "p":
      return <p className="text-muted">{b.text}</p>;
    case "list":
      return (
        <ul className="flex flex-col gap-2">
          {b.items.map((it) => (
            <li key={it} className="flex items-start gap-3 text-muted">
              <span className="mt-2.5 size-1.5 shrink-0 bg-accent" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
      );
    case "tip":
      return (
        <p className="flex items-start gap-3 border border-border bg-surface p-4 text-sm">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>{b.text}</span>
        </p>
      );
    case "media":
      return <MediaSlot type={b.type} caption={b.caption} src={b.src} />;
    case "code": {
      const html = await highlight(b.code, b.lang);
      return (
        <figure className="flex flex-col border border-border bg-[#101010]">
          <div className="flex items-center justify-between border-b border-white/10 py-1.5 pr-1.5 pl-4">
            <span className="label text-[#8a8a8a]">{b.caption ?? b.lang}</span>
            <CopyButton value={b.code} label="Copy" className="border-white/15 text-[#bdbdbd] hover:border-white hover:text-white" />
          </div>
          <div className="overflow-x-auto p-5 text-[13px]" dangerouslySetInnerHTML={{ __html: html }} />
        </figure>
      );
    }
  }
}

export default async function GuidePage(props: PageProps<"/guides/[slug]">) {
  const { slug } = await props.params;
  const g = getGuide(slug);
  if (!g) notFound();
  const i = guides.indexOf(g);
  const next = guides[(i + 1) % guides.length];

  return (
    <>
      <PageSchema path={`/guides/${slug}`} />
      <div className="border-b border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-14 md:py-20">
          <Link href="/guides" className="label flex items-center gap-2 text-muted hover:text-foreground">
            <ArrowLeft className="size-3" /> All guides
          </Link>
          <Eyebrow>Guide · {g.level}</Eyebrow>
          <h1 className="display max-w-4xl text-4xl md:text-6xl">{g.title}</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted">{g.summary}</p>
          <span className="label flex items-center gap-1.5 text-muted"><Clock className="size-3" /> {g.minutes} minutes</span>
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 lg:grid-cols-[220px_1fr] [&>*]:min-w-0">
        <nav className="flex flex-col gap-2 lg:sticky lg:top-24 lg:self-start">
          <p className="label mb-2 text-muted">In this guide</p>
          {g.sections.map((s) => (
            <a key={s.heading} href={`#${anchor(s.heading)}`} className="text-sm text-muted hover:text-foreground">
              {s.heading}
            </a>
          ))}
        </nav>
        <article className="flex max-w-3xl flex-col gap-12 text-[15px] leading-relaxed">
          {g.sections.map((s) => (
            <section key={s.heading} id={anchor(s.heading)} className="flex scroll-mt-24 flex-col gap-5">
              <h2 className="display text-2xl md:text-3xl">{s.heading}</h2>
              {s.blocks.map((b, j) => (
                <Block key={j} b={b} />
              ))}
            </section>
          ))}
          <Link href={`/guides/${next.slug}`} className="group flex items-center justify-between border border-border p-6 transition-colors hover:border-foreground">
            <div className="flex flex-col gap-1">
              <span className="label text-muted">Next guide</span>
              <span className="text-lg font-medium">{next.title}</span>
            </div>
            <ArrowRight className="size-5 text-muted transition-colors group-hover:text-accent" />
          </Link>
        </article>
      </div>
      <ConsultCta title="Rather we just build it?" body="Everything here is free. If you'd rather hand it over, Shifu Labs builds sites, CRMs and internal tools, using these same parts." />
    </>
  );
}
