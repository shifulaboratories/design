/**
 * SiteFooter: brand, tagline and link columns, with optional contact link, signup slot, social
 * links, legal row and a giant wordmark.
 *
 * Use when: closing any marketing site. Pass only brand, groups and legal for a small footer.
 *
 * Usage:
 * ```tsx
 * <SiteFooter
 *   brand="Northwind"
 *   tagline="Websites, CRMs and automations."
 *   groups={[{ title: "Company", links: [{ label: "About", href: "/about" }] }]}
 *   legal="© 2026 Northwind"
 * />
 * ```
 */
import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type SiteFooterProps = {
  brand: React.ReactNode;
  brandHref?: string;
  tagline?: string;
  groups: { title: string; links: { label: string; href: string; badge?: string }[] }[];
  /** Social profiles. Pass an icon, or the label is shown as text. */
  socials?: { label: string; href: string; icon?: React.ReactNode }[];
  /** A slot under the tagline, like a short email form. */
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

export function SiteFooter({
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
}: SiteFooterProps) {
  return (
    <footer className={cn("@container overflow-hidden border-t border-border bg-background", className)}>
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-(--space-section) @4xl:grid-cols-[1.4fr_2fr]">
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
        <nav aria-label="Footer" className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-x-6 gap-y-8">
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

      {(legal || legalLinks?.length || socials?.length) && (
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 text-xs text-muted @2xl:flex-row @2xl:items-center @2xl:justify-between">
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
      )}

      {wordmark && (
        // Drawn from a data attribute so the decorative word isn't read as page text.
        <div
          aria-hidden
          data-wordmark={wordmark}
          className="display pointer-events-none -mb-[0.22em] select-none px-5 text-center text-[clamp(2.5rem,19cqi,15rem)] leading-none text-foreground/[0.06] before:content-[attr(data-wordmark)]"
        />
      )}
    </footer>
  );
}
