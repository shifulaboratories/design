import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { buttonVariants } from "@/components/ui/button";
import { caseStudies, services, showcase, WORK_WITH_US_URL } from "@/lib/showcase";

/**
 * The "Built by Shifu" section: what Shifu does for clients, one case-study
 * slot per service and a quiet link to get in touch. Case studies stay
 * marked as placeholders until real ones exist (see lib/showcase.ts).
 */
export function BuiltByShifu({ index }: { index?: string }) {
  return (
    <section id="built-by-shifu" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20">
      <div className="mb-10 grid gap-6 lg:grid-cols-2 lg:items-end">
        <div className="flex flex-col gap-4">
          <Eyebrow index={index}>Built by Shifu</Eyebrow>
          <h2 className="display text-4xl md:text-5xl">The library is free. The team behind it is for hire.</h2>
        </div>
        <div className="flex flex-col gap-5 lg:items-start">
          <p className="text-muted">
            Shifu Labs works with businesses on their websites, their CRM and the tools that run their back office.
            Everything here is what we build with. If you would rather have it built for you, we do that too.
          </p>
          <a href={WORK_WITH_US_URL} className={buttonVariants({ variant: "outline" })}>
            Work with Shifu <ArrowUpRight className="size-4" />
          </a>
        </div>
      </div>
      <ul className="grid gap-px border border-border bg-border md:grid-cols-3">
        {caseStudies.map((c) => {
          const service = services[c.service];
          const example = showcase.find((e) => e.service === c.service);
          return (
            <li key={c.service} className="flex flex-col gap-6 bg-background p-6 md:p-8">
              <div className="flex items-center justify-between gap-3">
                <p className="label text-accent">{service.title}</p>
                {c.placeholder && (
                  <span className="label border border-dashed border-border px-2 py-0.5 text-muted">Placeholder</span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-muted">{service.summary}</p>
              <div
                className={
                  c.placeholder
                    ? "flex flex-col gap-2 border border-dashed border-border p-4"
                    : "flex flex-col gap-2 border border-border p-4"
                }
              >
                <p className="label text-muted">Case study</p>
                <p className="font-medium">{c.title}</p>
                <p className="text-sm text-muted">{c.summary}</p>
                {c.result && <p className="label text-foreground">{c.result}</p>}
                {c.href && (
                  <Link href={c.href} className="label mt-1 flex items-center gap-2 text-foreground hover:text-accent">
                    Read the case study <ArrowRight className="size-3" />
                  </Link>
                )}
              </div>
              {example && (
                <Link
                  href={`/showcase/${example.slug}`}
                  className="label mt-auto flex items-center gap-2 text-muted transition-colors hover:text-accent"
                >
                  See the {example.title.toLowerCase()} example <ArrowRight className="size-3" />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
