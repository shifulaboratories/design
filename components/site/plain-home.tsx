import { ArrowRight } from "lucide-react";
import { ComponentCard } from "@/components/site/component-card";
import { HoverLink as Link } from "@/components/site/hover-link";
import { buttonVariants } from "@/components/ui/button";
import { settings } from "@/lib/settings";
import { categories, registry } from "@/registry";
import { companyComponents } from "@/company/registry";

const inUse = categories
  .map((c) => ({ ...c, items: registry.filter((e) => e.category === c.slug) }))
  .filter((c) => c.items.length);

/** Six to show first: the company's own, then one from each category in turn. */
const own = new Set(companyComponents.map((e) => e.name));
const mixed = Array.from({ length: 6 }, (_, i) => inUse.flatMap((c) => c.items[i] ?? [])).flat();
const shown = [...registry.filter((e) => own.has(e.name)), ...mixed.filter((e) => !own.has(e.name))].slice(0, 6);

/** The home page a company's copy starts with: what this is, a few components and the way in. */
export function PlainHome() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-20 px-5 py-16 md:gap-28 md:py-24">
      <section className="flex flex-col items-start gap-6">
        <h1 className="display max-w-3xl text-5xl text-balance">{settings.name}</h1>
        <p className="max-w-xl text-muted">{settings.description}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/components" className={buttonVariants({ size: "lg", className: "text-sm" })}>
            Browse components
          </Link>
          <Link href="/docs" className={buttonVariants({ size: "lg", variant: "outline", className: "text-sm" })}>
            Set up a project
          </Link>
        </div>
      </section>

      <section aria-label="Some of the components" className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-3">
        {shown.map((e, i) => (
          <ComponentCard key={e.name} name={e.name} title={e.title} clip={false} eager={i < 3} />
        ))}
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="font-medium">Find what you need</h2>
        <ul className="border-t border-border">
          {inUse.map((c) => (
            <li key={c.slug} className="border-b border-border">
              <Link
                href={`/components?category=${c.slug}`}
                className="group grid gap-1 py-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:grid-cols-[16rem_1fr_auto] md:items-center md:gap-6"
              >
                <span className="font-medium">{c.title}</span>
                <span className="text-sm text-muted">{c.description}</span>
                <span className="flex items-center gap-2 text-sm text-muted">
                  {c.items.length}
                  <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
