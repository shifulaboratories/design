/**
 * Per-component documentation: the shape scripts/extract-docs.ts writes to
 * registry/__generated__/docs.json, plus the pieces that need the registry
 * (related components, usage fallback, Markdown for agents).
 */
import { categories, getEntry, registry, type RegistryEntry } from "@/registry";

export type PropDoc = {
  name: string;
  /** TypeScript type as written for a reader: literal unions in full. */
  type: string;
  required: boolean;
  /** Default from the destructuring initialiser or a @default tag, as source text. */
  default?: string;
  description?: string;
};

export type ExportDoc = {
  /** Exported component name, e.g. StatCard. */
  name: string;
  /** JSDoc written on the export itself. */
  description?: string;
  props: PropDoc[];
  /** External prop types spread in, e.g. React.ButtonHTMLAttributes<HTMLButtonElement>. */
  inherits?: string[];
};

export type ComponentDocs = {
  name: string;
  /** First paragraph of the file's JSDoc header. */
  summary?: string;
  useWhen?: string;
  /** The header's "Usage:" example. */
  usage?: string;
  exports: ExportDoc[];
  /** Exported non-component functions, e.g. buttonVariants. */
  helpers: string[];
  /** Exported types, e.g. MetricSegment. */
  types: string[];
  /** Accessibility facts read from the source. */
  a11y: string[];
  imports: string[];
  /** Import line plus usage example, and its highlighted HTML. Added by build-registry. */
  usageCode?: string;
  usageHtml?: string;
};

/**
 * Hand-written accessibility guidance for components where the source alone
 * doesn't say how to use them well. Shown above the facts read from the source.
 */
export const a11yGuidance: Record<string, string[]> = {
  button: [
    "Use `<Button>` for actions and `buttonVariants()` on a link for navigation, so screen readers announce the right thing.",
    "Icon-only buttons need an `aria-label`.",
  ],
  "tile-button": ["Use `tileButtonClassName()` on a link when it navigates. The arrow tile is decorative."],
  input: ["Wrap inputs in `<Field>` so each has a visible label. Put format hints in the hint slot, not the placeholder."],
  switch: [
    "Renders `role=\"switch\"` with `aria-checked`, toggled with Space or Enter.",
    "Give it a visible label or pass `label` so it has an accessible name.",
  ],
  "segmented-control": ["Works as a tab list: arrow keys, Home and End move between options, and only the selected option is in the tab order."],
  progress: ["Exposes `role=\"progressbar\"` with its value. Pass `label` so screen readers say what is progressing."],
  "command-search": [
    "Arrow keys move through results and Enter picks one; the input keeps focus while the active result is announced.",
  ],
  "data-table": [
    "Real table markup with header cells, so screen readers announce the column as you move through cells.",
    "While loading the body is marked `aria-busy`; an error message is announced as an alert.",
  ],
  "area-chart": ["The chart has a text summary for screen readers; the crosshair tooltip also follows arrow keys."],
  "bar-chart": ["Every bar's value is in the accessible text, so the chart reads as a list of numbers."],
  "donut-breakdown": ["The legend lists every value and share, so nothing depends on colour alone."],
  "activity-heatmap": ["The grid is one image with a text summary (total and busiest day), so screen readers don't step through every day."],
  "prompt-composer": ["Enter sends and Shift+Enter adds a line. The textarea has a label even when the placeholder is the only visible text."],
  "approval-card": ["Choices are a radio group (checkboxes when several can be picked) named by the question, and submit stays disabled until something is picked."],
  "thinking-indicator": ["Announces the thinking state in a polite live region; the animation stops for reduced motion."],
  faq: ["Each question is a native `<details>`/`<summary>`, so it opens with Enter or Space and needs no script."],
  navbar: ["A `<nav>` landmark inside `<header>`. If the page has more than one nav, give each an `aria-label`."],
  "floating-nav": ["A `<nav aria-label=\"Main\">`. Items with a dropdown render a button with `aria-expanded`, ready to wire to a menu."],
  avatar: ["Image avatars use `name` as their alt text, so always pass a real name."],
  badge: ["Tone colours are backed by text, so status is never shown by colour alone."],
};

const tagsOf = (e: RegistryEntry) => new Set((e.tags ?? []).map((t) => t.toLowerCase()));

/** Components that this one uses, that use it, and the closest siblings by tag overlap. */
export function relatedComponents(name: string, limit = 4) {
  const entry = getEntry(name);
  if (!entry) return { uses: [], usedBy: [], similar: [] };
  const uses = (entry.registryDependencies ?? []).map(getEntry).filter((e): e is RegistryEntry => !!e);
  const usedBy = registry.filter((e) => e.registryDependencies?.includes(name));
  const skip = new Set([name, ...uses.map((e) => e.name), ...usedBy.map((e) => e.name)]);
  const mine = tagsOf(entry);
  const similar = registry
    .filter((e) => !skip.has(e.name))
    .map((e) => {
      let score = e.category === entry.category ? 1 : 0;
      for (const t of tagsOf(e)) if (mine.has(t)) score += 2;
      return { e, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score || registry.indexOf(a.e) - registry.indexOf(b.e))
    .slice(0, limit)
    .map((x) => x.e);
  return { uses, usedBy, similar };
}

/** Import line for a component's exports. */
export function importLine(docs: ComponentDocs) {
  const names = [...docs.exports.map((e) => e.name), ...docs.helpers];
  return `import { ${names.join(", ")} } from "@/components/ui/${docs.name}";`;
}

/** The usage example: the header's, else the first use of the main export in the demo. */
export function usageExample(docs: ComponentDocs, demo: string): string {
  if (docs.usage) return docs.usage;
  const main = docs.exports[0]?.name;
  if (!main) return importLine(docs);
  // First <Main …/> or <Main …>…</Main> in the demo, de-indented.
  const lines = demo.split("\n");
  const start = lines.findIndex((l) => l.includes(`<${main}`));
  if (start === -1) return importLine(docs);
  const indent = lines[start].search(/\S/);
  const out: string[] = [];
  for (let i = start; i < lines.length && out.length < 60; i++) {
    out.push(lines[i].slice(Math.min(indent, lines[i].search(/\S|$/))));
    const l = lines[i];
    const selfClosed = i === start ? /\/>\s*$/.test(l) && !/<\w[^>]*>[^<]*$/.test(l.replace(/\/>\s*$/, "")) : false;
    if (selfClosed || l.includes(`</${main}>`) || (i > start && l.search(/\S/) === indent && /^\s*\/>/.test(l))) break;
  }
  return out.join("\n");
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

/** Markdown for one component: what llms-full.txt and the MCP serve. */
export function componentMarkdown(docs: ComponentDocs, opts: { site: string; demo: string; headingLevel?: number }) {
  const e = getEntry(docs.name)!;
  const h = "#".repeat(opts.headingLevel ?? 2);
  const rel = relatedComponents(docs.name);
  const cat = categories.find((c) => c.slug === e.category)?.title ?? e.category;
  const parts = [
    `${h} ${e.title} (\`${e.name}\`)`,
    `${e.description}${e.useWhen ? ` Use when: ${e.useWhen}` : ""}`,
    `Category: ${cat}. Page: ${opts.site}/components/${e.name}. Install: \`npx shadcn@latest add ${opts.site}/r/${e.name}.json\``,
    "",
    `${h}# Usage`,
    "```tsx",
    importLine(docs),
    "",
    usageExample(docs, opts.demo),
    "```",
  ];
  for (const x of docs.exports) {
    parts.push("", `${h}# ${x.name} props`);
    if (x.description) parts.push(x.description);
    if (x.props.length) {
      parts.push("| Prop | Type | Default | Description |", "| --- | --- | --- | --- |");
      for (const p of x.props)
        parts.push(`| \`${p.name}\`${p.required ? " (required)" : ""} | \`${cell(p.type)}\` | ${p.default ? `\`${cell(p.default)}\`` : "–"} | ${cell(p.description ?? "")} |`);
    } else parts.push("No props.");
    if (x.inherits?.length) parts.push(`Also accepts everything from ${x.inherits.map((i) => `\`${i}\``).join(", ")}.`);
  }
  if (docs.helpers.length) parts.push("", `Helpers: ${docs.helpers.map((n) => `\`${n}()\``).join(", ")}.`);
  const a11y = [...(a11yGuidance[docs.name] ?? []), ...docs.a11y];
  if (a11y.length) parts.push("", `${h}# Accessibility`, ...a11y.map((a) => `- ${a}`));
  const relLines = [
    rel.uses.length ? `Uses: ${rel.uses.map((r) => r.name).join(", ")}` : "",
    rel.usedBy.length ? `Used by: ${rel.usedBy.map((r) => r.name).join(", ")}` : "",
    rel.similar.length ? `Similar: ${rel.similar.map((r) => r.name).join(", ")}` : "",
  ].filter(Boolean);
  if (relLines.length) parts.push("", `${h}# Related`, ...relLines.map((l) => `- ${l}`));
  return parts.join("\n");
}
