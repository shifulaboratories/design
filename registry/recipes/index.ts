/**
 * Compose recipes: whole screens built only from library parts.
 * Each recipe is one file in registry/recipes/<slug>.tsx that imports from
 * components/ui. The build emits /r/recipe-<slug>.json, which installs the
 * file and every part it uses in one shadcn command.
 */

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

export const recipes: Recipe[] = [
  {
    slug: "settings-page",
    title: "Settings page",
    description: "Profile, notifications and plan settings for a SaaS app, from seven primitives.",
    components: ["card", "input", "switch", "segmented-control", "avatar", "button", "badge"],
    theme: "soft",
    tags: ["settings", "account", "profile", "preferences", "form", "saas"],
  },
  {
    slug: "dashboard-overview",
    title: "Dashboard overview",
    description: "Headline KPIs, a records table and a live feed: the first screen of an ops or revenue dashboard.",
    components: ["metric-tile", "data-table", "activity-feed", "segmented-control", "badge"],
    theme: "cobalt",
    tags: ["dashboard", "analytics", "kpi", "ops", "overview", "admin"],
  },
  {
    slug: "landing-page",
    title: "Landing page",
    description: "Nav, hero, logos, features, a quote, a CTA and a footer. A complete marketing page in one file.",
    components: ["navbar", "hero", "logo-cloud", "feature-grid", "testimonial", "cta-banner", "site-footer"],
    theme: "shifu",
    tags: ["landing", "marketing", "homepage", "website", "saas"],
  },
  {
    slug: "agent-workspace",
    title: "Agent workspace",
    description: "A chat turn where an agent thinks, shows its tool calls, asks before acting and waits for the next prompt.",
    components: ["thinking-indicator", "reasoning-trace", "tool-calls", "approval-card", "prompt-composer"],
    theme: "porcelain",
    tags: ["ai", "agent", "chat", "copilot", "assistant"],
  },
  {
    slug: "pipeline-review",
    title: "Pipeline review",
    description: "A sales or ops pipeline with stage totals, the deals in each stage, a task queue and the accounts list.",
    components: ["metric-tile", "pipeline-board", "task-queue", "entity-list"],
    theme: "cobalt",
    tags: ["crm", "pipeline", "deals", "sales", "kanban", "tasks"],
  },
];

export const getRecipe = (slug: string) => recipes.find((r) => r.slug === slug);
