import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { ConsultCta } from "@/components/site/consult-cta";
import { guides } from "@/content/guides";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/guides");

export default function GuidesPage() {
  return (
    <>
      <PageSchema path="/guides" />
      <PageHeader
        eyebrow="Guides"
        title="Build it yourself, with your agent."
        description="Short, practical guides to going from an empty project to a working site or dashboard with the library, the MCP server and an AI coding agent."
      />
      <div className="mx-auto max-w-7xl px-5 py-14">
        <ol className="flex flex-col border border-border">
          {guides.map((g, i) => (
            <li key={g.slug} className="group relative grid gap-4 border-b border-border p-6 last:border-0 md:grid-cols-[80px_1fr_auto] md:items-center md:p-8">
              <span className="display text-4xl text-accent">{String(i + 1).padStart(2, "0")}</span>
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-medium md:text-2xl">{g.title}</h2>
                <p className="max-w-2xl text-sm leading-relaxed text-muted">{g.summary}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="label flex items-center gap-1.5 text-muted"><Clock className="size-3" /> {g.minutes} min</span>
                <span className="label text-muted">{g.level}</span>
                <ArrowRight className="size-4 text-muted transition-colors group-hover:text-accent" />
              </div>
              <Link href={`/guides/${g.slug}`} className="absolute inset-0" aria-label={g.title} />
            </li>
          ))}
        </ol>
      </div>
      <ConsultCta title="Rather we just build it?" body="The guides are free and always will be. If you'd rather hand the whole thing over, Shifu Labs builds sites, CRMs and internal tools for businesses." />
    </>
  );
}
