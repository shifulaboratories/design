/**
 * A floating, rounded site header inset from the page edges, with dropdown-style menu items and a glowing CTA.
 *
 * Use when: a marketing or product landing page needs a calm top bar that sits above a hero like a card.
 *
 * Usage:
 * ```tsx
 * <FloatingNav
 *   brand="Northwind"
 *   items={[{ label: "Product", hasMenu: true }, { label: "Pricing", href: "/pricing" }]}
 *   cta={{ label: "Book a demo", href: "/demo" }}
 * />
 * ```
 */
"use client";

import * as React from "react";
import { ArrowRight, ChevronDown, Layers, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FloatingNavItem = {
  label: string;
  href?: string;
  /** Shows a chevron and renders a button with aria-expanded, ready to wire to a dropdown. */
  hasMenu?: boolean;
};

export type FloatingNavProps = {
  brand: string;
  /** Logo mark. Defaults to a small primary tile with a layers icon. */
  logo?: React.ReactNode;
  brandHref?: string;
  items?: FloatingNavItem[];
  login?: { label: string; href: string } | null;
  cta?: { label: string; href: string };
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const ctaClass = cn(
  "group/cta inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-control bg-primary pl-3 pr-1 text-[13px] font-medium text-primary-foreground",
  "ring-[3px] ring-primary/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_8px_20px_-8px_var(--color-primary)]",
  "transition-shadow duration-150 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_10px_26px_-8px_var(--color-primary)]",
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
);

function CtaTile() {
  return (
    <span
      aria-hidden
      className="inline-flex size-6 items-center justify-center rounded-[7px] bg-primary-foreground text-primary shadow-[0_1px_2px_rgb(0_0_0/0.12)]"
    >
      <ArrowRight className="size-3.5 transition-transform duration-150 group-hover/cta:translate-x-0.5 motion-reduce:transition-none" strokeWidth={2.25} />
    </span>
  );
}

function DefaultLogo() {
  return (
    <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.22)]">
      <Layers className="size-4" strokeWidth={2.25} />
    </span>
  );
}

export function FloatingNav({
  brand,
  logo,
  brandHref = "/",
  items = [],
  login = { label: "Log in", href: "#" },
  cta,
  className,
}: FloatingNavProps) {
  const [open, setOpen] = React.useState(false);
  const menuId = React.useId();

  return (
    <header className={cn("w-full px-3 pt-3 sm:px-5 sm:pt-4", className)}>
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 max-w-6xl items-center gap-4 rounded-ui border border-border bg-surface pl-3 pr-2.5 shadow-ui sm:pl-4"
      >
        <a href={brandHref} className={cn("flex shrink-0 items-center gap-2 rounded-control", focus)}>
          {logo ?? <DefaultLogo />}
          <span className="display text-[17px] text-foreground">{brand}</span>
        </a>

        <ul className="hidden flex-1 items-center justify-center gap-1 md:flex">
          {items.map((item) => (
            <li key={item.label}>
              {item.hasMenu ? (
                <button
                  type="button"
                  aria-expanded={false}
                  aria-haspopup="menu"
                  className={cn(
                    "inline-flex h-9 items-center gap-1 rounded-control px-3 text-[13px] font-medium text-foreground/80 transition-colors hover:bg-surface-2 hover:text-foreground",
                    focus,
                  )}
                >
                  {item.label}
                  <ChevronDown className="size-3.5 text-muted" aria-hidden />
                </button>
              ) : (
                <a
                  href={item.href ?? "#"}
                  className={cn(
                    "inline-flex h-9 items-center rounded-control px-3 text-[13px] font-medium text-foreground/80 transition-colors hover:bg-surface-2 hover:text-foreground",
                    focus,
                  )}
                >
                  {item.label}
                </a>
              )}
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          {login && (
            <a
              href={login.href}
              className={cn(
                "hidden h-9 items-center rounded-control px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-2 sm:inline-flex",
                focus,
              )}
            >
              {login.label}
            </a>
          )}
          {cta && (
            <a href={cta.href} className={cn(ctaClass, "hidden sm:inline-flex")}>
              {cta.label}
              <CtaTile />
            </a>
          )}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-control border border-border text-foreground transition-colors hover:bg-surface-2 md:hidden",
              focus,
            )}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div
          id={menuId}
          className="mx-auto mt-2 max-w-6xl rounded-ui border border-border bg-surface p-2 shadow-ui md:hidden"
        >
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href ?? "#"}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex h-11 items-center justify-between rounded-control px-3 text-sm font-medium text-foreground hover:bg-surface-2",
                    focus,
                  )}
                >
                  {item.label}
                  {item.hasMenu && <ChevronDown className="size-4 -rotate-90 text-muted" aria-hidden />}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-center gap-2 border-t border-border px-1 pt-3 pb-1">
            {login && (
              <a
                href={login.href}
                className={cn(
                  "inline-flex h-9 flex-1 items-center justify-center rounded-control border border-border text-[13px] font-medium text-foreground hover:bg-surface-2",
                  focus,
                )}
              >
                {login.label}
              </a>
            )}
            {cta && (
              <a href={cta.href} className={cn(ctaClass, "flex-1 justify-between")}>
                {cta.label}
                <CtaTile />
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
