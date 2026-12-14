/**
 * The component registry. One entry per copy-pasteable item.
 * `scripts/build-registry.ts` reads this to emit public/r/*.json for the shadcn CLI.
 */

export type Category = "primitives" | "blocks" | "agent" | "sections";

export type RegistryEntry = {
  name: string;
  title: string;
  description: string;
  category: Category;
  /** Other entries this one imports. */
  registryDependencies?: string[];
  /** npm packages this one imports. */
  dependencies?: string[];
  /** Preview frame height on the detail page, in px. Omit to fit content. */
  previewHeight?: number;
  /** Render the preview full width (sections) or centred (primitives). */
  layout?: "center" | "full";
  /** Search keywords for people and agents: what it is and what it's for. */
  tags?: string[];
  /** One sentence telling an agent when to pick this component. */
  useWhen?: string;
  /** Theme slug this was designed for. Omit when it works in every theme. */
  theme?: string;
};

export const categories: { slug: Category; title: string; description: string }[] = [
  { slug: "primitives", title: "Primitives", description: "Buttons, inputs, badges and the small parts everything else is made of." },
  { slug: "blocks", title: "Blocks", description: "Product UI: stat cards, boards, tables and feeds for dashboards." },
  { slug: "agent", title: "Agent UI", description: "Thinking states, task rows, tool calls, approvals and a composer for AI products." },
  { slug: "sections", title: "Sections", description: "Full-width marketing sections you stack into a page." },
];

export const registry: RegistryEntry[] = [
  // Primitives
  { name: "button", title: "Button", category: "primitives", description: "Four variants and three sizes. buttonVariants() styles links too.", tags: ["action", "cta", "link", "primitive"], useWhen: "Any clickable action; use buttonVariants() on a Link for navigation." },
  { name: "badge", title: "Badge", category: "primitives", description: "Status tags with an optional dot, in five tones.", tags: ["status", "tag", "label", "chip"], useWhen: "Showing a status, category or count next to text." },
  { name: "eyebrow", title: "Eyebrow", category: "primitives", description: "The small numbered label that sits above a heading.", tags: ["label", "kicker", "heading", "section"], useWhen: "Above a section heading to number or name the section." },
  { name: "card", title: "Card", category: "primitives", description: "Surface with header, content and footer slots.", tags: ["surface", "container", "panel"], useWhen: "Grouping related content on a raised surface." },
  { name: "input", title: "Input", category: "primitives", description: "Text input and a labelled Field wrapper.", tags: ["form", "text field", "label"], useWhen: "Any text entry in a form; wrap with Field for a label and hint." },
  { name: "avatar", title: "Avatar", category: "primitives", description: "Initials or image avatars, plus an overlapping stack.", tags: ["user", "profile", "people", "team"], useWhen: "Showing a person or a group of people." },
  { name: "progress", title: "Progress", category: "primitives", description: "Continuous or segmented progress bar.", tags: ["bar", "meter", "completion", "quota"], useWhen: "Showing completion, usage against a limit or a step count." },
  { name: "switch", title: "Switch", category: "primitives", description: "Accessible on/off toggle.", tags: ["toggle", "setting", "form", "boolean"], useWhen: "An on/off setting that applies immediately." },
  { name: "segmented-control", title: "Segmented control", category: "primitives", description: "Pill tabs for switching views or filters.", tags: ["tabs", "filter", "toggle group", "view switcher"], useWhen: "Switching between two to five views or filters." },
  // Blocks
  { name: "stat-card", title: "Stat card", category: "blocks", registryDependencies: ["progress"], description: "A headline number with label, bar and footnote.", tags: ["kpi", "metric", "dashboard", "number", "analytics"], useWhen: "Highlighting one headline metric on a dashboard or marketing page." },
  { name: "kanban-board", title: "Kanban board", category: "blocks", registryDependencies: ["avatar"], dependencies: ["lucide-react"], description: "Pipeline columns with compact item rows and age flags.", tags: ["pipeline", "board", "columns", "crm", "workflow"], useWhen: "Showing items moving through stages, like a sales or hiring pipeline." },
  { name: "data-table", title: "Data table", category: "blocks", description: "Typed columns, numeric alignment and a caption bar.", tags: ["table", "rows", "list", "dashboard", "data"], useWhen: "Showing many records with comparable columns." },
  { name: "activity-feed", title: "Activity feed", category: "blocks", description: "A timestamped timeline with tone dots.", tags: ["timeline", "log", "history", "events"], useWhen: "Showing recent events in time order." },
  { name: "trust-chips", title: "Trust chips", category: "blocks", description: "A joined row of proof points for under a CTA.", tags: ["proof", "social proof", "badges", "conversion"], useWhen: "Under a CTA to list short reassurances like 'No card needed'." },
  // Agent UI (designed in Porcelain, works in every theme)
  { name: "thinking-indicator", title: "Thinking indicator", category: "agent", description: "A pixel-grid or dot loader with shimmering label and elapsed time.", tags: ["loading", "ai", "agent", "spinner", "status", "streaming"], useWhen: "While an agent or model is working and the person is waiting on it.", theme: "porcelain" },
  { name: "reasoning-trace", title: "Reasoning trace", category: "agent", dependencies: ["lucide-react"], description: "A collapsible list of the steps an agent took, with live status.", tags: ["ai", "agent", "steps", "thinking", "chain of thought", "timeline"], useWhen: "Showing what an agent did or is doing, folded under a one-line summary.", theme: "porcelain" },
  { name: "task-rows", title: "Task rows", category: "agent", dependencies: ["lucide-react"], description: "Capsule rows for agent tasks: done, running, failed or queued, each expandable.", tags: ["ai", "agent", "tasks", "status", "jobs", "progress", "queue"], useWhen: "Listing background tasks or jobs with their live status.", theme: "porcelain" },
  { name: "tool-calls", title: "Tool calls", category: "agent", dependencies: ["lucide-react"], description: "Compact chips for edits, commands, reads and searches, plus a changed-files strip.", tags: ["ai", "agent", "tool use", "code", "diff", "files", "terminal"], useWhen: "Showing the tool calls and file edits an agent made in a reply.", theme: "porcelain" },
  { name: "approval-card", title: "Approval card", category: "agent", dependencies: ["lucide-react"], description: "Questions an agent asks before acting, one at a time, with skip and continue.", tags: ["ai", "agent", "human in the loop", "question", "form", "confirm", "wizard"], useWhen: "When an agent needs the person to choose before it carries on.", theme: "porcelain" },
  { name: "prompt-composer", title: "Prompt composer", category: "agent", dependencies: ["lucide-react"], description: "Auto-growing chat input with source chips, a model picker and a send button.", tags: ["ai", "chat", "input", "composer", "prompt", "message", "textarea"], useWhen: "The input at the bottom of any chat or agent screen.", theme: "porcelain" },
  { name: "recommendation-card", title: "Recommendation card", category: "agent", registryDependencies: ["button"], dependencies: ["lucide-react"], description: "An agent's suggestion with a confidence meter, alternatives and actions.", tags: ["ai", "agent", "suggestion", "insight", "confidence", "next step"], useWhen: "When an agent proposes one action and the person accepts or declines it.", theme: "porcelain" },
  // Sections
  { name: "navbar", title: "Navbar", category: "sections", registryDependencies: ["button"], dependencies: ["lucide-react"], layout: "full", description: "Edge-to-edge or floating top navigation.", tags: ["header", "navigation", "menu", "landing"], useWhen: "The top of any marketing or docs page." },
  { name: "hero", title: "Hero", category: "sections", registryDependencies: ["button", "eyebrow"], dependencies: ["lucide-react"], layout: "full", description: "Line-by-line headline, supporting copy and two actions.", tags: ["landing", "headline", "above the fold", "marketing"], useWhen: "The first section of a landing page." },
  { name: "feature-grid", title: "Feature grid", category: "sections", registryDependencies: ["eyebrow"], layout: "full", description: "A hairline grid of features in two, three or four columns.", tags: ["features", "benefits", "landing", "grid"], useWhen: "Listing three to eight product features or benefits." },
  { name: "steps", title: "Steps", category: "sections", registryDependencies: ["eyebrow"], layout: "full", description: "Numbered steps that climb, for how-it-works sections.", tags: ["how it works", "process", "onboarding", "numbered"], useWhen: "Explaining a process in three or four steps." },
  { name: "index-list", title: "Index list", category: "sections", registryDependencies: ["badge"], dependencies: ["lucide-react"], layout: "full", description: "A numbered, ruled list for portfolios and directories.", tags: ["portfolio", "directory", "list", "projects"], useWhen: "Listing projects, posts or entries in a numbered index." },
  { name: "logo-cloud", title: "Logo cloud", category: "sections", layout: "full", description: "An edge-faded marquee that pauses on hover.", tags: ["logos", "customers", "social proof", "marquee"], useWhen: "Showing customer or partner logos under a hero." },
  { name: "pricing", title: "Pricing", category: "sections", registryDependencies: ["button", "badge"], dependencies: ["lucide-react"], layout: "full", description: "Three plans with a featured middle tier, for your own product's pricing page.", tags: ["plans", "tiers", "billing", "saas"], useWhen: "A pricing page or section with up to three plans." },
  { name: "testimonial", title: "Testimonial", category: "sections", registryDependencies: ["avatar"], layout: "full", description: "One large quote with attribution.", tags: ["quote", "review", "social proof", "customer"], useWhen: "One strong customer quote between sections." },
  { name: "faq", title: "FAQ", category: "sections", registryDependencies: ["eyebrow"], dependencies: ["lucide-react"], layout: "full", description: "Accordion on native <details>, no JavaScript needed.", tags: ["questions", "accordion", "support"], useWhen: "Answering common questions near the bottom of a page." },
  { name: "cta-banner", title: "CTA banner", category: "sections", registryDependencies: ["button"], dependencies: ["lucide-react"], layout: "full", description: "An accent-filled closing call to action.", tags: ["call to action", "signup", "closing", "conversion"], useWhen: "The last section before the footer, asking for one action." },
  { name: "site-footer", title: "Site footer", category: "sections", layout: "full", description: "Brand, link groups and a legal line.", tags: ["footer", "links", "legal", "navigation"], useWhen: "The bottom of every page." },
];

export function getEntry(name: string) {
  return registry.find((e) => e.name === name);
}
