/**
 * The "new this week" feed. Newest first. Add an entry whenever something ships;
 * the RSS feed at /changelog/rss.xml reads the same list.
 */

export type ChangeTag = "Components" | "Themes" | "Agents" | "Site" | "Guides" | "Tools";

export type ChangelogEntry = {
  /** ISO date it shipped. */
  date: string;
  title: string;
  body: string;
  tags: ChangeTag[];
  /** Where to see it on the site. */
  href?: string;
};

export const changelog: ChangelogEntry[] = [
  {
    date: "2026-12-15",
    title: "Data grid, line chart and sparkline",
    body: "A data grid with search, column filters, sorting, pagination, row selection and bulk actions; a multi-series line chart; inline sparklines. Bar, donut and funnel charts now have loading, empty and error states too.",
    tags: ["Components"],
    href: "/components/data-grid",
  },
  {
    date: "2026-12-15",
    title: "App shell, overlays and sign-in screens",
    body: "Twelve new components in an App shell category: a responsive app shell with a collapsible sidebar, a top bar, breadcrumbs, tabs, a dropdown menu, tooltips, a dialog with a confirm variant, a drawer, a ⌘K command dialog, a settings layout and sign in, sign up and reset screens. All keyboard and screen reader ready.",
    tags: ["Components"],
    href: "/components?category=app",
  },
  {
    date: "2026-12-15",
    title: "Fixes across the site after the big merge",
    body: "Five component pages no longer scroll sideways on phones, component previews keep a proper heading order, pipeline board initials are readable in every theme, and starter kit details use valid list markup. Key routes now have smoke tests.",
    tags: ["Site", "Components"],
    href: "/components",
  },
  {
    date: "2026-12-15",
    title: "14 marketing sections",
    body: "Announcement bar, mega nav, mega footer, product and centred heroes, feature rows and tabs, FAQ grid, stats band, centred CTA, team grid, article cards, newsletter signup and a contact section with form states.",
    tags: ["Components"],
    href: "/components?category=sections",
  },
  {
    date: "2026-12-15",
    title: "Forms: ten new components",
    body: "A new Forms category: form field with validation states, text field and text area, select, choice cards, a searchable combobox, a date picker, file upload with progress, an error summary, a multi-step form, and a four-step lead intake form built from all of them.",
    tags: ["Components"],
    href: "/components?category=forms",
  },
  {
    date: "2026-12-15",
    title: "Social cards, sitemap and structured data",
    body: "Every component, theme, starter kit, guide and playbook now has its own social card, canonical URL and schema.org data, so links look right when shared and search engines can find each part. There's a sitemap, a robots.txt and an llms.txt for agents too.",
    tags: ["Site"],
  },
  {
    date: "2026-12-14",
    title: "Starter kits, five new themes and 54 more components",
    body: "Whole-page starter kits (CRM, client portal, ops dashboard, agency site), the Console, Ledger Pro, Editorial, Glass and Field themes, new CRM, automation, biz ops, dashboard and AI components, ⌘K search, a preview toolbar and a showcase of example sites.",
    tags: ["Components", "Themes", "Site"],
    href: "/templates",
  },
  {
    date: "2026-12-14",
    title: "Playbooks, guides and two free tools",
    body: "Five \"how we'd build it\" playbooks for real kinds of businesses, four step-by-step guides, a workflow ROI calculator and a ten-question stack audit.",
    tags: ["Guides", "Tools", "Site"],
    href: "/resources",
  },
  {
    date: "2026-12-13",
    title: "Cobalt theme and 15 components",
    body: "A crisp light theme with white cards in grey trays and a cobalt accent, plus fifteen parts drawn in it: app frame, metric tiles, pipeline board, entity list, task queue, cited answer and more.",
    tags: ["Themes", "Components"],
    href: "/themes",
  },
  {
    date: "2026-12-13",
    title: "Porcelain themes and Agent UI",
    body: "Porcelain and Porcelain Night, and a new Agent UI category: thinking indicator, reasoning trace, task rows, tool calls, approval card, prompt composer and recommendation card.",
    tags: ["Themes", "Components", "Agents"],
    href: "/components#agent",
  },
  {
    date: "2026-12-13",
    title: "Your kit and the MCP server",
    body: "Heart components and themes, leave notes, and connect any MCP agent. It searches the library, plans pages and installs parts, putting your favourites first.",
    tags: ["Agents", "Site"],
    href: "/kit",
  },
  {
    date: "2026-12-13",
    title: "Soft becomes the default theme",
    body: "A rounded, clean light theme with pill controls is now the default for every component, with Soft Night alongside. The site itself keeps the Shifu look.",
    tags: ["Themes"],
    href: "/themes",
  },
  {
    date: "2026-12-13",
    title: "First release",
    body: "The Shifu Design Library goes up: themes, copy-paste React components and a shadcn registry so every part installs with one command.",
    tags: ["Site", "Components", "Themes"],
    href: "/components",
  },
];
