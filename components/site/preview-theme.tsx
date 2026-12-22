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
 * Picks one of the featured themes. Follows the site-wide preview theme unless
 * `value` is given. A current theme outside the featured four (say, one saved
 * on an earlier visit) is listed too, so the right name always shows.
 */
export function ThemePicker({ value, className }: { value?: Theme; className?: string }) {
  const site = usePreviewTheme();
  const theme = value ?? site.theme;
  const options = featuredThemes.includes(theme) ? featuredThemes : [theme, ...featuredThemes];
  return (
    <select
      aria-label="Preview theme"
      value={theme.slug}
      onChange={(e) => site.setTheme(e.target.value)}
      className={cn(
        "h-9 border border-border bg-background px-2 text-sm text-foreground transition-colors hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        className,
      )}
    >
      {options.map((t) => (
        <option key={t.slug} value={t.slug}>
          {t.name}
        </option>
      ))}
    </select>
  );
}
