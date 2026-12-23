/**
 * Where components went when the library was cut from 140 to 50 (Dec 2026).
 * Used for redirects, saved favourites and the MCP server. Keep these: old links live on.
 */

/** Component → the older ones folded into it. */
const folded: Record<string, string[]> = {
  button: ["tile-button"],
  input: ["text-field", "form-field"],
  tabs: ["segmented-control"],
  "multi-step-form": ["validation-summary"],
  "app-shell": ["app-sidebar", "app-topbar", "breadcrumbs", "page-header"],
  dialog: ["drawer"],
  "auth-form": ["auth-split"],
  "stat-card": ["metric-tile", "sparkline"],
  "data-grid": ["data-table"],
  "line-chart": ["area-chart"],
  "activity-feed": ["crm-activity-feed"],
  "contact-record": ["lead-score-chip"],
  "deal-pipeline": ["pipeline-board", "kanban-board"],
  "automation-run-log": ["run-health"],
  "integration-grid": ["sync-status"],
  "tool-calls": ["thinking-indicator", "reasoning-trace"],
  navbar: ["floating-nav", "mega-nav"],
  hero: ["hero-centered", "hero-product", "split-hero"],
  "feature-grid": ["bento-features"],
  "logo-cloud": ["logo-wall"],
  "testimonial-wall": ["testimonial"],
  pricing: ["pricing-table"],
  faq: ["faq-grid"],
  "cta-banner": ["cta-centered"],
  "site-footer": ["mega-footer"],
  dock: ["floating-dock"],
};

/** Old name → the component that has it now. */
export const movedTo: Record<string, string> = Object.fromEntries(
  Object.entries(folded).flatMap(([host, names]) => names.map((n) => [n, host])),
);

/** Removed with no direct replacement. Their pages redirect to the gallery. */
export const removed = [
  "activity-heatmap", "agent-tracker", "announcement-bar", "app-frame", "approval-card",
  "article-cards", "assurance-chips", "automation-rule", "balance-card", "big-quote",
  "billing-history", "book-call", "chapter-header", "choice-group", "cited-answer",
  "combobox", "command-search", "company-profile", "compare-table", "contact-section",
  "deal-stage-timeline", "document-review", "donut-breakdown", "empty-state", "entity-list",
  "eyebrow", "feature-rows", "feature-tabs", "hours-saved",
  "index-list", "integration-recipes", "issue-rows", "lead-intake-form", "newsletter-signup",
  "notification-list", "onboarding-checklist", "plan-usage", "recommendation-card", "roi-calculator",
  "service-picker", "settings-panel", "shortcut-list", "sop-checklist", "stats-band",
  "steps", "task-queue", "task-rows", "team-capacity", "team-grid",
  "team-members", "transaction-table", "trust-chips", "visit-tracker", "week-timeline",
];
