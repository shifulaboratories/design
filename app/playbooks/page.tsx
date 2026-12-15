import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { ConsultCta } from "@/components/site/consult-cta";
import { playbooks } from "@/content/playbooks";
import { SERVICES } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/playbooks");

export default function PlaybooksPage() {
  return (
    <>
      <PageSchema path="/playbooks" />
      <PageHeader
        eyebrow="Playbooks · How we'd build it"
        title="How we'd build it, before you hire anyone."
        description="Worked examples of how we'd approach a type of business: the problems we'd expect, what we'd build, the tools we'd use and how we'd know it worked. They're examples, not client stories, so steal anything you like."
      />
      <div className="mx-auto max-w-7xl px-5 py-14">
        <ol className="grid gap-px border border-border bg-border md:grid-cols-2">
          {playbooks.map((p, i) => (
            <li key={p.slug} className="group relative flex flex-col gap-6 bg-background p-6 md:p-8">
              <div className="flex items-center justify-between">
                <span className="label text-accent">{String(i + 1).padStart(2, "0")}</span>
                <span className="label text-muted">{p.phases.length} phases · {p.components.length} parts</span>
              </div>
              <div className="flex flex-col gap-3">
                <h2 className="display text-2xl md:text-3xl">{p.title}</h2>
                <p className="text-sm leading-relaxed text-muted">{p.summary}</p>
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-2">
                {p.services.map((s) => (
                  <span key={s} className="label border border-border px-2 py-1 text-muted">
                    {SERVICES[s].title}
                  </span>
                ))}
                <span className="label ml-auto flex items-center gap-2 text-muted transition-colors group-hover:text-accent">
                  Read <ArrowRight className="size-3" />
                </span>
              </div>
              <Link href={`/playbooks/${p.slug}`} className="absolute inset-0" aria-label={p.title} />
            </li>
          ))}
        </ol>
      </div>
      <ConsultCta title="Don't see your business here?" body="These are a handful of patterns. Most businesses are a mix. Tell us how your week runs and we'll sketch the playbook for yours." />
    </>
  );
}
