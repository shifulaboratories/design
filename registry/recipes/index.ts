/**
 * Compose recipes: whole screens built only from library parts.
 * Each recipe is one file in registry/recipes/<slug>.tsx that imports from
 * components/ui. The build emits /r/recipe-<slug>.json, which installs the
 * file and every part it uses in one shadcn command.
 */
import { getEntry } from "@/registry";
import { settings } from "@/lib/settings";
import { hasTheme } from "@/lib/themes";

export type Recipe = {
  slug: string;
  title: string;
  description: string;
  /** Registry names the recipe imports. */
  components: string[];
  /** Theme it looks best in. */
  theme: string;
  tags: string[];
};

const all: Recipe[] = [
  {
    slug: "settings-page",
    title: "Settings page",
    description: "Profile, notifications and plan settings for a SaaS app, from seven primitives.",
    components: ["avatar", "badge", "button", "card", "input", "switch", "tabs"],
    theme: "soft",
    tags: ["settings", "account", "profile", "preferences", "form", "saas"],
  },
  {
    slug: "dashboard-overview",
    title: "Dashboard overview",
    description: "Headline KPIs, a records table and a live feed: the first screen of an ops or revenue dashboard.",
    components: ["activity-feed", "badge", "data-grid", "stat-card", "tabs"],
    theme: "cobalt",
    tags: ["dashboard", "analytics", "kpi", "ops", "overview", "admin"],
  },
  {
    slug: "landing-page",
    title: "Landing page",
    description: "Nav, hero, logos, features, a quote, a CTA and a footer. A complete marketing page in one file.",
    components: ["navbar", "hero", "logo-cloud", "feature-grid", "testimonial-wall", "cta-banner", "site-footer"],
    theme: "shifu",
    tags: ["landing", "marketing", "homepage", "website", "saas"],
  },
  {
    slug: "agent-workspace",
    title: "Agent workspace",
    description: "A chat turn where an agent thinks, shows its tool calls, asks before acting and waits for the next prompt.",
    components: ["approval-queue", "prompt-composer", "tool-calls"],
    theme: "porcelain",
    tags: ["ai", "agent", "chat", "copilot", "assistant"],
  },
  {
    slug: "pipeline-review",
    title: "Pipeline review",
    description: "A sales or ops pipeline with stage totals, the deals in each stage and the next step on each one.",
    components: ["badge", "data-grid", "deal-pipeline", "stat-card"],
    theme: "cobalt",
    tags: ["crm", "pipeline", "deals", "sales", "kanban", "tasks"],
  },
];

/** Recipes whose components are all on. One whose theme is off uses the default theme. */
export const recipes: Recipe[] = all
  .filter((r) => r.components.every(getEntry))
  .map((r) => (hasTheme(r.theme) ? r : { ...r, theme: settings.themes.default }));

export const getRecipe = (slug: string) => recipes.find((r) => r.slug === slug);
