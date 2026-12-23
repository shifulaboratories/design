/**
 * Hero: the top of a page. Headline, copy and actions, laid out on the left with an optional visual
 * beside it, or centred with an optional wide visual underneath. BrowserFrame wraps a product shot
 * in window chrome.
 *
 * Use when: any landing page or marketing site needs its opening section.
 *
 * Usage:
 * ```tsx
 * <Hero
 *   align="center"
 *   title={["Every job on one board.", "Every crew on time."]}
 *   description="Quotes, permits and crews in one place."
 *   primary={{ label: "Book a demo", href: "/demo" }}
 *   proof={["Fixed price", "Live in weeks"]}
 *   media={<BrowserFrame><img src="/app.png" alt="Job board" /></BrowserFrame>}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type HeroProps = {
  eyebrow?: string;
  /** Small pill link above the headline, for news or a launch. */
  badge?: { label: string; href: string };
  /** One string, or one string per line. */
  title: string | string[];
  description: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Replace the buttons with an email field that posts to this action. */
  emailCapture?: { action: string; buttonLabel?: string; placeholder?: string };
  /** Short reassurances with check marks under the actions. */
  proof?: string[];
  /** Visual in the right column. Left-aligned layout only. */
  aside?: React.ReactNode;
  /** Wide visual under the copy. */
  media?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function Hero({
  eyebrow,
  badge,
  title,
  description,
  primary,
  secondary,
  emailCapture,
  proof,
  aside,
  media,
  align = "left",
  className,
}: HeroProps) {
  const centered = align === "center";
  const lines = Array.isArray(title) ? title : [title];
  const emailId = React.useId();
  return (
    <section className={cn("@container mx-auto w-full max-w-6xl px-5 py-[calc(var(--space-section)*1.4)]", className)}>
      <div className={cn("grid grid-cols-1 items-center gap-(--space-gap)", !centered && aside && "@3xl:grid-cols-[1.3fr_1fr]")}>
        <div className={cn("flex flex-col gap-7", centered && "mx-auto max-w-4xl items-center text-center")}>
          {badge && (
            <a
              href={badge.href}
              className={cn(
                "group inline-flex items-center gap-2 self-start rounded-pill border border-border bg-surface py-1 pr-2 pl-3 text-xs font-medium transition-colors hover:border-accent",
                centered && "self-center",
                focusRing,
              )}
            >
              {badge.label}
              <ArrowRight aria-hidden className="size-3.5 text-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </a>
          )}
          {eyebrow && <p className="label text-muted">{eyebrow}</p>}
          <h1 className="display text-(length:--type-hero) text-balance">
            {lines.map((line, i) => (
              <span key={i} className={cn("block", i > 0 && centered && "text-muted")}>
                {line}
              </span>
            ))}
          </h1>
          <p className="max-w-xl text-(length:--type-lead) leading-relaxed text-muted">{description}</p>
          {emailCapture ? (
            <form action={emailCapture.action} method="post" className="flex w-full max-w-md flex-col gap-2 @md:flex-row">
              <label className="sr-only" htmlFor={emailId}>
                Email address
              </label>
              <input
                id={emailId}
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder={emailCapture.placeholder ?? "you@company.com"}
                className="h-[calc(var(--control-height,2.5rem)*1.2)] @md:flex-1 rounded-control border border-border bg-surface px-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
              <button type="submit" className={buttonVariants({ size: "lg" })}>
                {emailCapture.buttonLabel ?? "Get started"}
                <ArrowRight className="size-4" />
              </button>
            </form>
          ) : (
            (primary || secondary) && (
              <div className={cn("flex flex-wrap gap-3 @max-2xs:[&>a]:h-auto @max-2xs:[&>a]:shrink @max-2xs:[&>a]:py-3 @max-2xs:[&>a]:whitespace-normal", centered && "justify-center")}>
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
          {proof && proof.length > 0 && (
            <ul className={cn("flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted", centered && "justify-center")}>
              {proof.map((p) => (
                <li key={p} className="flex items-center gap-1.5">
                  <Check aria-hidden className="size-4 text-success" />
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>
        {!centered && aside && <div className="min-w-0">{aside}</div>}
      </div>
      {media && <div className="mt-(--space-section)">{media}</div>}
    </section>
  );
}

/** Window chrome around a product shot: an <img>, a video or a composed component. */
export function BrowserFrame({ url, children, className }: { url?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-ui border border-border bg-surface shadow-ui", className)}>
      <div className="flex h-9 items-center gap-1.5 border-b border-border bg-surface-2 px-4" aria-hidden>
        <span className="size-2.5 rounded-pill bg-border" />
        <span className="size-2.5 rounded-pill bg-border" />
        <span className="size-2.5 rounded-pill bg-border" />
        {url && <span className="mx-auto truncate pr-9 text-[11px] text-muted">{url}</span>}
      </div>
      <div className="[&>img]:block [&>img]:w-full">{children}</div>
    </div>
  );
}
