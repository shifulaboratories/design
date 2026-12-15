/**
 * HeroCentered: a centred hero with an eyebrow, a large headline, a description, two actions,
 * an optional trust line and a wide media slot underneath that fades into the next section.
 *
 * Use when: a landing page leads with one strong statement and a big screenshot, video or
 * illustration below it, rather than text beside an image.
 *
 * Usage:
 * ```tsx
 * <HeroCentered
 *   eyebrow="Websites · CRMs · Automation"
 *   title="Stop running the business from your inbox"
 *   description="We build the systems that move the work for you."
 *   primary={{ label: "Book a call", href: "/contact" }}
 *   secondary={{ label: "See the work", href: "/work" }}
 *   trust={["Fixed price", "Live in weeks", "You own everything"]}
 *   media={<img src="/screens/ops.png" alt="Ops dashboard" />}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type HeroCenteredProps = {
  eyebrow?: string;
  title: string;
  description: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Short reassurances shown with check marks under the actions. */
  trust?: string[];
  /** A wide visual under the copy. */
  media?: React.ReactNode;
  /** Fade the bottom of the media into the page background. */
  fade?: boolean;
  className?: string;
};

export function HeroCentered({
  eyebrow,
  title,
  description,
  primary,
  secondary,
  trust,
  media,
  fade = true,
  className,
}: HeroCenteredProps) {
  return (
    <section className={cn("relative mx-auto flex max-w-6xl flex-col items-center px-5 pt-20 md:pt-28", !media && "pb-20", className)}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(ellipse_at_top,var(--accent)_0%,transparent_65%)] opacity-[0.12]"
      />
      <div className="flex max-w-3xl flex-col items-center gap-6 text-center">
        {eyebrow && <p className="label rounded-pill border border-border bg-surface px-3 py-1 text-muted">{eyebrow}</p>}
        <h1 className="display text-4xl leading-[1.04] text-balance md:text-7xl">{title}</h1>
        <p className="max-w-xl text-base leading-relaxed text-muted text-pretty md:text-lg">{description}</p>
        {(primary || secondary) && (
          <div className="flex flex-wrap justify-center gap-3">
            {primary && (
              <a href={primary.href} className={buttonVariants({ size: "lg" })}>
                {primary.label}
                <ArrowRight className="size-4" />
              </a>
            )}
            {secondary && (
              <a href={secondary.href} className={buttonVariants({ size: "lg", variant: "outline" })}>
                {secondary.label}
              </a>
            )}
          </div>
        )}
        {trust && trust.length > 0 && (
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted">
            {trust.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check aria-hidden className="size-4 text-success" />
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>
      {media && (
        <div className="relative mt-14 w-full md:mt-20">
          <div className="overflow-hidden rounded-t-ui border border-b-0 border-border bg-surface p-2 shadow-ui [&_img]:block [&_img]:w-full [&_img]:rounded-[calc(var(--radius)*0.7)]">
            {media}
          </div>
          {fade && (
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background to-transparent" />
          )}
        </div>
      )}
    </section>
  );
}
