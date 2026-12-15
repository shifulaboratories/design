/**
 * MegaFooter: a large site footer with brand and tagline, an optional email signup, link columns,
 * social links, a legal row and an optional oversized wordmark.
 *
 * Use when: closing a marketing site that has many pages, a newsletter or social profiles.
 * For a small footer with a few link groups, use SiteFooter.
 *
 * Usage:
 * ```tsx
 * <MegaFooter
 *   brand="Shifu"
 *   tagline="Websites, CRMs and automations for service businesses."
 *   groups={[{ title: "Services", links: [{ label: "Websites", href: "/websites" }] }]}
 *   socials={[{ label: "LinkedIn", href: "https://linkedin.com" }]}
 *   legal="© 2026 Shifu Laboratories"
 *   wordmark="shifu"
 * />
 * ```
 */
import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type MegaFooterProps = {
  brand: React.ReactNode;
  brandHref?: string;
  tagline?: string;
  groups: { title: string; links: { label: string; href: string; badge?: string }[] }[];
  /** Social profiles. Pass an icon, or the label is shown as text. */
  socials?: { label: string; href: string; icon?: React.ReactNode }[];
  /** A slot under the tagline, like <NewsletterSignup variant="card" /> or a short form. */
  signup?: React.ReactNode;
  /** Optional contact line, like an email address. */
  contact?: { label: string; href: string };
  legal?: string;
  legalLinks?: { label: string; href: string }[];
  /** Huge display word across the bottom edge. */
  wordmark?: string;
  className?: string;
};

const link = "rounded-control transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function MegaFooter({
  brand,
  brandHref = "/",
  tagline,
  groups,
  socials,
  signup,
  contact,
  legal,
  legalLinks,
  wordmark,
  className,
}: MegaFooterProps) {
  return (
    <footer className={cn("overflow-hidden border-t border-border bg-background", className)}>
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 lg:grid-cols-[1.4fr_2fr]">
        <div className="flex max-w-sm flex-col gap-5">
          <a href={brandHref} className={cn("self-start text-lg font-semibold tracking-tight", link)}>
            {brand}
          </a>
          {tagline && <p className="text-sm leading-relaxed text-muted">{tagline}</p>}
          {contact && (
            <a href={contact.href} className={cn("inline-flex items-center gap-1 self-start text-sm font-medium", link)}>
              {contact.label}
              <ArrowUpRight aria-hidden className="size-3.5" />
            </a>
          )}
          {signup}
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]">
          {groups.map((g) => (
            <div key={g.title} className="flex flex-col gap-3">
              <p className="label text-muted">{g.title}</p>
              <ul className="flex flex-col gap-2.5">
                {g.links.map((l) => (
                  <li key={l.href + l.label} className="flex items-center gap-2">
                    <a href={l.href} className={cn("text-sm", link)}>
                      {l.label}
                    </a>
                    {l.badge && <span className="label rounded-pill bg-accent/12 px-1.5 py-0.5 text-[9px] text-accent">{l.badge}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {legal && <p>{legal}</p>}
            {legalLinks?.map((l) => (
              <a key={l.href + l.label} href={l.href} className={cn("hover:text-foreground", link)}>
                {l.label}
              </a>
            ))}
          </div>
          {socials && socials.length > 0 && (
            <ul className="flex flex-wrap items-center gap-2">
              {socials.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    aria-label={s.icon ? s.label : undefined}
                    rel="noreferrer"
                    target="_blank"
                    className={cn(
                      "inline-flex h-8 items-center justify-center rounded-control border border-border text-foreground transition-colors hover:border-accent hover:text-accent [&_svg]:size-4",
                      s.icon ? "w-8" : "px-3",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    )}
                  >
                    {s.icon ?? s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {wordmark && (
        // Drawn from a data attribute so the decorative word isn't read as page text.
        <div
          aria-hidden
          data-wordmark={wordmark}
          className="display pointer-events-none -mb-[0.22em] select-none px-5 text-center text-[clamp(4rem,19vw,15rem)] leading-none text-foreground/[0.06] before:content-[attr(data-wordmark)]"
        />
      )}
    </footer>
  );
}
