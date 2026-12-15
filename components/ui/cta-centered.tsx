/**
 * CtaCentered: a closing call to action in a bordered panel, centred, with a headline, a line of copy,
 * two buttons, an optional people stack and a soft grid backdrop.
 *
 * Use when: ending a page with one clear next step in a quieter style than the accent-filled CtaBanner,
 * or when the page already uses the accent heavily.
 *
 * Usage:
 * ```tsx
 * <CtaCentered
 *   title="Ready to hand off the busywork?"
 *   description="Tell us what eats your week. We'll map what can run on its own."
 *   primary={{ label: "Book a call", href: "/contact" }}
 *   secondary={{ label: "See pricing", href: "/pricing" }}
 *   note="Free 30-minute call. No slides."
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type CtaCenteredProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Small print under the buttons. */
  note?: string;
  /** Initials or names of the people the visitor would talk to. */
  people?: string[];
  className?: string;
};

export function CtaCentered({ eyebrow, title, description, primary, secondary, note, people, className }: CtaCenteredProps) {
  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-16", className)}>
      <div className="relative isolate overflow-hidden rounded-ui border border-border bg-surface px-6 py-16 text-center shadow-ui md:py-20">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 opacity-60 [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
        />
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-5">
          {people && people.length > 0 && (
            <ul className="flex -space-x-2" aria-hidden>
              {people.slice(0, 4).map((p) => (
                <li
                  key={p}
                  className="grid size-10 place-items-center rounded-pill border-2 border-surface bg-surface-2 text-xs font-semibold"
                >
                  {p
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)}
                </li>
              ))}
            </ul>
          )}
          {eyebrow && <p className="label text-accent">{eyebrow}</p>}
          <h2 className="display text-3xl leading-[1.08] text-balance md:text-5xl">{title}</h2>
          {description && <p className="max-w-lg text-base leading-relaxed text-muted">{description}</p>}
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <a href={primary.href} className={buttonVariants({ size: "lg" })}>
              {primary.label}
              <ArrowRight className="size-4" />
            </a>
            {secondary && (
              <a href={secondary.href} className={buttonVariants({ size: "lg", variant: "outline", className: "bg-surface" })}>
                {secondary.label}
              </a>
            )}
          </div>
          {note && <p className="text-xs text-muted">{note}</p>}
        </div>
      </div>
    </section>
  );
}
