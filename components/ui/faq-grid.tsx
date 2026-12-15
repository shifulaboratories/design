/**
 * FaqGrid: questions and answers laid out open in a two-column grid, optionally grouped under
 * headings, with a "still have questions" contact card at the end.
 *
 * Use when: a pricing or services page has six to twelve short questions that read best all at once,
 * with no clicking. For long answers or a collapsible list, use Faq.
 *
 * Usage:
 * ```tsx
 * <FaqGrid
 *   title="Questions, answered"
 *   groups={[{ title: "Working together", items: [{ q: "How long does a build take?", a: "Most go live in three to six weeks." }] }]}
 *   contact={{ title: "Still unsure?", description: "Send us the workflow and we'll say if it's worth automating.", action: { label: "Email us", href: "mailto:hello@example.com" } }}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, MessageCircleQuestion } from "lucide-react";
import { cn } from "@/lib/utils";

export type FaqGridItem = { q: string; a: string };

export type FaqGridProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  /** Either flat items, or groups with their own headings. */
  items?: FaqGridItem[];
  groups?: { title: string; items: FaqGridItem[] }[];
  contact?: { title: string; description?: string; action: { label: string; href: string } };
  className?: string;
};

function Grid({ items }: { items: FaqGridItem[] }) {
  return (
    <dl className="grid gap-x-12 gap-y-8 md:grid-cols-2">
      {items.map((item) => (
        <div key={item.q} className="flex flex-col gap-2">
          <dt className="text-base font-semibold leading-snug">{item.q}</dt>
          <dd className="text-sm leading-relaxed text-muted">{item.a}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FaqGrid({ eyebrow, title, description, items, groups, contact, className }: FaqGridProps) {
  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-20", className)}>
      {(eyebrow || title || description) && (
        <div className="mb-12 flex max-w-2xl flex-col gap-3">
          {eyebrow && <p className="label text-accent">{eyebrow}</p>}
          {title && <h2 className="display text-3xl leading-[1.1] text-balance md:text-4xl">{title}</h2>}
          {description && <p className="text-base leading-relaxed text-muted">{description}</p>}
        </div>
      )}
      {items && <Grid items={items} />}
      {groups?.map((g) => (
        <div key={g.title} className="border-t border-border py-10 first:border-t-0 first:pt-0">
          <h3 className="label mb-6 text-muted">{g.title}</h3>
          <Grid items={g.items} />
        </div>
      ))}
      {contact && (
        <div className="mt-12 flex flex-col gap-5 rounded-ui border border-border bg-surface p-6 shadow-ui sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-pill bg-accent/12 text-accent">
              <MessageCircleQuestion aria-hidden className="size-5" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="font-semibold">{contact.title}</p>
              {contact.description && <p className="text-sm text-muted">{contact.description}</p>}
            </div>
          </div>
          <a
            href={contact.action.href}
            className="group inline-flex shrink-0 items-center gap-1.5 self-start rounded-control text-sm font-medium text-foreground transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:self-center"
          >
            {contact.action.label}
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </a>
        </div>
      )}
    </section>
  );
}
