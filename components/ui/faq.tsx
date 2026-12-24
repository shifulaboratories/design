/**
 * Faq: questions and answers as a list that opens one by one, built on <details> so it needs no
 * JavaScript, or all open in a two-column grid. Can end with a contact card.
 *
 * Use when: a landing, pricing or services page needs to answer the usual questions. Use
 * `layout="grid"` for short answers people should see at a glance.
 *
 * Usage:
 * ```tsx
 * <Faq title="Before we talk" items={[{ q: "How long does it take?", a: "Three to six weeks." }]} />
 * ```
 */
import * as React from "react";
import { ArrowRight, MessageCircleQuestion, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type FaqItem = { q: string; a: string };

export type FaqProps = {
  eyebrow?: string;
  title?: string;
  items: FaqItem[];
  layout?: "accordion" | "grid";
  /** A closing card for questions the list doesn't answer. */
  contact?: { title: string; description?: string; action: { label: string; href: string } };
  className?: string;
};

export function Faq({ eyebrow, title, items, layout = "accordion", contact, className }: FaqProps) {
  const grid = layout === "grid";
  return (
    <section className={cn("@container mx-auto w-full max-w-6xl px-5 py-(--space-section)", className)}>
      <div className={cn("grid gap-10", !grid && "@3xl:grid-cols-[1fr_2fr]")}>
        <div className="flex flex-col gap-4">
          {eyebrow && <p className="label text-muted">{eyebrow}</p>}
          {title && <h2 className="display text-(length:--type-heading) text-balance">{title}</h2>}
        </div>
        {grid ? (
          <dl className="grid gap-x-12 gap-y-8 @2xl:grid-cols-2">
            {items.map((item) => (
              <div key={item.q} className="flex flex-col gap-2">
                <dt className="text-base font-medium">{item.q}</dt>
                <dd className="text-sm leading-relaxed text-muted">{item.a}</dd>
              </div>
            ))}
          </dl>
        ) : (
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
        )}
      </div>
      {contact && (
        <div className="mt-12 flex flex-col gap-5 rounded-ui border border-border bg-surface p-(--space-panel) shadow-ui @xl:flex-row @xl:items-center @xl:justify-between">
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
            className="group inline-flex shrink-0 items-center gap-1.5 self-start rounded-control text-sm font-medium text-foreground transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent @xl:self-center"
          >
            {contact.action.label}
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </a>
        </div>
      )}
    </section>
  );
}
