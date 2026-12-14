import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { CONSULT_URL } from "@/lib/site";

/**
 * The closing "want this built?" block on playbooks, guides and tools.
 * The library is free; this is where people who want help find Shifu.
 */
export function ConsultCta({
  title = "Want this built for your business?",
  body = "Shifu Labs builds websites, CRMs and the internal tools that take repeat work off your team. Tell us how your week runs and we'll tell you what we'd build first.",
  eyebrow = "Work with Shifu",
}: {
  title?: string;
  body?: string;
  eyebrow?: string;
}) {
  return (
    <section className="mx-auto mt-20 max-w-7xl px-5">
      <div className="relative overflow-hidden border border-border">
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_bottom_right,black,transparent_70%)] opacity-60" />
        <div className="relative grid gap-8 p-8 md:p-12 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div className="flex flex-col gap-4">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h2 className="display max-w-2xl text-3xl md:text-5xl">
              {title}
            </h2>
            <p className="max-w-xl text-muted">{body}</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <a href={CONSULT_URL} className={buttonVariants({ size: "lg" })}>
              Book a call <ArrowUpRight className="size-4" />
            </a>
            <Link href="/showcase#built-by-shifu" className={buttonVariants({ size: "lg", variant: "outline" })}>
              See our work <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
