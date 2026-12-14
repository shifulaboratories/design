import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export function Navbar({
  brand,
  brandHref = "/",
  links,
  cta,
  floating,
  className,
}: {
  brand: React.ReactNode;
  brandHref?: string;
  links: { label: string; href: string }[];
  cta?: { label: string; href: string };
  /** Detach the bar from the page edge as a rounded, floating pill. */
  floating?: boolean;
  className?: string;
}) {
  return (
    <header className={cn(floating ? "px-4 pt-4" : "border-b border-border", className)}>
      <nav
        className={cn(
          "mx-auto flex h-14 max-w-6xl items-center gap-8 px-5",
          floating && "rounded-ui border border-border bg-surface/80 shadow-ui backdrop-blur",
        )}
      >
        <a href={brandHref} className="rounded-control text-sm font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {brand}
        </a>
        <ul className="hidden flex-1 items-center gap-6 md:flex">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} className="label rounded-control text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        {cta && (
          <a href={cta.href} className={buttonVariants({ variant: "outline", size: "sm", className: "ml-auto md:ml-0" })}>
            {cta.label}
            <ArrowRight className="size-3.5" />
          </a>
        )}
      </nav>
    </header>
  );
}
