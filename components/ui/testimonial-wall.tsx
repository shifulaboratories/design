/**
 * TestimonialWall: a masonry wall of customer quote cards, with an optional metric chip on each.
 * Testimonial is one large quote on its own.
 *
 * Use when: a landing page needs social proof from many customers at once, with a measurable result per quote.
 *
 * Usage:
 *   <TestimonialWall
 *     title="Teams that switched."
 *     titleMuted="And stayed."
 *     items={[{ quote: "We stopped losing candidates.", name: "Ada Park", role: "Head of Talent", company: "Northwind", metric: "Cut onboarding from 9 days to 2" }]}
 *   />
 */
import * as React from "react";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";

export type TestimonialWallItem = {
  quote: string;
  name: string;
  role?: string;
  company?: string;
  /** A short measurable outcome, highlighted above the quote. */
  metric?: string;
};

export type TestimonialWallProps = {
  eyebrow?: string;
  title?: string;
  /** Second headline line, in muted colour. */
  titleMuted?: string;
  description?: string;
  /** Custom heading node; replaces eyebrow/title/description when set. */
  heading?: React.ReactNode;
  items: TestimonialWallItem[];
  className?: string;
};

const tints = [
  "bg-[#fde4e4] text-[#b42318]",
  "bg-[#dde8fd] text-[#1d4ed8]",
  "bg-[#dcf3e4] text-[#166534]",
  "bg-[#ede4fd] text-[#6d28d9]",
  "bg-[#fdebd8] text-[#9a3412]",
  "bg-[#d8f1f4] text-[#155e75]",
];

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h + c.charCodeAt(0)) % tints.length;
  return tints[h];
}

export function TestimonialWall({ eyebrow, title, titleMuted, description, heading, items, className }: TestimonialWallProps) {
  return (
    <section className={cn("@container mx-auto w-full max-w-6xl px-5 py-(--space-section)", className)}>
      {heading ??
        ((eyebrow || title || description) && (
          <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center gap-4 text-center">
            {eyebrow && <p className="label text-muted">{eyebrow}</p>}
            {(title || titleMuted) && (
              <h2 className="display text-(length:--type-title) leading-[1.05] text-balance">
                {title}
                {titleMuted && <span className="block text-muted">{titleMuted}</span>}
              </h2>
            )}
            {description && <p className="max-w-xl text-[15px] leading-relaxed text-muted">{description}</p>}
          </div>
        ))}
      <ul className="columns-1 gap-3 @xl:columns-2 @4xl:columns-3">
        {items.map((t, i) => (
          <li key={i} className="mb-3 break-inside-avoid">
            <figure className="flex flex-col gap-4 rounded-ui border border-border bg-surface p-5 shadow-ui">
              {t.metric && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-pill bg-success/10 py-1 pr-2.5 pl-1 text-xs font-medium text-success">
                  <span className="flex size-5 items-center justify-center rounded-full bg-success/15">
                    <TrendingUp className="size-3" aria-hidden />
                  </span>
                  {t.metric}
                </span>
              )}
              <blockquote className="text-[14px] leading-relaxed text-foreground">
                <p>&ldquo;{t.quote}&rdquo;</p>
              </blockquote>
              <figcaption className="flex items-center gap-3 border-t border-border pt-4">
                <span
                  className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", tintFor(t.name))}
                  aria-hidden
                >
                  {initials(t.name)}
                </span>
                <span className="min-w-0 text-[13px] leading-tight">
                  <span className="block truncate font-semibold">{t.name}</span>
                  {(t.role || t.company) && (
                    <span className="block truncate text-xs text-muted">{[t.role, t.company].filter(Boolean).join(", ")}</span>
                  )}
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One large quote with attribution, for between two sections. */
export function Testimonial({
  quote,
  name,
  role,
  className,
}: {
  quote: string;
  name: string;
  role: string;
  className?: string;
}) {
  return (
    <figure className={cn("@container mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-(--space-section)", className)}>
      <span className="display text-6xl leading-none text-accent" aria-hidden>
        &ldquo;
      </span>
      <blockquote className="display -mt-6 text-(length:--type-heading) text-pretty">{quote}</blockquote>
      <figcaption className="flex items-center gap-3">
        <Avatar name={name} size={40} />
        <div>
          <p className="text-sm font-medium">{name}</p>
          <p className="label text-muted">{role}</p>
        </div>
      </figcaption>
    </figure>
  );
}
