import type { CSSProperties } from "react";
import { companyThemes } from "../company/themes";
import { settings } from "../company/settings";

/**
 * The library's themes, as sets of tokens.
 *
 * Every component reads only these CSS variables, so swapping a theme
 * restyles every component at once. Add a theme by adding an entry here,
 * or in company/themes.ts if it belongs to the company running this library.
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
  /** Background image painted over `background` on the page canvas, e.g. a gradient. Default `none`. */
  canvas?: string;
  /** backdrop-filter for `bg-surface` and `bg-surface-2`, e.g. `blur(18px)`. Default `none`. */
  "surface-blur"?: string;
  /** Height of a medium button or input. Small and large scale from it. Default `2.5rem`. */
  "control-height"?: string;
  /** font-variant-numeric for the whole page, e.g. `tabular-nums`. Default `normal`. */
  numeric?: string;
};

/** Values for the optional tokens when a theme leaves them out. */
export const tokenDefaults = {
  canvas: "none",
  "surface-blur": "none",
  "control-height": "2.5rem",
  numeric: "normal",
} as const;

/** A theme's tokens with the optional ones filled in. */
export function themeTokens(theme: Theme): Required<ThemeTokens> {
  return { ...tokenDefaults, ...theme.tokens } as Required<ThemeTokens>;
}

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
const FRAUNCES = "var(--font-fraunces), 'Fraunces', Georgia, serif";
const PLEX = "var(--font-ibm-plex-sans), 'IBM Plex Sans', system-ui, sans-serif";
const PLEX_MONO = "var(--font-ibm-plex-mono), 'IBM Plex Mono', ui-monospace, monospace";
const JAKARTA = "var(--font-plus-jakarta-sans), 'Plus Jakarta Sans', system-ui, sans-serif";
const FIGTREE = "var(--font-figtree), 'Figtree', system-ui, sans-serif";

/** Every theme that comes with the library, on or off. */
export const libraryThemes: Theme[] = [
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
      muted: "#6d6d76",
      border: "rgb(24 24 27 / 0.08)",
      primary: "#18181b",
      "primary-foreground": "#fafafa",
      accent: "#ff5a1f",
      "accent-foreground": "#18181b",
      success: "#0f6f33",
      warning: "#915004",
      danger: "#b91e1e",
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
      accent: "#ff7947",
      "accent-foreground": "#18181b",
      success: "#4ade80",
      warning: "#fbbf24",
      danger: "#f98484",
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
      muted: "#676e7d",
      border: "rgb(29 32 38 / 0.07)",
      primary: "#1d2026",
      "primary-foreground": "#ffffff",
      accent: "#014aff",
      "accent-foreground": "#ffffff",
      success: "#0f6c3d",
      warning: "#905007",
      danger: "#b71b1d",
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
      accent: "#6f9bff",
      "accent-foreground": "#0c1020",
      success: "#3ecf7a",
      warning: "#f3a531",
      danger: "#f58082",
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
    slug: "cobalt",
    name: "Cobalt",
    tagline: "Calm, dense product UI",
    description:
      "White cards nested in soft grey trays, one confident cobalt, tight Inter headlines and tabular numbers. For SaaS dashboards, pipelines and the landing pages that sell them.",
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
      muted: "#696d75",
      border: "rgb(15 17 21 / 0.09)",
      primary: "#164cf4",
      "primary-foreground": "#ffffff",
      accent: "#164cf4",
      "accent-foreground": "#ffffff",
      success: "#126c34",
      warning: "#994509",
      danger: "#b41d1d",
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
    slug: "console",
    name: "Console",
    tagline: "Dense and dark, for ops",
    description:
      "Near-black panels, one violet signal, 6px corners, mono caps labels and tabular numbers. Short controls and tight rows so an internal tool shows a lot without shouting.",
    mode: "dark",
    fonts: [
      { name: "Geist", role: "Display and body" },
      { name: "JetBrains Mono", role: "Labels, IDs and numbers" },
    ],
    tokens: {
      background: "#0b0b0d",
      surface: "#121215",
      "surface-2": "#19191d",
      foreground: "#ececef",
      muted: "#8b8b95",
      border: "rgb(236 236 239 / 0.08)",
      primary: "#ececef",
      "primary-foreground": "#0b0b0d",
      accent: "#8e80f6",
      "accent-foreground": "#0b0b0d",
      success: "#4cc38a",
      warning: "#e5a54b",
      danger: "#ef6464",
      radius: "6px",
      "pill-radius": "5px",
      "control-radius": "6px",
      shadow: "0 0 0 1px rgb(255 255 255 / 0.04), 0 1px 2px rgb(0 0 0 / 0.5)",
      "display-font": GEIST,
      "body-font": GEIST,
      "mono-font": MONO,
      "display-tracking": "-0.03em",
      "display-weight": "500",
      "label-font": MONO,
      "label-transform": "uppercase",
      "label-tracking": "0.06em",
      "label-size": "0.625rem",
      "control-height": "2rem",
      numeric: "tabular-nums slashed-zero",
    },
  },
  {
    slug: "ledger-pro",
    name: "Ledger Pro",
    tagline: "Numbers you can audit",
    description:
      "White sheets on a paper-grey desk, hairline rules instead of shadows, tabular figures everywhere and colour saved for money: green in, red for what failed. For finance, billing and accounting views.",
    mode: "light",
    fonts: [
      { name: "IBM Plex Sans", role: "Display and body" },
      { name: "IBM Plex Mono", role: "Labels and figures" },
    ],
    tokens: {
      background: "#f6f6f3",
      surface: "#ffffff",
      "surface-2": "#f0f0ec",
      foreground: "#0d1321",
      muted: "#5c6370",
      border: "rgb(13 19 33 / 0.11)",
      primary: "#0d1321",
      "primary-foreground": "#ffffff",
      accent: "#1f3fa8",
      "accent-foreground": "#ffffff",
      success: "#076c3d",
      warning: "#885100",
      danger: "#af2527",
      radius: "6px",
      "pill-radius": "4px",
      "control-radius": "6px",
      shadow: "none",
      "display-font": PLEX,
      "body-font": PLEX,
      "mono-font": PLEX_MONO,
      "display-tracking": "-0.025em",
      "display-weight": "500",
      "label-font": PLEX_MONO,
      "label-transform": "uppercase",
      "label-tracking": "0.08em",
      "label-size": "0.6875rem",
      "control-height": "2.25rem",
      numeric: "tabular-nums lining-nums",
    },
  },
  {
    slug: "editorial",
    name: "Editorial",
    tagline: "Big type for agency sites",
    description:
      "Warm white paper, black ink and one red. Large Fraunces headlines, square cards, spaced caps labels and pill buttons. For agency, studio and marketing sites that lead with words.",
    mode: "light",
    fonts: [
      { name: "Fraunces", role: "Display" },
      { name: "Inter", role: "Body and labels" },
      { name: "JetBrains Mono", role: "Code" },
    ],
    tokens: {
      background: "#f7f5f0",
      surface: "#fffdf9",
      "surface-2": "#edeae2",
      foreground: "#121212",
      muted: "#67635b",
      border: "rgb(18 18 18 / 0.14)",
      primary: "#121212",
      "primary-foreground": "#f7f5f0",
      accent: "#b12316",
      "accent-foreground": "#ffffff",
      success: "#246633",
      warning: "#804e08",
      danger: "#a8241c",
      radius: "0px",
      "pill-radius": "999px",
      "control-radius": "999px",
      shadow: "none",
      "display-font": FRAUNCES,
      "body-font": INTER,
      "mono-font": MONO,
      "display-tracking": "-0.035em",
      "display-weight": "400",
      "label-font": INTER,
      "label-transform": "uppercase",
      "label-tracking": "0.14em",
      "label-size": "0.6875rem",
      "control-height": "2.75rem",
    },
  },
  {
    slug: "glass",
    name: "Glass",
    tagline: "Frosted, for SaaS landing pages",
    description:
      "A soft violet-to-sky gradient canvas under frosted, translucent surfaces with a bright top edge. Big radius, pill controls and Plus Jakarta Sans. For modern product launches and landing pages.",
    mode: "light",
    fonts: [
      { name: "Plus Jakarta Sans", role: "Display and body" },
      { name: "JetBrains Mono", role: "Numbers and code" },
    ],
    tokens: {
      background: "#eef0fa",
      surface: "rgb(255 255 255 / 0.58)",
      "surface-2": "rgb(255 255 255 / 0.38)",
      foreground: "#16172b",
      muted: "#5b5f7c",
      border: "rgb(22 23 43 / 0.08)",
      primary: "#16172b",
      "primary-foreground": "#ffffff",
      accent: "#584bcf",
      "accent-foreground": "#ffffff",
      success: "#0a6b4a",
      warning: "#875207",
      danger: "#aa2b3c",
      radius: "20px",
      "pill-radius": "999px",
      "control-radius": "999px",
      shadow: "inset 0 1px 0 rgb(255 255 255 / 0.75), 0 0 0 1px rgb(255 255 255 / 0.45), 0 12px 32px -14px rgb(64 52 150 / 0.25)",
      "display-font": JAKARTA,
      "body-font": JAKARTA,
      "mono-font": MONO,
      "display-tracking": "-0.04em",
      "display-weight": "600",
      "label-font": JAKARTA,
      "label-transform": "none",
      "label-tracking": "0em",
      "label-size": "0.75rem",
      canvas:
        "radial-gradient(55% 45% at 12% 8%, rgb(167 139 250 / 0.5), transparent 70%), radial-gradient(45% 40% at 88% 14%, rgb(56 189 248 / 0.4), transparent 70%), radial-gradient(60% 50% at 55% 100%, rgb(244 114 182 / 0.3), transparent 70%)",
      "surface-blur": "blur(18px) saturate(160%)",
    },
  },
  {
    slug: "field",
    name: "Field",
    tagline: "Big targets for phones",
    description:
      "High-contrast greens on a cool off-white with amber for anything urgent, 48px controls, roomy rounded cards and Figtree at friendly weights. For mobile-first service businesses like trades, clinics and home services, used one-handed on a job site.",
    mode: "light",
    fonts: [
      { name: "Figtree", role: "Display and body" },
      { name: "JetBrains Mono", role: "Codes and numbers" },
    ],
    tokens: {
      background: "#f3f5f4",
      surface: "#ffffff",
      "surface-2": "#e8edeb",
      foreground: "#0f1d1a",
      muted: "#4d5c58",
      border: "rgb(15 29 26 / 0.13)",
      primary: "#0e5c48",
      "primary-foreground": "#ffffff",
      accent: "#0d6c51",
      "accent-foreground": "#ffffff",
      success: "#0c6940",
      warning: "#884b00",
      danger: "#aa2222",
      radius: "16px",
      "pill-radius": "999px",
      "control-radius": "14px",
      shadow: "0 1px 0 rgb(15 29 26 / 0.05), 0 2px 8px -2px rgb(15 29 26 / 0.08)",
      "display-font": FIGTREE,
      "body-font": FIGTREE,
      "mono-font": MONO,
      "display-tracking": "-0.025em",
      "display-weight": "700",
      "label-font": FIGTREE,
      "label-transform": "none",
      "label-tracking": "0em",
      "label-size": "0.8125rem",
      "control-height": "3rem",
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
      primary: "#2a49ff",
      "primary-foreground": "#ffffff",
      accent: "#2a49ff",
      "accent-foreground": "#ffffff",
      success: "#16703d",
      warning: "#8b5602",
      danger: "#b32d20",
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
      success: "#266441",
      warning: "#7c4e0d",
      danger: "#9a3427",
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

/** The themes this library offers: the ones above that company/settings.ts leaves on, then the company's own. */
export const themes: Theme[] = [...libraryThemes.filter((t) => !settings.themes.off?.includes(t.slug)), ...companyThemes];

export const hasTheme = (slug: string) => themes.some((t) => t.slug === slug);

function named(slug: string, setting: string): Theme {
  const theme = themes.find((t) => t.slug === slug);
  if (!theme) throw new Error(`company/settings.ts: themes.${setting} names "${slug}", which is off or doesn't exist.`);
  return theme;
}

export const defaultTheme = named(settings.themes.default, "default");

/** The theme the site itself wears. */
export const ownTheme = named(settings.themes.site, "site");

/**
 * The themes the site offers in its pickers and has gallery thumbnails for.
 * Every other theme still installs from the CLI, the registry and the MCP server.
 */
export const featuredThemes: Theme[] = settings.themes.featured.map((slug) => named(slug, "featured"));

export function getTheme(slug: string | undefined): Theme {
  return themes.find((t) => t.slug === slug) ?? defaultTheme;
}

/** Inline style object that applies a theme to a subtree. */
export function themeStyle(theme: Theme): CSSProperties {
  const style: Record<string, string> = {};
  for (const [key, value] of Object.entries(themeTokens(theme))) {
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
  const vars = Object.entries(themeTokens(theme))
    .map(([key, value]) => `  --${key}: ${portable(value)};`)
    .join("\n");
  return `/* ${settings.name} — ${theme.name} theme */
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
}

/* Optional tokens: a gradient canvas, frosted surfaces and tabular numbers. */
body {
  background-image: var(--canvas, none);
  font-variant-numeric: var(--numeric, normal);
}

.bg-surface,
.bg-surface-2 {
  -webkit-backdrop-filter: var(--surface-blur, none);
  backdrop-filter: var(--surface-blur, none);
}`;
