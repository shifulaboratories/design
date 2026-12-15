import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { PageHeader } from "@/components/site/page-header";
import { ConsultCta } from "@/components/site/consult-cta";
import { playbooks } from "@/content/playbooks";
import { guides } from "@/content/guides";
import { tools } from "@/content/tools";
import { changelog } from "@/content/changelog";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/resources");

function Group({ n, label, title, href, children }: { n: string; label: string; title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-3">
          <Eyebrow index={n}>{label}</Eyebrow>
          <h2 className="display text-3xl md:text-4xl">{title}</h2>
        </div>
        <Link href={href} className="label flex items-center gap-2 text-muted hover:text-accent">
          See all <ArrowRight className="size-3" />
        </Link>
      </div>
      {children}
    </section>
  );
}

function Row({ href, title, meta }: { href: string; title: string; meta: string }) {
  return (
    <Link href={href} className="group flex items-center justify-between gap-4 border-b border-border p-5 last:border-0 hover:bg-surface">
      <span className="font-medium">{title}</span>
      <span className="label flex shrink-0 items-center gap-3 text-muted group-hover:text-accent">
        {meta} <ArrowRight className="size-3" />
      </span>
    </Link>
  );
}

export default function ResourcesPage() {
  return (
    <>
      <PageSchema path="/resources" />
      <PageHeader
        eyebrow="Resources"
        title="Learn the trade. Use the tools."
        description="Everything we know about building sites, CRMs and internal tools, written down and free. Read how we'd build it, follow a guide, or size up your own stack."
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-20 px-5 py-14">
        <Group n="01" label="Playbooks" title="How we'd build it" href="/playbooks">
          <div className="flex flex-col border border-border">
            {playbooks.map((p) => <Row key={p.slug} href={`/playbooks/${p.slug}`} title={p.title} meta={p.business} />)}
          </div>
        </Group>
        <Group n="02" label="Guides" title="Build it with your agent" href="/guides">
          <div className="flex flex-col border border-border">
            {guides.map((g) => <Row key={g.slug} href={`/guides/${g.slug}`} title={g.title} meta={`${g.minutes} min`} />)}
          </div>
        </Group>
        <Group n="03" label="Free tools" title="Size up your stack" href="/tools">
          <div className="flex flex-col border border-border">
            {tools.map((t) => <Row key={t.href} href={t.href} title={t.title} meta={t.meta} />)}
          </div>
        </Group>
        <Group n="04" label="Changelog" title="New this week" href="/changelog">
          <div className="flex flex-col border border-border">
            {changelog.slice(0, 3).map((e) => <Row key={e.title} href="/changelog" title={e.title} meta={e.date} />)}
          </div>
        </Group>
      </div>
      <ConsultCta />
    </>
  );
}
