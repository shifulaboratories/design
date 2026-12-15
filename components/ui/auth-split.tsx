/**
 * AuthSplit: a two-column sign-in page. The form side has your brand at the top, the form in
 * the middle and a small footer; the other side is a tinted panel with a customer quote and a
 * few proof points. The panel drops away when the layout is narrower than 768px.
 *
 * Use when: you want sign in, sign up or reset to feel like part of the product's marketing,
 * not a bare form. Put an AuthForm in `children`.
 *
 * Usage:
 * ```tsx
 * <AuthSplit
 *   brand={{ name: "Northwind", logo: <Zap /> }}
 *   quote={{ text: "We closed the books in two days, not ten.", name: "Ana Ruiz", role: "Controller, Lumen" }}
 *   points={["SOC 2 Type II", "99.99% uptime"]}
 * >
 *   <AuthForm />
 * </AuthSplit>
 * ```
 */
import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type AuthSplitProps = {
  brand: { name: string; logo?: React.ReactNode; href?: string };
  children: React.ReactNode;
  quote?: { text: string; name: string; role?: string };
  /** Short reassurances listed on the panel. */
  points?: string[];
  /** Small print under the form, like "© 2026 Northwind". */
  footer?: React.ReactNode;
  /** Put the panel on the left instead. */
  reverse?: boolean;
  className?: string;
};

export function AuthSplit({ brand, children, quote, points = [], footer, reverse = false, className }: AuthSplitProps) {
  const brandMark = (
    <span className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
      {brand.logo && (
        <span aria-hidden className="grid size-7 place-items-center rounded-[calc(var(--radius)*0.6)] bg-primary text-primary-foreground [&>svg]:size-4">
          {brand.logo}
        </span>
      )}
      {brand.name}
    </span>
  );
  return (
    <div className={cn("@container w-full bg-background text-foreground", className)}>
      <div className={cn("grid min-h-[inherit] @3xl:grid-cols-2", reverse && "@3xl:[&>*:first-child]:order-2")}>
        <div className="flex flex-col px-6 py-6 @lg:px-10">
          {brand.href ? (
            <a href={brand.href} className="w-fit rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
              {brandMark}
            </a>
          ) : (
            brandMark
          )}
          <div className="flex flex-1 items-center justify-center py-10">{children}</div>
          {footer && <div className="text-xs text-muted">{footer}</div>}
        </div>

        <div className="relative hidden overflow-hidden border-border bg-surface-2 @3xl:flex @3xl:flex-col @3xl:justify-end @3xl:border-l">
          <div aria-hidden className="absolute -right-24 -top-24 size-72 rounded-full bg-accent/15 blur-3xl" />
          <div className="relative p-10">
            {quote && (
              <figure>
                <blockquote className="display text-2xl leading-snug text-foreground">“{quote.text}”</blockquote>
                <figcaption className="mt-5 text-sm">
                  <span className="font-semibold text-foreground">{quote.name}</span>
                  {quote.role && <span className="text-muted"> · {quote.role}</span>}
                </figcaption>
              </figure>
            )}
            {points.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-2">
                {points.map((p) => (
                  <li key={p} className="flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground">
                    <Check aria-hidden className="size-3.5 text-success" />
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
