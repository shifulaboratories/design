"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { getTheme, themes } from "@/lib/themes";
import { Swatch, ThemeScope } from "./preview-theme";

/**
 * Frames a full example site with its own theme switcher. Starts in the
 * theme the example was designed in; switching here doesn't change the
 * site-wide preview theme.
 */
export function ShowcaseFrame({
  designedIn,
  label,
  children,
}: {
  designedIn: string;
  label: string;
  children: React.ReactNode;
}) {
  const [slug, setSlug] = React.useState(designedIn);
  const theme = getTheme(slug);
  return (
    <div className="border border-border">
      <div className="flex flex-col gap-3 border-b border-border p-3 md:flex-row md:items-center md:justify-between">
        <p className="label px-1 text-muted">
          {label} · <span className="text-foreground">{theme.name}</span>
          {slug === designedIn && <span className="text-accent"> · original</span>}
        </p>
        <div role="radiogroup" aria-label="Example theme" className="flex flex-wrap gap-1.5">
          {themes.map((t) => {
            const active = t.slug === slug;
            return (
              <button
                key={t.slug}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSlug(t.slug)}
                className={cn(
                  "flex h-8 items-center gap-2 border px-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  active ? "border-foreground" : "border-border hover:border-muted",
                )}
              >
                <Swatch theme={t} />
                <span className={cn("label", active ? "text-foreground" : "text-muted")}>{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <ThemeScope theme={theme} className="overflow-hidden">
        {children}
      </ThemeScope>
    </div>
  );
}
