/**
 * HeroProduct: a two-column hero with a badge link, headline, description, email capture or buttons,
 * and a row of avatar proof, beside a product shot in a browser-style frame.
 *
 * Use when: the top of a landing page needs to show the product (or a dashboard you built) next to
 * the pitch, and capture an email or send people to one action.
 *
 * Usage:
 * ```tsx
 * <HeroProduct
 *   badge={{ label: "New: CRM audits", href: "/audit" }}
 *   title="Your ops, minus the busywork"
 *   description="We build the site, the CRM and the automations that tie them together."
 *   primary={{ label: "Book a call", href: "/contact" }}
 *   media={<img src="/dashboard.png" alt="Pipeline dashboard" />}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type HeroProductProps = {
  /** Small pill link above the headline. */
  badge?: { label: string; href: string };
  title: string;
  /** Part of the title to set in the accent colour. Must appear in title. */
  highlight?: string;
  description: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Replace the buttons with an email field that posts to this action. */
  emailCapture?: { action: string; buttonLabel?: string; placeholder?: string };
  /** Social proof under the actions: initials or images, and a line of text. */
  proof?: { people: { name: string; image?: string }[]; text: string };
  /** The product shot: an <img>, a video, or a composed component. */
  media: React.ReactNode;
  /** URL shown in the frame's address bar. Set to null to drop the frame chrome. */
  frameUrl?: string | null;
  className?: string;
};

function Title({ title, highlight }: { title: string; highlight?: string }) {
  if (!highlight || !title.includes(highlight)) return <>{title}</>;
  const [before, after] = title.split(highlight);
  return (
    <>
      {before}
      <span className="text-accent">{highlight}</span>
      {after}
    </>
  );
}

export function HeroProduct({
  badge,
  title,
  highlight,
  description,
  primary,
  secondary,
  emailCapture,
  proof,
  media,
  frameUrl = "app.example.com",
  className,
}: HeroProductProps) {
  return (
    <section className={cn("mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-[1fr_1.15fr]", className)}>
      <div className="flex flex-col items-start gap-6">
        {badge && (
          <a
            href={badge.href}
            className="group inline-flex items-center gap-2 rounded-pill border border-border bg-surface py-1 pl-3 pr-2 text-xs font-medium shadow-ui transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="size-1.5 rounded-pill bg-accent" aria-hidden />
            {badge.label}
            <ArrowRight aria-hidden className="size-3.5 text-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </a>
        )}
        <h1 className="display text-4xl leading-[1.05] text-balance md:text-6xl">
          <Title title={title} highlight={highlight} />
        </h1>
        <p className="max-w-lg text-base leading-relaxed text-muted md:text-lg">{description}</p>

        {emailCapture ? (
          <form action={emailCapture.action} method="post" className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="hero-product-email">
              Email address
            </label>
            <input
              id="hero-product-email"
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder={emailCapture.placeholder ?? "you@company.com"}
              className="h-[calc(var(--control-height,2.5rem)*1.2)] flex-1 rounded-control border border-border bg-surface px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <button type="submit" className={buttonVariants({ size: "lg" })}>
              {emailCapture.buttonLabel ?? "Get started"}
              <ArrowRight className="size-4" />
            </button>
          </form>
        ) : (
          (primary || secondary) && (
            <div className="flex flex-wrap gap-3">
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
          )
        )}

        {proof && (
          <div className="flex items-center gap-3">
            <ul className="flex -space-x-2" aria-hidden>
              {proof.people.slice(0, 5).map((p) => (
                <li
                  key={p.name}
                  className="grid size-8 place-items-center overflow-hidden rounded-pill border-2 border-background bg-surface-2 text-[11px] font-semibold text-foreground"
                >
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt="" className="size-full object-cover" />
                  ) : (
                    p.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                  )}
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted">{proof.text}</p>
          </div>
        )}
      </div>

      <div className="relative">
        <div className="overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
          {frameUrl !== null && (
            <div className="flex items-center gap-3 border-b border-border bg-surface-2 px-4 py-2.5" aria-hidden>
              <span className="flex gap-1.5">
                <span className="size-2.5 rounded-pill bg-border" />
                <span className="size-2.5 rounded-pill bg-border" />
                <span className="size-2.5 rounded-pill bg-border" />
              </span>
              <span className="mx-auto truncate rounded-pill bg-background px-3 py-0.5 text-[11px] text-muted">{frameUrl}</span>
              <span className="w-10" />
            </div>
          )}
          <div className="[&>img]:block [&>img]:w-full">{media}</div>
        </div>
      </div>
    </section>
  );
}
