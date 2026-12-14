import type { CSSProperties } from "react";

/**
 * Theme tokens for the Shifu Design Library.
 *
 * Every component reads only these CSS variables, so swapping a theme
 * restyles every component at once. Add a theme by adding an entry here.
 */

export type ThemeTokens = {
  background: string;
  surface: string;
  "surface-2": string;
  foreground: string;
  muted: string;
  border: string;
  primary: string;
  "primary-foreground": string;
  accent: string;
  "accent-foreground": string;
  success: string;
  warning: string;
  danger: string;
  radius: string;
  "pill-radius": string;
  "control-radius": string;
  shadow: string;
  "display-font": string;
  "body-font": string;
  "mono-font": string;
  "display-tracking": string;
  "display-weight": string;
  "label-font": string;
  "label-transform": string;
  "label-tracking": string;
  "label-size": string;
};

export type Theme = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  mode: "light" | "dark";
  /** Google Fonts to load when you use this theme in your own project. */
  fonts: { name: string; role: string }[];
  tokens: ThemeTokens;
};

const INSTRUMENT = "var(--font-instrument-sans), 'Instrument Sans', system-ui, sans-serif";
const INSTRUMENT_SERIF = "var(--font-instrument-serif), 'Instrument Serif', Georgia, serif";
const GEIST = "var(--font-geist), 'Geist', system-ui, sans-serif";
const INTER = "var(--font-inter), 'Inter', system-ui, sans-serif";
const MONO = "var(--font-jetbrains-mono), 'JetBrains Mono', ui-monospace, monospace";

export const themes: Theme[] = [
  {
    slug: "soft",
    name: "Soft",
    tagline: "Rounded and clean",
    description:
      "Quiet greys, white cards on soft inset panels, pill buttons and generous radius. The everyday default for product sites and tools.",
    mode: "light",
    fonts: [
      { name: "Inter", role: "Display and body" },
      { name: "JetBrains Mono", role: "Numbers and code" },
    ],
    tokens: {
      background: "#fafafa",
      surface: "#ffffff",
      "surface-2": "#f3f3f4",
      foreground: "#18181b",
      muted: "#71717a",
      border: "rgb(24 24 27 / 0.08)",
      primary: "#18181b",
      "primary-foreground": "#fafafa",
      accent: "#ff5a1f",
      "accent-foreground": "#ffffff",
      success: "#16a34a",
      warning: "#d97706",
      danger: "#dc2626",
      radius: "14px",
      "pill-radius": "999px",
      "control-radius": "999px",
      shadow: "0 1px 2px rgb(24 24 27 / 0.04), 0 2px 8px -2px rgb(24 24 27 / 0.06)",
      "display-font": INTER,
      "body-font": INTER,
      "mono-font": MONO,
      "display-tracking": "-0.035em",
      "display-weight": "600",
      "label-font": INTER,
      "label-transform": "none",
      "label-tracking": "-0.005em",
      "label-size": "0.75rem",
    },
  },
  {
    slug: "soft-night",
    name: "Soft Night",
    tagline: "Rounded and clean, after dark",
    description:
      "The Soft theme on graphite. Same radius and pill controls, with lifted surfaces instead of shadows.",
    mode: "dark",
    fonts: [
      { name: "Inter", role: "Display and body" },
      { name: "JetBrains Mono", role: "Numbers and code" },
    ],
    tokens: {
      background: "#1b1c1f",
      surface: "#232428",
      "surface-2": "#2a2b30",
      foreground: "#f4f4f5",
      muted: "#a1a1aa",
      border: "rgb(244 244 245 / 0.08)",
      primary: "#f4f4f5",
      "primary-foreground": "#18181b",
      accent: "#ff6a33",
      "accent-foreground": "#18181b",
      success: "#4ade80",
      warning: "#fbbf24",
      danger: "#f87171",
      radius: "14px",
      "pill-radius": "999px",
      "control-radius": "999px",
      shadow: "0 0 0 1px rgb(255 255 255 / 0.02), 0 4px 16px -6px rgb(0 0 0 / 0.5)",
      "display-font": INTER,
      "body-font": INTER,
      "mono-font": MONO,
      "display-tracking": "-0.035em",
      "display-weight": "600",
      "label-font": INTER,
      "label-transform": "none",
      "label-tracking": "-0.005em",
      "label-size": "0.75rem",
    },
  },
  {
    slug: "porcelain",
    name: "Porcelain",
    tagline: "Crisp and quiet, for AI products",
    description:
      "Cool white, ring-lit cards instead of borders, one blue signal colour and small, dense type. Built for agent UIs, dashboards and tools that should feel calm while a lot is happening.",
    mode: "light",
    fonts: [
      { name: "Inter", role: "Display and body" },
      { name: "JetBrains Mono", role: "Numbers, files and code" },
    ],
    tokens: {
      background: "#f5f6f8",
      surface: "#ffffff",
      "surface-2": "#eff1f4",
      foreground: "#1d2026",
      muted: "#697080",
      border: "rgb(29 32 38 / 0.07)",
      primary: "#1d2026",
      "primary-foreground": "#ffffff",
      accent: "#2f6bff",
      "accent-foreground": "#ffffff",
      success: "#16a05a",
      warning: "#d4760a",
      danger: "#e23d3f",
      radius: "16px",
      "pill-radius": "999px",
      "control-radius": "999px",
      shadow: "0 0 0 1px rgb(29 32 38 / 0.06), 0 1px 2px rgb(29 32 38 / 0.05), 0 6px 16px -8px rgb(29 32 38 / 0.1)",
      "display-font": INTER,
      "body-font": INTER,
      "mono-font": MONO,
      "display-tracking": "-0.03em",
      "display-weight": "600",
      "label-font": INTER,
      "label-transform": "none",
      "label-tracking": "-0.003em",
      "label-size": "0.75rem",
    },
  },
  {
    slug: "porcelain-night",
    name: "Porcelain Night",
    tagline: "Crisp and quiet, after dark",
    description:
      "Porcelain on soft graphite. Surfaces lift with a faint inner ring rather than a border, and the blue brightens so it still reads at night.",
    mode: "dark",
    fonts: [
      { name: "Inter", role: "Display and body" },
      { name: "JetBrains Mono", role: "Numbers, files and code" },
    ],
    tokens: {
      background: "#16171a",
      surface: "#1f2024",
      "surface-2": "#26282d",
      foreground: "#f1f2f4",
      muted: "#989eaa",
      border: "rgb(241 242 244 / 0.08)",
      primary: "#f1f2f4",
      "primary-foreground": "#16171a",
      accent: "#5b8dff",
      "accent-foreground": "#0c1020",
      success: "#3ecf7a",
      warning: "#f3a531",
      danger: "#f25a5d",
      radius: "16px",
      "pill-radius": "999px",
      "control-radius": "999px",
      shadow: "0 0 0 1px rgb(255 255 255 / 0.07), 0 1px 2px rgb(0 0 0 / 0.3), 0 8px 20px -10px rgb(0 0 0 / 0.6)",
      "display-font": INTER,
      "body-font": INTER,
      "mono-font": MONO,
      "display-tracking": "-0.03em",
      "display-weight": "600",
      "label-font": INTER,
      "label-transform": "none",
      "label-tracking": "-0.003em",
      "label-size": "0.75rem",
    },
  },
  {
    slug: "brief",
    name: "Brief",
    tagline: "Calm, dense product UI",
    description:
      "White cards nested in soft grey trays, one confident cobalt, tight Inter headlines and tabular numbers. For dashboards, deal and case pipelines, and the landing pages that sell them.",
    mode: "light",
    fonts: [
      { name: "Inter", role: "Display and body" },
      { name: "JetBrains Mono", role: "Numbers and code" },
    ],
    tokens: {
      background: "#f6f6f7",
      surface: "#ffffff",
      "surface-2": "#efeff1",
      foreground: "#0f1115",
      muted: "#6b6f78",
      border: "rgb(15 17 21 / 0.09)",
      primary: "#2557f5",
      "primary-foreground": "#ffffff",
      accent: "#2557f5",
      "accent-foreground": "#ffffff",
      success: "#15803d",
      warning: "#c2570c",
      danger: "#dc2626",
      radius: "14px",
      "pill-radius": "999px",
      "control-radius": "12px",
      shadow: "0 1px 0 rgb(15 17 21 / 0.04), 0 1px 3px rgb(15 17 21 / 0.06), 0 6px 16px -8px rgb(15 17 21 / 0.08)",
      "display-font": INTER,
      "body-font": INTER,
      "mono-font": MONO,
      "display-tracking": "-0.045em",
      "display-weight": "600",
      "label-font": INTER,
      "label-transform": "none",
      "label-tracking": "0em",
      "label-size": "0.75rem",
    },
  },
  {
    slug: "shifu",
    name: "Shifu",
    tagline: "The shifulab.com look",
    description:
      "Near-black ground, warm paper ink, one hot orange. Square corners, mono labels in caps. The look of shifulab.com.",
    mode: "dark",
    fonts: [
      { name: "Instrument Sans", role: "Display and body" },
      { name: "JetBrains Mono", role: "Labels and code" },
    ],
    tokens: {
      background: "#101010",
      surface: "#171716",
      "surface-2": "#1f1f1d",
      foreground: "#f1efea",
      muted: "rgb(241 239 234 / 0.6)",
      border: "rgb(241 239 234 / 0.14)",
      primary: "#f1efea",
      "primary-foreground": "#101010",
      accent: "#ff4d00",
      "accent-foreground": "#101010",
      success: "#7bd88f",
      warning: "#f5b84a",
      danger: "#ff6b5a",
      radius: "0px",
      "pill-radius": "0px",
      "control-radius": "0px",
      shadow: "none",
      "display-font": INSTRUMENT,
      "body-font": INSTRUMENT,
      "mono-font": MONO,
      "display-tracking": "-0.035em",
      "display-weight": "500",
      "label-font": MONO,
      "label-transform": "uppercase",
      "label-tracking": "0.16em",
      "label-size": "0.6875rem",
    },
  },
  {
    slug: "paper",
    name: "Paper",
    tagline: "Soft product UI",
    description:
      "Off-white canvas, white cards that float on soft shadows, cobalt actions. Built for dashboards and SaaS marketing pages.",
    mode: "light",
    fonts: [
      { name: "Geist", role: "Display and body" },
      { name: "JetBrains Mono", role: "Numbers and code" },
    ],
    tokens: {
      background: "#f4f4f2",
      surface: "#ffffff",
      "surface-2": "#f7f7f5",
      foreground: "#141414",
      muted: "#6f6f6b",
      border: "rgb(20 20 20 / 0.08)",
      primary: "#3452ff",
      "primary-foreground": "#ffffff",
      accent: "#3452ff",
      "accent-foreground": "#ffffff",
      success: "#1f9d55",
      warning: "#c27803",
      danger: "#d93a2b",
      radius: "12px",
      "pill-radius": "999px",
      "control-radius": "10px",
      shadow: "0 1px 2px rgb(20 20 20 / 0.04), 0 4px 16px -4px rgb(20 20 20 / 0.08)",
      "display-font": GEIST,
      "body-font": GEIST,
      "mono-font": MONO,
      "display-tracking": "-0.04em",
      "display-weight": "600",
      "label-font": GEIST,
      "label-transform": "none",
      "label-tracking": "0em",
      "label-size": "0.75rem",
    },
  },
  {
    slug: "ledger",
    name: "Ledger",
    tagline: "Editorial and calm",
    description:
      "Cream stock, serif headlines, forest green ink for emphasis. For publications, notes and anything that should read like print.",
    mode: "light",
    fonts: [
      { name: "Instrument Serif", role: "Display" },
      { name: "Instrument Sans", role: "Body" },
      { name: "JetBrains Mono", role: "Labels" },
    ],
    tokens: {
      background: "#f2ede2",
      surface: "#f8f4ea",
      "surface-2": "#ebe4d4",
      foreground: "#1d1b16",
      muted: "#6b6555",
      border: "rgb(29 27 22 / 0.16)",
      primary: "#1d1b16",
      "primary-foreground": "#f8f4ea",
      accent: "#1f5d46",
      "accent-foreground": "#f8f4ea",
      success: "#2f7a4f",
      warning: "#a86a12",
      danger: "#a8392b",
      radius: "4px",
      "pill-radius": "999px",
      "control-radius": "4px",
      shadow: "none",
      "display-font": INSTRUMENT_SERIF,
      "body-font": INSTRUMENT,
      "mono-font": MONO,
      "display-tracking": "-0.01em",
      "display-weight": "400",
      "label-font": MONO,
      "label-transform": "uppercase",
      "label-tracking": "0.12em",
      "label-size": "0.6875rem",
    },
  },
  {
    slug: "signal",
    name: "Signal",
    tagline: "Night-mode tooling",
    description:
      "Ink-blue dark, lime signal colour, rounded but tight. For developer tools, terminals and status pages.",
    mode: "dark",
    fonts: [
      { name: "Geist", role: "Display and body" },
      { name: "JetBrains Mono", role: "Labels and code" },
    ],
    tokens: {
      background: "#0b0e14",
      surface: "#121722",
      "surface-2": "#19202d",
      foreground: "#e6ebf2",
      muted: "#8b95a7",
      border: "rgb(230 235 242 / 0.1)",
      primary: "#c2f24a",
      "primary-foreground": "#0b0e14",
      accent: "#c2f24a",
      "accent-foreground": "#0b0e14",
      success: "#4ade80",
      warning: "#fbbf24",
      danger: "#f87171",
      radius: "8px",
      "pill-radius": "999px",
      "control-radius": "8px",
      shadow: "0 0 0 1px rgb(255 255 255 / 0.02), 0 8px 24px -8px rgb(0 0 0 / 0.6)",
      "display-font": GEIST,
      "body-font": GEIST,
      "mono-font": MONO,
      "display-tracking": "-0.03em",
      "display-weight": "600",
      "label-font": MONO,
      "label-transform": "uppercase",
      "label-tracking": "0.08em",
      "label-size": "0.6875rem",
    },
  },
];

export const defaultTheme = themes[0];

export function getTheme(slug: string | undefined): Theme {
  return themes.find((t) => t.slug === slug) ?? defaultTheme;
}

/** Inline style object that applies a theme to a subtree. */
export function themeStyle(theme: Theme): CSSProperties {
  const style: Record<string, string> = {};
  for (const [key, value] of Object.entries(theme.tokens)) {
    style[`--${key}`] = value;
  }
  style.colorScheme = theme.mode;
  return style as CSSProperties;
}

/** Strip the site's next/font variables so the CSS works in any project. */
export function portable(value: string) {
  return value.replace(/var\(--font-[a-z-]+\),\s*/g, "");
}

/** The CSS a project pastes into its globals.css to use a theme. */
export function themeToCss(theme: Theme): string {
  const vars = Object.entries(theme.tokens)
    .map(([key, value]) => `  --${key}: ${portable(value)};`)
    .join("\n");
  return `/* Shifu Design Library — ${theme.name} theme */
:root {
${vars}
}

${THEME_INLINE_CSS}`;
}

/** Maps the tokens to Tailwind v4 utilities (bg-surface, rounded-ui, font-display…). */
export const THEME_INLINE_CSS = `@theme inline {
  --color-background: var(--background);
  --color-surface: var(--surface);
  --color-surface-2: var(--surface-2);
  --color-foreground: var(--foreground);
  --color-muted: var(--muted);
  --color-border: var(--border);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-danger: var(--danger);
  --radius-ui: var(--radius);
  --radius-pill: var(--pill-radius);
  --radius-control: var(--control-radius);
  --shadow-ui: var(--shadow);
  --font-display: var(--display-font);
  --font-sans: var(--body-font);
  --font-mono: var(--mono-font);
}

@utility label {
  font-family: var(--label-font);
  text-transform: var(--label-transform);
  letter-spacing: var(--label-tracking);
  font-size: var(--label-size);
  line-height: 1rem;
}

@utility label-case {
  font-family: var(--label-font);
  text-transform: var(--label-transform);
  letter-spacing: var(--label-tracking);
}

@utility display {
  font-family: var(--display-font);
  letter-spacing: var(--display-tracking);
  font-weight: var(--display-weight);
  line-height: 1.02;
}`;
