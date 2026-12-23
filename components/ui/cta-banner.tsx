/**
 * CtaBanner: the closing call to action, filled with the accent colour. CtaCentered is the quieter
 * version: a centred panel with two buttons, the people you'd talk to and small print.
 *
 * Use when: ending a page with one clear next step. Use CtaCentered when the page already uses a
 * lot of accent colour.
 *
 * Usage:
 * ```tsx
 * <CtaBanner title="Hand off the busywork." action={{ label: "Book a call", href: "/contact" }} />
 * <CtaCentered title="Ready when you are" primary={{ label: "Book a call", href: "/contact" }} note="No slides." />
 * ```
 */
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export function CtaBanner({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action: { label: string; href: string };
  className?: string;
}) {
  return (
    <section className={cn("@container mx-auto w-full max-w-6xl px-5 py-[calc(var(--space-section)*0.8)]", className)}>
      <div className="relative flex flex-col items-start gap-6 overflow-hidden rounded-ui bg-accent p-(--space-panel) text-accent-foreground @2xl:flex-row @2xl:items-end @2xl:justify-between">
        <div className="relative z-10 flex max-w-2xl flex-col gap-3">
          <h2 className="display text-(length:--type-title) text-balance">{title}</h2>
          {description && <p className="text-base text-pretty opacity-95">{description}</p>}
        </div>
        <a
          href={action.href}
          className={cn(
            buttonVariants({ size: "lg" }),
            "relative z-10 bg-accent-foreground text-accent hover:opacity-90",
          )}
        >
          {action.label}
          <ArrowRight className="size-4" />
        </a>
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          className="pointer-events-none absolute -top-10 -right-10 size-64 opacity-15"
        >
          <path d="M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z" fill="currentColor" />
        </svg>
      </div>
    </section>
  );
}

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
    <section className={cn("@container mx-auto w-full max-w-6xl px-5 py-[calc(var(--space-section)*0.8)]", className)}>
      <div className="relative isolate overflow-hidden rounded-ui border border-border bg-surface px-(--space-panel) py-(--space-section) text-center shadow-ui">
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
          <h2 className="display text-(length:--type-title) leading-[1.08] text-balance">{title}</h2>
          {description && <p className="max-w-lg text-base leading-relaxed text-pretty text-muted">{description}</p>}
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
