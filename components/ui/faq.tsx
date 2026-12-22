import * as React from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "@/components/site/eyebrow";

/** Accordion built on <details>, so it works with no JavaScript. */
export function Faq({
  eyebrow,
  title,
  items,
  className,
}: {
  eyebrow?: string;
  title?: string;
  items: { q: string; a: string }[];
  className?: string;
}) {
  return (
    <section className={cn("mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[1fr_2fr]", className)}>
      <div className="flex flex-col gap-4">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {title && <h2 className="display text-3xl md:text-4xl">{title}</h2>}
      </div>
      <div className="border-t border-border">
        {items.map((item) => (
          <details key={item.q} className="group border-b border-border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-control py-5 text-base font-medium transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
              {item.q}
              <Plus className="size-4 shrink-0 text-muted transition-transform group-open:rotate-45 group-open:text-accent" />
            </summary>
            <p className="max-w-2xl pb-6 text-sm leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
