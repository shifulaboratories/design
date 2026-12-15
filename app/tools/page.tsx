import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { tools } from "@/content/tools";
import { PageHeader } from "@/components/site/page-header";
import { ConsultCta } from "@/components/site/consult-cta";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/site/page-schema";

export const metadata: Metadata = pageMetadata("/tools");


export default function ToolsPage() {
  return (
    <>
      <PageSchema path="/tools" />
      <PageHeader
        eyebrow="Free tools"
        title="Figure out what to fix, and what it's worth."
        description="Two small tools we use at the start of every engagement, free for anyone. No sign-up, and nothing you enter leaves your browser."
      />
      <div className="mx-auto max-w-7xl px-5 py-14">
        <div className="grid gap-px border border-border bg-border md:grid-cols-2">
          {tools.map((t) => (
            <div key={t.href} className="group relative flex flex-col gap-10 bg-background p-6 md:p-8">
              <t.icon className="size-8 text-accent" strokeWidth={1.5} />
              <div className="mt-auto flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="display text-3xl">{t.title}</h2>
                  <span className="label text-muted">{t.meta}</span>
                </div>
                <p className="text-sm leading-relaxed text-muted">{t.body}</p>
                <span className="label mt-3 flex items-center gap-2 text-muted transition-colors group-hover:text-accent">
                  Open <ArrowRight className="size-3" />
                </span>
              </div>
              <Link href={t.href} className="absolute inset-0" aria-label={t.title} />
            </div>
          ))}
        </div>
      </div>
      <ConsultCta />
    </>
  );
}
