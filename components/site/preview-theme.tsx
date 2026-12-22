"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { defaultTheme, featuredThemes, getTheme, themeStyle, type Theme } from "@/lib/themes";

const STORAGE_KEY = "sd-preview-theme-v2";

type Ctx = { theme: Theme; setTheme: (slug: string) => void };
const PreviewThemeContext = React.createContext<Ctx>({ theme: defaultTheme, setTheme: () => {} });

export function PreviewThemeProvider({ children }: { children: React.ReactNode }) {
  const [slug, setSlug] = React.useState(defaultTheme.slug);

  React.useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from storage once
    if (saved) setSlug(saved);
  }, []);

  const setTheme = React.useCallback((next: string) => {
    setSlug(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = React.useMemo(() => ({ theme: getTheme(slug), setTheme }), [slug, setTheme]);
  return <PreviewThemeContext.Provider value={value}>{children}</PreviewThemeContext.Provider>;
}

export function usePreviewTheme() {
  return React.useContext(PreviewThemeContext);
}

/** Applies a theme's tokens to everything inside it. */
export function ThemeScope({
  theme,
  className,
  style,
  children,
}: {
  theme: Theme;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <div
      data-theme={theme.slug}
      className={cn("bg-background font-sans text-foreground", className)}
      style={{ ...themeStyle(theme), ...style }}
    >
      {children}
    </div>
  );
}

/** A ThemeScope that follows the site-wide preview theme. */
export function PreviewScope(props: Omit<React.ComponentProps<typeof ThemeScope>, "theme">) {
  const { theme } = usePreviewTheme();
  return <ThemeScope theme={theme} {...props} />;
}

/**
 * Swatches for the featured themes. Follows the site-wide preview theme unless
 * `value` and `onChange` are given. A current theme outside the featured four
 * (say, one saved on an earlier visit) is listed too, so something is always selected.
 */
export function ThemePicker({
  size = "sm",
  className,
  value,
  onChange,
}: {
  size?: "sm" | "lg";
  className?: string;
  value?: Theme;
  onChange?: (slug: string) => void;
}) {
  const site = usePreviewTheme();
  const theme = value ?? site.theme;
  const setTheme = onChange ?? site.setTheme;
  const options = featuredThemes.some((t) => t.slug === theme.slug) ? featuredThemes : [theme, ...featuredThemes];
  return (
    <div role="radiogroup" aria-label="Preview theme" className={cn("flex items-center", size === "lg" ? "flex-wrap gap-2" : "min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none] sm:gap-1", className)}>
      {options.map((t) => {
        const active = t.slug === theme.slug;
        return (
          <button
            key={t.slug}
            type="button"
            role="radio"
            aria-checked={active}
            title={`${t.name} theme`}
            onClick={() => setTheme(t.slug)}
            className={cn(
              "group relative flex shrink-0 items-center gap-2 border transition-colors",
              size === "lg" ? "h-10 px-3" : "h-8 px-1.5 sm:px-2",
              active ? "border-foreground" : "border-border hover:border-muted",
            )}
          >
            <Swatch theme={t} />
            {size === "lg" ? (
              <span className={cn("label", active ? "text-foreground" : "text-muted")}>{t.name}</span>
            ) : (
              <span className="sr-only">{t.name}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Swatch({ theme, className }: { theme: Theme; className?: string }) {
  return (
    <span className={cn("flex h-4 overflow-hidden border border-border", className)} aria-hidden>
      <span className="w-2" style={{ background: theme.tokens.background }} />
      <span className="w-2" style={{ background: theme.tokens.foreground }} />
      <span className="w-2" style={{ background: theme.tokens.accent }} />
    </span>
  );
}
