import type { CSSProperties } from "react";
import { getTheme, themeStyle } from "@/lib/themes";

const SANS = "var(--font-instrument-sans), 'Instrument Sans', system-ui, sans-serif";

/**
 * The look of the site itself: the Shifu theme's colours and square corners,
 * in one font family with plain sentence-case labels. Code uses the visitor's
 * own monospace font, so there is nothing extra to download.
 *
 * Previews set their own tokens through ThemeScope, so none of this reaches
 * them. The site's three text sizes live in globals.css.
 */
export const siteStyle: CSSProperties = {
  ...themeStyle(getTheme("shifu")),
  ...({
    "--display-font": SANS,
    "--body-font": SANS,
    "--label-font": SANS,
    "--label-transform": "none",
    "--label-tracking": "0",
    "--label-size": "0.875rem",
    "--mono-font": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  } as CSSProperties),
};
