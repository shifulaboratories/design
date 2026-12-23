import { libraryThemes, themes, type Theme, type ThemeTokens } from "./themes";

/**
 * Light and dark versions of a theme, for the preview toolbar.
 * Paired themes (Soft ↔ Soft Night) switch to their real partner. A theme
 * with no partner gets an approximate one: its accent, radius and type on
 * the neutral greys of Soft or Soft Night, flagged with `approximate`.
 */

const PAIRS: Record<string, string> = {
  soft: "soft-night",
  porcelain: "porcelain-night",
};
for (const [a, b] of Object.entries(PAIRS)) PAIRS[b] = a;

const NEUTRAL_KEYS = [
  "background",
  "surface",
  "surface-2",
  "foreground",
  "muted",
  "border",
  "primary",
  "primary-foreground",
  "success",
  "warning",
  "danger",
  "shadow",
] as const satisfies readonly (keyof ThemeTokens)[];

export type ModedTheme = Theme & { approximate?: boolean };

export function themeInMode(theme: Theme, mode: "light" | "dark"): ModedTheme {
  if (theme.mode === mode) return theme;
  const partner = PAIRS[theme.slug] && themes.find((t) => t.slug === PAIRS[theme.slug]);
  if (partner) return partner;
  const base = libraryThemes.find((t) => t.slug === (mode === "dark" ? "soft-night" : "soft"))!;
  const tokens = { ...theme.tokens };
  for (const key of NEUTRAL_KEYS) tokens[key] = base.tokens[key];
  return {
    ...theme,
    slug: `${theme.slug}-${mode}`,
    name: `${theme.name} (${mode}, approximate)`,
    mode,
    tokens,
    approximate: true,
  };
}
