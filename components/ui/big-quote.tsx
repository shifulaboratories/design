/**
 * BigQuote: a full-width pull quote set in the display face, with a hanging quote mark, attribution and an optional result figure beside it.
 *
 * Use when: an agency or marketing page wants one client quote to carry a section, magazine style.
 *
 * Usage:
 * ```tsx
 * <BigQuote
 *   quote="They found eleven hours a week we didn't know we were losing."
 *   name="Dana Ruiz"
 *   role="Operations lead, Northwind Dental"
 *   figure={{ value: "11h", label: "saved every week" }}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export function BigQuote({
  quote,
  name,
  role,
  figure,
  className,
}: {
  quote: string;
  name: string;
  role?: string;
  /** A result to set beside the quote, like "11h saved every week". */
  figure?: { value: string; label: string };
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 md:px-8 md:py-24",
        figure && "lg:grid-cols-[3fr_1fr] lg:items-end",
        className,
      )}
    >
      <blockquote className="relative">
        <span
          className="display pointer-events-none absolute -left-1 -top-10 select-none text-[8rem] leading-none text-accent md:-left-14 md:-top-6 md:text-[10rem]"
          aria-hidden
        >
          “
        </span>
        <p className="display relative text-balance text-4xl leading-[1.08] md:text-6xl">{quote}</p>
      </blockquote>
      {figure && (
        <div className="flex flex-col gap-1 border-t border-foreground pt-4 lg:row-span-2">
          <p className="display text-6xl leading-none">{figure.value}</p>
          <p className="label text-muted">{figure.label}</p>
        </div>
      )}
      <figcaption className="flex items-center gap-4">
        <span className="h-px w-10 bg-foreground" aria-hidden />
        <span className="text-sm">
          <span className="font-medium">{name}</span>
          {role && <span className="text-muted"> · {role}</span>}
        </span>
      </figcaption>
    </figure>
  );
}
