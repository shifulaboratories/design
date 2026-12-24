/**
 * Fluid type and spacing. Each value grows smoothly between a 20rem and a 64rem wide container,
 * so a component fits a sidebar, a grid column and a full page with no breakpoint for its sizes.
 *
 * They are measured in cqi (1% of the nearest @container's width), so put `@container` on a
 * component's root and use them on anything inside it. With no container around, cqi means the window.
 *
 *   text-(length:--type-title)   p-(--space-panel)   gap-(--space-gap)
 *
 * The rem part keeps them growing with the reader's own text size. app/globals.css has a copy for
 * the site (tests/responsive.test.ts keeps the two the same). Every theme installs them, and so does
 * any component that uses them.
 */
export const fluidTokens = {
  /** The headline of a page: 36 to 72px. */
  "type-hero": "clamp(2.25rem, 1.23rem + 5.11cqi, 4.5rem)",
  /** A section's heading: 28 to 48px. */
  "type-title": "clamp(1.75rem, 1.18rem + 2.84cqi, 3rem)",
  /** A heading inside a card, a big quote: 22 to 36px. */
  "type-heading": "clamp(1.375rem, 0.977rem + 1.99cqi, 2.25rem)",
  /** The number on a stat card: 22 to 30px. */
  "type-figure": "clamp(1.375rem, 1.15rem + 1.14cqi, 1.875rem)",
  /** The paragraph under a headline: 16 to 18px. */
  "type-lead": "clamp(1rem, 0.943rem + 0.284cqi, 1.125rem)",
  /** Above and below a page section: 48 to 80px. */
  "space-section": "clamp(3rem, 2.09rem + 4.55cqi, 5rem)",
  /** Inside a large card or panel: 20 to 40px. */
  "space-panel": "clamp(1.25rem, 0.682rem + 2.84cqi, 2.5rem)",
  /** Inside a small card or tile: 14 to 20px. */
  "space-card": "clamp(0.875rem, 0.705rem + 0.852cqi, 1.25rem)",
  /** Between columns: 20 to 48px. */
  "space-gap": "clamp(1.25rem, 0.455rem + 3.98cqi, 3rem)",
} as const;

export type FluidToken = keyof typeof fluidTokens;

/** The fluid tokens a component's source uses, for its registry entry. */
export function fluidTokensIn(source: string): Partial<Record<FluidToken, string>> {
  return Object.fromEntries(Object.entries(fluidTokens).filter(([name]) => source.includes(`--${name}`)));
}

/** As CSS declarations, one per line. */
export const fluidCss = (indent = "  ") =>
  Object.entries(fluidTokens)
    .map(([name, value]) => `${indent}--${name}: ${value};`)
    .join("\n");
