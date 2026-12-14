/**
 * BentoFeatures: a section heading plus a bento grid of feature cards with mixed spans.
 * Each card can carry a small `visual` shown in a grey inset tray above its title.
 *
 * Use when: a landing page needs 4–6 product features with tiny illustrative previews, not just icons.
 *
 * Usage:
 *   <BentoFeatures
 *     eyebrow="Features"
 *     title="Everything in one place."
 *     titleMuted="Nothing to stitch together."
 *     features={[{ title: "Live pipeline", body: "See every job by stage.", span: 2, visual: <MyChart /> }]}
 *   />
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type BentoFeature = {
  title: string;
  body: string;
  /** Small preview rendered in the grey tray at the top of the card. */
  visual?: React.ReactNode;
  /** Columns spanned on large screens (grid is 3 wide). */
  span?: 1 | 2;
  /** Span two rows on large screens. */
  tall?: boolean;
};

export type BentoFeaturesProps = {
  eyebrow?: string;
  /** First line of the headline, in full colour. */
  title?: string;
  /** Second line of the headline, in muted colour. */
  titleMuted?: string;
  description?: string;
  features: BentoFeature[];
  className?: string;
};

export function BentoFeatures({ eyebrow, title, titleMuted, description, features, className }: BentoFeaturesProps) {
  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-20", className)}>
      {(eyebrow || title || description) && (
        <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && (
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1 text-xs font-medium text-muted shadow-ui">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              {eyebrow}
            </span>
          )}
          {(title || titleMuted) && (
            <h2 className="display text-3xl leading-[1.05] text-balance md:text-5xl">
              {title}
              {titleMuted && <span className="block text-muted">{titleMuted}</span>}
            </h2>
          )}
          {description && <p className="max-w-xl text-[15px] leading-relaxed text-muted">{description}</p>}
        </div>
      )}
      <div className="rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5">
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-flow-dense lg:grid-cols-3">
          {features.map((f) => (
            <li
              key={f.title}
              className={cn(
                "flex flex-col gap-3 rounded-ui border border-border bg-surface p-2 shadow-ui",
                f.span === 2 && "sm:col-span-2",
                f.tall && "lg:row-span-2",
              )}
            >
              {f.visual && (
                <div
                  className={cn(
                    "flex min-h-36 items-center justify-center overflow-hidden rounded-[calc(var(--radius)-6px)] bg-surface-2 p-4",
                    f.tall && "lg:flex-1",
                  )}
                >
                  {f.visual}
                </div>
              )}
              <div className="flex flex-col gap-1 px-2 pb-2">
                <h3 className="text-[15px] font-semibold tracking-tight">{f.title}</h3>
                <p className="text-[13px] leading-relaxed text-muted">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
