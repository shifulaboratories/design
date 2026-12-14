/**
 * The component registry. One entry per copy-pasteable item.
 * `scripts/build-registry.ts` reads this to emit public/r/*.json for the shadcn CLI.
 */

export type Category = "primitives" | "blocks" | "sections";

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
};

export const categories: { slug: Category; title: string; description: string }[] = [
  { slug: "primitives", title: "Primitives", description: "Buttons, inputs, badges and the small parts everything else is made of." },
  { slug: "blocks", title: "Blocks", description: "Product UI: stat cards, boards, tables and feeds for dashboards." },
  { slug: "sections", title: "Sections", description: "Full-width marketing sections you stack into a page." },
];

export const registry: RegistryEntry[] = [
  // Primitives
  { name: "button", title: "Button", category: "primitives", description: "Four variants and three sizes. buttonVariants() styles links too." },
  { name: "badge", title: "Badge", category: "primitives", description: "Status tags with an optional dot, in five tones." },
  { name: "eyebrow", title: "Eyebrow", category: "primitives", description: "The small numbered label that sits above a heading." },
  { name: "card", title: "Card", category: "primitives", description: "Surface with header, content and footer slots." },
  { name: "input", title: "Input", category: "primitives", description: "Text input and a labelled Field wrapper." },
  { name: "avatar", title: "Avatar", category: "primitives", description: "Initials or image avatars, plus an overlapping stack." },
  { name: "progress", title: "Progress", category: "primitives", description: "Continuous or segmented progress bar." },
  { name: "switch", title: "Switch", category: "primitives", description: "Accessible on/off toggle." },
  { name: "segmented-control", title: "Segmented control", category: "primitives", description: "Pill tabs for switching views or filters." },
  // Blocks
  { name: "stat-card", title: "Stat card", category: "blocks", registryDependencies: ["progress"], description: "A headline number with label, bar and footnote." },
  { name: "kanban-board", title: "Kanban board", category: "blocks", registryDependencies: ["avatar"], dependencies: ["lucide-react"], description: "Pipeline columns with compact item rows and age flags." },
  { name: "data-table", title: "Data table", category: "blocks", description: "Typed columns, numeric alignment and a caption bar." },
  { name: "activity-feed", title: "Activity feed", category: "blocks", description: "A timestamped timeline with tone dots." },
  { name: "trust-chips", title: "Trust chips", category: "blocks", description: "A joined row of proof points for under a CTA." },
  // Sections
  { name: "navbar", title: "Navbar", category: "sections", registryDependencies: ["button"], dependencies: ["lucide-react"], layout: "full", description: "Edge-to-edge or floating top navigation." },
  { name: "hero", title: "Hero", category: "sections", registryDependencies: ["button", "eyebrow"], dependencies: ["lucide-react"], layout: "full", description: "Line-by-line headline, supporting copy and two actions." },
  { name: "feature-grid", title: "Feature grid", category: "sections", registryDependencies: ["eyebrow"], layout: "full", description: "A hairline grid of features in two, three or four columns." },
  { name: "steps", title: "Steps", category: "sections", registryDependencies: ["eyebrow"], layout: "full", description: "Numbered steps that climb, for how-it-works sections." },
  { name: "index-list", title: "Index list", category: "sections", registryDependencies: ["badge"], dependencies: ["lucide-react"], layout: "full", description: "A numbered, ruled list for portfolios and directories." },
  { name: "logo-cloud", title: "Logo cloud", category: "sections", layout: "full", description: "An edge-faded marquee that pauses on hover." },
  { name: "pricing", title: "Pricing", category: "sections", registryDependencies: ["button", "badge"], dependencies: ["lucide-react"], layout: "full", description: "Three plans with a featured middle tier, for your own product's pricing page." },
  { name: "testimonial", title: "Testimonial", category: "sections", registryDependencies: ["avatar"], layout: "full", description: "One large quote with attribution." },
  { name: "faq", title: "FAQ", category: "sections", registryDependencies: ["eyebrow"], dependencies: ["lucide-react"], layout: "full", description: "Accordion on native <details>, no JavaScript needed." },
  { name: "cta-banner", title: "CTA banner", category: "sections", registryDependencies: ["button"], dependencies: ["lucide-react"], layout: "full", description: "An accent-filled closing call to action." },
  { name: "site-footer", title: "Site footer", category: "sections", layout: "full", description: "Brand, link groups and a legal line." },
];

export function getEntry(name: string) {
  return registry.find((e) => e.name === name);
}
