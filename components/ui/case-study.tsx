/**
 * CaseStudy: a before/after story for one client. Challenge and fix on the left; metrics move from
 * a muted "before" value to a bold "after" value on the right, with a quote and the tools used.
 *
 * Use when: a services or product page needs proof from one named project, with measurable results.
 *
 * Usage:
 *   <CaseStudy
 *     client="Northside Plumbing"
 *     title="From sticky notes to a CRM that books its own jobs"
 *     challenge="Leads came in by phone, text and web form, and a third were never called back."
 *     solution="One intake form feeding a CRM, with automatic follow-ups and a dispatcher board."
 *     metrics={[{ label: "Response time", before: "2 days", after: "12 min" }]}
 *   />
 */
import * as React from "react";
import { ArrowRight, Quote } from "lucide-react";
import { cn } from "@/lib/utils";

export type CaseMetric = {
  label: string;
  before: string;
  after: string;
  /** Short change chip, like "-94%" or "3x". */
  delta?: string;
};

export type CaseStudyProps = {
  eyebrow?: string;
  client: string;
  /** One line about the client, like "Residential plumbing · 14 vans". */
  clientMeta?: string;
  /** Logo or monogram; defaults to the client's initials. */
  logo?: React.ReactNode;
  title: string;
  challenge: string;
  solution: string;
  metrics: CaseMetric[];
  quote?: { text: string; name: string; role?: string };
  /** Tools used, shown as chips. */
  stack?: string[];
  link?: { label: string; href: string };
  className?: string;
};

const initials = (s: string) =>
  s
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export function CaseStudy({
  eyebrow = "Case study",
  client,
  clientMeta,
  logo,
  title,
  challenge,
  solution,
  metrics,
  quote,
  stack = [],
  link,
  className,
}: CaseStudyProps) {
  return (
    <section className={cn("@container mx-auto w-full max-w-6xl px-5 py-(--space-section)", className)}>
      <div className="grid grid-cols-1 gap-(--space-gap) rounded-ui border border-border bg-surface p-(--space-panel) shadow-ui @4xl:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-surface-2 text-sm font-semibold">
              {logo ?? initials(client)}
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold">{client}</span>
              {clientMeta && <span className="text-xs text-muted">{clientMeta}</span>}
            </div>
            {eyebrow && <span className="label ml-auto text-muted">{eyebrow}</span>}
          </div>
          <h3 className="display text-(length:--type-heading) leading-[1.1] text-balance">{title}</h3>
          <dl className="grid gap-5 text-[14px] leading-relaxed @xl:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <dt className="label text-muted">Before</dt>
              <dd className="text-muted">{challenge}</dd>
            </div>
            <div className="flex flex-col gap-1.5">
              <dt className="label text-accent">What we built</dt>
              <dd>{solution}</dd>
            </div>
          </dl>
          {stack.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Tools used">
              {stack.map((s) => (
                <li key={s} className="rounded-pill border border-border px-2.5 py-0.5 text-xs text-muted">
                  {s}
                </li>
              ))}
            </ul>
          )}
          {link && (
            <a href={link.href} className="group inline-flex w-fit items-center gap-1.5 text-sm font-medium text-accent">
              {link.label}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </a>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <ul className="flex flex-col gap-2 rounded-ui bg-surface-2 p-2">
            {metrics.map((m) => (
              <li key={m.label} className="flex flex-col gap-2 rounded-[calc(var(--radius)-4px)] bg-surface p-4 shadow-ui">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted">{m.label}</span>
                  {m.delta && (
                    <span className="rounded-pill bg-success/12 px-2 py-0.5 text-[11px] font-medium text-success tabular-nums">{m.delta}</span>
                  )}
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-base text-muted line-through decoration-muted/40 tabular-nums">{m.before}</span>
                  <ArrowRight className="size-3.5 shrink-0 self-center text-muted" aria-label="to" />
                  <span className="display text-3xl tabular-nums">{m.after}</span>
                </div>
              </li>
            ))}
          </ul>
          {quote && (
            <figure className="flex flex-col gap-3 px-2 pt-2">
              <Quote className="size-5 text-accent" aria-hidden />
              <blockquote className="text-[15px] leading-relaxed text-pretty">{quote.text}</blockquote>
              <figcaption className="text-xs text-muted">
                <span className="font-medium text-foreground">{quote.name}</span>
                {quote.role && <> · {quote.role}</>}
              </figcaption>
            </figure>
          )}
        </div>
      </div>
    </section>
  );
}
