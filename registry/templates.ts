/**
 * Starter kits: whole pages built only from library components, each in one theme.
 * The page files live in `registry/templates/<slug>.tsx`. `scripts/build-registry.ts`
 * turns each into `public/r/template-<slug>.json`, which installs the theme, every
 * component the page uses and the page itself at `app/<route>/page.tsx`.
 */
import { getEntry } from "@/registry";
import { settings } from "@/lib/settings";
import { hasTheme } from "@/lib/themes";

export type Template = {
  slug: string;
  title: string;
  /** One line for cards. */
  tagline: string;
  description: string;
  /** Theme slug the kit is built in. */
  theme: string;
  /** Who the sample data is for, so people can picture their own business in it. */
  example: string;
  /** Where the page lands in a Next.js app when installed. Empty means the home page. */
  route: string;
  /** Library components the page imports. Kept in sync by tests/templates.test.ts. */
  components: string[];
  /** What's on the page, in reading order. */
  sections: string[];
  tags: string[];
  /** One sentence telling an agent when to start from this kit. */
  useWhen: string;
  /** Preview frame: app kits render as a window, sites render full width. */
  kind: "app" | "site";
};

const all: Template[] = [
  {
    slug: "crm",
    title: "CRM",
    tagline: "Pipeline, follow-ups and accounts for a service business",
    description:
      "A sales home screen for a trades business: headline numbers, a stage board with ageing jobs, today's follow-ups, recent activity and an accounts list.",
    theme: "cobalt",
    example: "Brightwater Plumbing & Heating",
    route: "crm",
    components: ["activity-feed", "avatar", "badge", "button", "data-grid", "deal-pipeline", "stat-card"],
    sections: ["Sidebar and search", "Revenue and response-time tiles", "Job pipeline", "Follow-ups", "Activity", "Accounts"],
    tags: ["crm", "sales", "pipeline", "deals", "leads", "trades", "home services", "dashboard"],
    useWhen: "Starting a CRM or sales dashboard for a small or mid-sized service business.",
    kind: "app",
  },
  {
    slug: "client-portal",
    title: "Client portal",
    tagline: "Where your clients see progress, approve work and pay",
    description:
      "The page a client lands on when you share a project: milestones, decisions waiting on them, invoices, files, updates and a chat that answers from the project's own documents.",
    theme: "porcelain",
    example: "A studio building a new site for Harbor Family Dental",
    route: "portal",
    components: ["activity-feed", "approval-queue", "avatar", "badge", "button", "data-chat", "data-grid", "progress"],
    sections: ["Project header and milestone bar", "Decisions waiting on you", "Ask about your project", "Invoices and files", "Updates"],
    tags: ["client portal", "agency", "projects", "approvals", "invoices", "files", "ai", "customer"],
    useWhen: "Giving clients a self-serve page for project status, approvals, invoices and questions.",
    kind: "app",
  },
  {
    slug: "ops-dashboard",
    title: "Ops dashboard",
    tagline: "The internal screen a team keeps open all day",
    description:
      "A dense, dark internal tool: queue health, a work board by stage, automation runs with failures to retry, a ⌘K palette for jumping anywhere and a log of what changed.",
    theme: "signal",
    example: "Operations at a regional clinic group",
    route: "ops",
    components: ["activity-feed", "automation-run-log", "badge", "command-dialog", "data-grid", "deal-pipeline", "stat-card", "tabs"],
    sections: ["Top bar with search and view switch", "Queue health", "Work board", "Automation runs", "Location table", "Change log"],
    tags: ["ops", "internal tool", "admin", "dashboard", "automation", "queue", "back office", "dark"],
    useWhen: "Building an internal operations or back-office dashboard that staff keep open all day.",
    kind: "app",
  },
  {
    slug: "agency-site",
    title: "Agency site",
    tagline: "A one-page site for a studio or consultancy",
    description:
      "An editorial marketing page for a services firm: a manifesto hero, client logos, services, how you work, a case study, quotes, questions and a contact form.",
    theme: "ledger",
    example: "Northline, a small studio that builds websites and CRMs",
    route: "",
    components: ["navbar", "hero", "stat-card", "logo-cloud", "feature-grid", "case-study", "testimonial-wall", "faq", "input", "button", "site-footer"],
    sections: ["Navbar", "Hero with proof numbers", "Client logos", "Services", "How we work", "Case study", "Client quotes", "Questions", "Contact form", "Footer"],
    tags: ["agency", "studio", "consultancy", "marketing site", "landing page", "portfolio", "services", "lead generation"],
    useWhen: "Launching a marketing site for an agency, studio or consultancy that sells services.",
    kind: "site",
  },
];

/** Kits whose components are all on. One whose theme is off uses the default theme. */
export const templates: Template[] = all
  .filter((t) => t.components.every(getEntry))
  .map((t) => (hasTheme(t.theme) ? t : { ...t, theme: settings.themes.default }));

export function getTemplate(slug: string) {
  return templates.find((t) => t.slug === slug);
}

/** Where `npx shadcn add` writes the page. */
export function templateTarget(t: Template) {
  return t.route ? `app/${t.route}/page.tsx` : "app/page.tsx";
}
