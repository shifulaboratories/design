/**
 * A centred hero with a tight two-tone headline, one glowing CTA with a footnote, optional chips and a product tray below.
 *
 * Use when: a product landing page opens with a bold promise and a screenshot-style preview of the app.
 *
 * Usage:
 * ```tsx
 * <SplitHero
 *   title={["Every install on one board.", "Every crew on time."]}
 *   description="Quotes, permits and crews in one place."
 *   cta={{ label: "Book a demo", href: "/demo" }}
 *   footnote="20 minutes. No setup."
 *   visual={<YourAppPreview />}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type SplitHeroProps = {
  /** Headline lines. The first is full-strength, later lines are muted. */
  title: string[];
  description?: string;
  cta?: { label: string; href: string };
  /** Small line under the CTA, like "15 minutes. Free." */
  footnote?: string;
  /** Slot under the CTA, e.g. <AssuranceChips />. */
  chips?: React.ReactNode;
  /** Large preview rendered in a rounded grey tray below the copy. */
  visual?: React.ReactNode;
  className?: string;
};

export function SplitHero({ title, description, cta, footnote, chips, visual, className }: SplitHeroProps) {
  return (
    <section className={cn("w-full px-4 pt-16 pb-12 sm:px-6 sm:pt-24", className)}>
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <h1 className="display text-[2.6rem] leading-[0.98] text-balance sm:text-6xl md:text-7xl">
          {title.map((line, i) => (
            <span key={line} className={cn("block", i === 0 ? "text-foreground" : "text-muted")}>
              {line}
            </span>
          ))}
        </h1>

        {description && (
          <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-muted sm:text-lg">{description}</p>
        )}

        {cta && (
          <a
            href={cta.href}
            className={cn(
              "group/cta mt-9 inline-flex h-14 items-center gap-4 whitespace-nowrap rounded-control bg-primary pl-6 pr-2 text-[17px] font-medium text-primary-foreground",
              "ring-[5px] ring-primary/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_10px_24px_-8px_var(--color-primary)]",
              "transition-[box-shadow,transform] duration-150 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_14px_30px_-8px_var(--color-primary)] active:translate-y-px",
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
            )}
          >
            {cta.label}
            <span
              aria-hidden
              className="inline-flex size-10 items-center justify-center rounded-[11px] bg-primary-foreground text-primary shadow-[0_1px_2px_rgb(0_0_0/0.12)]"
            >
              <ArrowRight className="size-5 transition-transform duration-150 group-hover/cta:translate-x-0.5 motion-reduce:transition-none" strokeWidth={2.25} />
            </span>
          </a>
        )}

        {footnote && <p className="mt-3 text-[13px] text-muted">{footnote}</p>}

        {chips && <div className="mt-8 flex w-full justify-center">{chips}</div>}
      </div>

      {visual && (
        <div className="mx-auto mt-12 max-w-5xl rounded-[calc(var(--radius)+10px)] border border-border bg-surface-2 p-1.5 sm:mt-14 sm:p-2">
          {visual}
        </div>
      )}
    </section>
  );
}
