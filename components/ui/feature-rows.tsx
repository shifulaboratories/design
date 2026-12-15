/**
 * FeatureRows: features as alternating rows, copy on one side and a visual on the other, each with an
 * eyebrow, heading, description, a checklist of points and an optional link.
 *
 * Use when: explaining three or four big capabilities in depth with a screenshot or diagram each,
 * like "the website", "the CRM" and "the automations". For many small features, use FeatureGrid.
 *
 * Usage:
 * ```tsx
 * <FeatureRows
 *   rows={[{
 *     eyebrow: "CRM", title: "Every lead lands in one place",
 *     description: "Forms, calls and email all create the same record.",
 *     points: ["Dedupes by email and phone", "Assigns an owner"],
 *     media: <img src="/crm.png" alt="CRM record" />,
 *   }]}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type FeatureRow = {
  eyebrow?: string;
  title: string;
  description: string;
  points?: string[];
  link?: { label: string; href: string };
  /** The visual for this row: an <img>, a video or a composed component. */
  media: React.ReactNode;
};

export type FeatureRowsProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  rows: FeatureRow[];
  /** Put the first row's media on the left instead of the right. */
  startWithMedia?: boolean;
  className?: string;
};

export function FeatureRows({ eyebrow, title, description, rows, startWithMedia, className }: FeatureRowsProps) {
  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-20", className)}>
      {(eyebrow || title || description) && (
        <div className="mx-auto mb-16 flex max-w-2xl flex-col items-center gap-3 text-center">
          {eyebrow && <p className="label text-accent">{eyebrow}</p>}
          {title && <h2 className="display text-3xl leading-[1.1] text-balance md:text-5xl">{title}</h2>}
          {description && <p className="text-base leading-relaxed text-muted">{description}</p>}
        </div>
      )}
      <div className="flex flex-col gap-20 md:gap-28">
        {rows.map((row, i) => {
          const mediaFirst = (i % 2 === 0) === !!startWithMedia;
          return (
            <article key={row.title} className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
              <div className={cn("flex flex-col gap-4", mediaFirst && "md:order-2")}>
                {row.eyebrow && <p className="label text-muted">{row.eyebrow}</p>}
                <h3 className="display text-2xl leading-tight text-balance md:text-3xl">{row.title}</h3>
                <p className="text-base leading-relaxed text-muted">{row.description}</p>
                {row.points && row.points.length > 0 && (
                  <ul className="mt-2 flex flex-col gap-2.5">
                    {row.points.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-sm">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-pill bg-accent/12 text-accent">
                          <Check aria-hidden className="size-3" />
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>
                )}
                {row.link && (
                  <a
                    href={row.link.href}
                    className="group mt-2 inline-flex items-center gap-1.5 self-start rounded-control text-sm font-medium text-foreground transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {row.link.label}
                    <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </a>
                )}
              </div>
              <div
                className={cn(
                  "overflow-hidden rounded-ui border border-border bg-surface-2 p-3 shadow-ui [&_img]:block [&_img]:w-full [&_img]:rounded-[calc(var(--radius)*0.7)]",
                  mediaFirst && "md:order-1",
                )}
              >
                {row.media}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
