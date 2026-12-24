"use client";
/**
 * Navbar: site header with links, optional dropdown panels of described links, sign-in, one CTA and
 * a phone menu. Sits edge to edge, or floats as a rounded bar.
 *
 * Use when: any marketing site needs its top navigation. Give a link `groups` to open a panel.
 *
 * Usage:
 * ```tsx
 * <Navbar
 *   brand="Northwind"
 *   links={[
 *     { label: "Services", groups: [{ title: "Build", links: [{ label: "Websites", href: "/websites" }] }] },
 *     { label: "Pricing", href: "/pricing" },
 *   ]}
 *   cta={{ label: "Book a call", href: "/contact" }}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export type NavbarLink = {
  label: string;
  href: string;
  description?: string;
  icon?: React.ReactNode;
};

export type NavbarItem = {
  label: string;
  /** A plain link. Give either href or groups. */
  href?: string;
  /** Columns of links shown in the panel. */
  groups?: { title: string; links: NavbarLink[] }[];
  /** Optional card at the end of the panel, like a featured guide. */
  feature?: { eyebrow?: string; title: string; description?: string; href: string };
};

export type NavbarProps = {
  brand: React.ReactNode;
  brandHref?: string;
  links: NavbarItem[];
  cta?: { label: string; href: string };
  signIn?: { label: string; href: string };
  /** Detach the bar from the page edge as a rounded, floating bar. */
  floating?: boolean;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function Navbar({ brand, brandHref = "/", links, cta, signIn, floating, className }: NavbarProps) {
  const [open, setOpen] = React.useState<number | null>(null);
  const [mobile, setMobile] = React.useState(false);
  const ref = React.useRef<HTMLElement>(null);
  const id = React.useId();

  React.useEffect(() => {
    if (open === null && !mobile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setMobile(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, mobile]);

  return (
    <header ref={ref} className={cn("@container relative z-30", floating ? "px-4 pt-4" : "border-b border-border bg-background", className)}>
      <nav aria-label="Main" className={cn(
          "mx-auto flex h-16 max-w-6xl items-center gap-6 px-5",
          floating && "h-14 rounded-ui border border-border bg-surface shadow-ui",
        )}>
        <a href={brandHref} className={cn("rounded-control text-sm font-semibold tracking-tight", focus)}>
          {brand}
        </a>

        <ul className="hidden flex-1 items-center gap-1 @3xl:flex">
          {links.map((item, i) => (
            <li key={item.label}>
              {item.groups ? (
                <button
                  type="button"
                  aria-expanded={open === i}
                  aria-controls={`${id}-panel-${i}`}
                  onClick={() => setOpen(open === i ? null : i)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-control px-3 text-sm transition-colors hover:bg-surface-2",
                    open === i ? "text-foreground" : "text-muted hover:text-foreground",
                    focus,
                  )}
                >
                  {item.label}
                  <ChevronDown
                    aria-hidden
                    className={cn("size-3.5 transition-transform motion-reduce:transition-none", open === i && "rotate-180")}
                  />
                </button>
              ) : (
                <a
                  href={item.href}
                  className={cn(
                    "inline-flex h-9 items-center rounded-control px-3 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-foreground",
                    focus,
                  )}
                >
                  {item.label}
                </a>
              )}
            </li>
          ))}
        </ul>

        <div className="ml-auto hidden items-center gap-2 @3xl:flex">
          {signIn && (
            <a href={signIn.href} className={buttonVariants({ variant: "ghost", size: "sm" })}>
              {signIn.label}
            </a>
          )}
          {cta && (
            <a href={cta.href} className={buttonVariants({ size: "sm" })}>
              {cta.label}
              <ArrowRight className="size-3.5" />
            </a>
          )}
        </div>

        <button
          type="button"
          aria-expanded={mobile}
          aria-controls={`${id}-mobile`}
          aria-label={mobile ? "Close menu" : "Open menu"}
          onClick={() => setMobile((m) => !m)}
          className={cn("ml-auto grid size-10 place-items-center rounded-control hover:bg-surface-2 @3xl:hidden", focus)}
        >
          {mobile ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      {links.map((item, i) =>
        item.groups ? (
          <div
            key={item.label}
            id={`${id}-panel-${i}`}
            hidden={open !== i}
            className={cn(
              "absolute top-full bg-surface shadow-ui",
              floating ? "inset-x-4 mx-auto mt-2 max-w-6xl rounded-ui border border-border" : "inset-x-0 border-b border-border",
              open === i ? "hidden @3xl:block" : "hidden",
            )}
          >
            <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 @3xl:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
              {item.groups.map((g) => (
                <div key={g.title} className="flex flex-col gap-3">
                  <p className="label text-muted">{g.title}</p>
                  <ul className="flex flex-col gap-1">
                    {g.links.map((l) => (
                      <li key={l.href + l.label}>
                        <a
                          href={l.href}
                          className={cn(
                            "group -mx-3 flex gap-3 rounded-[calc(var(--radius)*0.7)] px-3 py-2.5 transition-colors hover:bg-surface-2",
                            focus,
                          )}
                        >
                          {l.icon && (
                            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-[calc(var(--radius)*0.6)] border border-border bg-background text-accent [&_svg]:size-4">
                              {l.icon}
                            </span>
                          )}
                          <span className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium text-foreground">{l.label}</span>
                            {l.description && <span className="text-xs leading-snug text-muted">{l.description}</span>}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {item.feature && (
                <a
                  href={item.feature.href}
                  className={cn(
                    "group flex flex-col justify-end gap-2 rounded-ui border border-border bg-surface-2 p-5 transition-colors hover:border-accent",
                    focus,
                  )}
                >
                  {item.feature.eyebrow && <span className="label text-accent">{item.feature.eyebrow}</span>}
                  <span className="display text-lg leading-tight">{item.feature.title}</span>
                  {item.feature.description && <span className="text-xs text-muted">{item.feature.description}</span>}
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-foreground">
                    Read more
                    <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                </a>
              )}
            </div>
          </div>
        ) : null,
      )}

      <div id={`${id}-mobile`} hidden={!mobile} className={cn(
          "@3xl:hidden",
          floating ? "mt-2 rounded-ui border border-border bg-surface shadow-ui" : "border-t border-border bg-background",
        )}>
        <div className="flex max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto px-5 py-4">
          {links.map((item) =>
            item.groups ? (
              <details key={item.label} className="group border-b border-border">
                <summary
                  className={cn(
                    "flex cursor-pointer list-none items-center justify-between rounded-[calc(var(--radius)*0.7)] py-3 text-base font-medium [&::-webkit-details-marker]:hidden",
                    focus,
                  )}
                >
                  {item.label}
                  <ChevronDown aria-hidden className="size-4 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <ul className="flex flex-col gap-1 pb-3">
                  {item.groups.flatMap((g) => g.links).map((l) => (
                    <li key={l.href + l.label}>
                      <a href={l.href} className={cn("block rounded-[calc(var(--radius)*0.7)] px-2 py-2 text-sm text-muted hover:bg-surface-2 hover:text-foreground", focus)}>
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className={cn("block border-b border-border py-3 text-base font-medium", focus)}
              >
                {item.label}
              </a>
            ),
          )}
          <div className="mt-4 flex flex-col gap-2">
            {cta && (
              <a href={cta.href} className={buttonVariants({ size: "lg", className: "w-full" })}>
                {cta.label}
                <ArrowRight className="size-4" />
              </a>
            )}
            {signIn && (
              <a href={signIn.href} className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
                {signIn.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
