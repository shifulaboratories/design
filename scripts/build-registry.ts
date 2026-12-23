/**
 * Builds the registry:
 *  - public/r/<name>.json   shadcn-compatible items (npx shadcn add <url>)
 *  - public/r/registry.json index of every item
 *  - registry/__generated__/sources.json  source + highlighted HTML for the site (read from disk at build time)
 *  - registry/__generated__/sources-raw.json  source only, bundled into the server for the MCP endpoint
 *  - registry/__generated__/docs.json  props, usage, accessibility facts per component (see scripts/extract-docs.ts)
 *  - public/llms-full.txt  every component's docs in Markdown for agents (llms.txt itself is app/llms.txt)
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { categories, componentFile, demoFile, registry } from "../registry/index";
import { installCommand, itemRef } from "../lib/links";
import { isPrivate, settings } from "../lib/settings";
import { libsUsed, sharedLibs } from "../registry/libs";
import { portable, themes, themeTokens } from "../lib/themes";
import { templateTarget, templates } from "../registry/templates";
import { recipes } from "../registry/recipes/index";
import { highlight } from "../lib/highlight";
import { extractDocs } from "./extract-docs";
import { componentMarkdown, importLine, usageExample } from "../lib/component-docs";

const ROOT = join(__dirname, "..");
const BASE = process.env.REGISTRY_URL ?? settings.url;
const OUT = join(ROOT, "public/r");
const GEN = join(ROOT, "registry/__generated__");
// Start clean, so a component that was turned off stops being served.
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
mkdirSync(GEN, { recursive: true });

const SCHEMA = "https://ui.shadcn.com/schema/registry-item.json";
const url = (name: string) => itemRef(name, BASE);
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
/** A component or demo as people get it: the company's own parts install to components/ui like the rest. */
const readPart = (p: string) => read(p).replaceAll("@/company/components/", "@/components/ui/");
/** A page, with the install command in its header pointing at this library. */
const readPage = (p: string) => read(p).replace(/npx shadcn@latest add \S+\/r\/([\w-]+)\.json/g, (_, name: string) => installCommand([name], BASE));

const utilityCss = {
  "@utility label": {
    "font-family": "var(--label-font)",
    "text-transform": "var(--label-transform)",
    "letter-spacing": "var(--label-tracking)",
    "font-size": "var(--label-size)",
    "line-height": "1rem",
  },
  "@utility label-case": {
    "font-family": "var(--label-font)",
    "text-transform": "var(--label-transform)",
    "letter-spacing": "var(--label-tracking)",
  },
  "@utility display": {
    "font-family": "var(--display-font)",
    "letter-spacing": "var(--display-tracking)",
    "font-weight": "var(--display-weight)",
    "line-height": "1.02",
  },
  "@layer base": {
    body: {
      "background-image": "var(--canvas, none)",
      "font-variant-numeric": "var(--numeric, normal)",
    },
    ".bg-surface, .bg-surface-2": {
      "-webkit-backdrop-filter": "var(--surface-blur, none)",
      "backdrop-filter": "var(--surface-blur, none)",
    },
  },
};

const themeMap = {
  "color-background": "var(--background)",
  "color-surface": "var(--surface)",
  "color-surface-2": "var(--surface-2)",
  "color-foreground": "var(--foreground)",
  "color-muted": "var(--muted)",
  "color-border": "var(--border)",
  "color-primary": "var(--primary)",
  "color-primary-foreground": "var(--primary-foreground)",
  "color-accent": "var(--accent)",
  "color-accent-foreground": "var(--accent-foreground)",
  "color-success": "var(--success)",
  "color-warning": "var(--warning)",
  "color-danger": "var(--danger)",
  "radius-ui": "var(--radius)",
  "radius-pill": "var(--pill-radius)",
  "radius-control": "var(--control-radius)",
  "shadow-ui": "var(--shadow)",
  "font-display": "var(--display-font)",
  "font-sans": "var(--body-font)",
  "font-mono": "var(--mono-font)",
};

async function main() {
  const index: { name: string; type: string; title: string; description: string }[] = [];
  const write = (name: string, item: Record<string, unknown>) => {
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ $schema: SCHEMA, name, ...item }, null, 2));
    index.push({ name, type: item.type as string, title: item.title as string, description: item.description as string });
  };

  // Shared helper
  write("utils", {
    type: "registry:lib",
    title: "cn() helper",
    description: "Merges Tailwind classes. Every component imports it.",
    dependencies: ["clsx", "tailwind-merge"],
    files: [{ path: "lib/utils.ts", type: "registry:lib", content: read("lib/utils.ts") }],
  });

  // Helpers only some components need, like the animation hooks
  for (const lib of sharedLibs)
    write(lib.name, {
      type: "registry:lib",
      title: lib.title,
      description: lib.description,
      dependencies: [],
      registryDependencies: libsUsed(read(lib.path)).map((l) => url(l.name)).concat(/@\/lib\/utils/.test(read(lib.path)) ? url("utils") : []),
      files: [{ path: lib.path, type: "registry:lib", content: read(lib.path) }],
    });

  // Themes
  for (const theme of themes) {
    const light: Record<string, string> = {};
    for (const [k, v] of Object.entries(themeTokens(theme))) light[k] = portable(v);
    write(`theme-${theme.slug}`, {
      type: "registry:theme",
      title: `${theme.name} theme`,
      description: theme.description,
      cssVars: { theme: themeMap, light },
      css: utilityCss,
    });
  }

  // Components
  const sources: Record<string, { source: string; sourceHtml: string; demo: string; demoHtml: string }> = {};
  for (const entry of registry) {
    const source = readPart(componentFile(entry.name));
    const demo = readPart(demoFile(entry.name));
    sources[entry.name] = { source, sourceHtml: await highlight(source), demo, demoHtml: await highlight(demo) };
    const type = entry.category === "basics" ? "registry:ui" : "registry:block";
    write(entry.name, {
      type,
      title: entry.title,
      description: entry.description,
      dependencies: entry.dependencies ?? [],
      registryDependencies: [url("utils"), ...libsUsed(source).map((l) => url(l.name)), ...(entry.registryDependencies ?? []).map(url)],
      files: [{ path: `components/ui/${entry.name}.tsx`, type: "registry:ui", content: source }],
      meta: { category: entry.category, tags: entry.tags ?? [], useWhen: entry.useWhen, theme: entry.theme },
    });
  }

  // Compose recipes: one item installs the screen and every part it uses.
  const recipeSources: Record<string, { source: string; sourceHtml: string }> = {};
  for (const recipe of recipes) {
    const source = readPage(`registry/recipes/${recipe.slug}.tsx`);
    recipeSources[recipe.slug] = { source, sourceHtml: await highlight(source) };
    write(`recipe-${recipe.slug}`, {
      type: "registry:block",
      title: `${recipe.title} recipe`,
      description: recipe.description,
      dependencies: [],
      registryDependencies: [url("utils"), ...recipe.components.map(url)],
      files: [{ path: `components/recipes/${recipe.slug}.tsx`, type: "registry:component", content: source }],
      meta: { recipe: true, tags: recipe.tags, theme: recipe.theme },
    });
  }
  writeFileSync(join(GEN, "recipes.json"), JSON.stringify(recipeSources));

  // Starter kits: a theme, the components a page uses and the page itself.
  const templateSources: Record<string, { source: string; sourceHtml: string }> = {};
  for (const t of templates) {
    const source = readPage(`registry/templates/${t.slug}.tsx`);
    templateSources[t.slug] = { source, sourceHtml: await highlight(source) };
    const deps = new Set<string>(["lucide-react"]);
    for (const c of t.components) for (const d of registry.find((e) => e.name === c)?.dependencies ?? []) deps.add(d);
    write(`template-${t.slug}`, {
      type: "registry:block",
      title: `${t.title} starter kit`,
      description: t.description,
      dependencies: [...deps],
      registryDependencies: [url("utils"), url(`theme-${t.theme}`), ...t.components.map(url)],
      files: [{ path: `registry/templates/${t.slug}.tsx`, type: "registry:page", target: templateTarget(t), content: source }],
      meta: { kind: "template", theme: t.theme, tags: t.tags, useWhen: t.useWhen, components: t.components },
    });
  }
  writeFileSync(join(GEN, "templates.json"), JSON.stringify(templateSources));

  // Agent-facing index: everything an agent needs to choose, without the source.
  writeFileSync(
    join(OUT, "manifest.json"),
    JSON.stringify(
      {
        name: settings.slug,
        homepage: BASE,
        mcp: `${BASE}/api/mcp`,
        themes: themes.map((t) => ({ slug: t.slug, name: t.name, mode: t.mode, tagline: t.tagline, install: url(`theme-${t.slug}`) })),
        components: registry.map((e) => ({
          name: e.name,
          title: e.title,
          category: e.category,
          description: e.description,
          tags: e.tags ?? [],
          useWhen: e.useWhen,
          theme: e.theme,
          registryDependencies: e.registryDependencies ?? [],
          dependencies: ["clsx", "tailwind-merge", ...(e.dependencies ?? [])],
          install: url(e.name),
        })),
        recipes: recipes.map((r) => ({
          slug: r.slug,
          title: r.title,
          description: r.description,
          components: r.components,
          theme: r.theme,
          tags: r.tags,
          install: url(`recipe-${r.slug}`),
        })),
        templates: templates.map((t) => ({
          slug: t.slug,
          title: t.title,
          description: t.description,
          theme: t.theme,
          tags: t.tags,
          useWhen: t.useWhen,
          components: t.components,
          target: templateTarget(t),
          install: url(`template-${t.slug}`),
        })),
      },
      null,
      2,
    ),
  );

  writeFileSync(
    join(OUT, "registry.json"),
    JSON.stringify(
      { $schema: "https://ui.shadcn.com/schema/registry.json", name: settings.slug, homepage: BASE, items: index },
      null,
      2,
    ),
  );
  writeFileSync(join(GEN, "sources.json"), JSON.stringify(sources));

  // Docs: props tables, usage, accessibility. Usage is highlighted here so pages don't ship shiki.
  const docs = extractDocs(registry.map((e) => e.name));
  for (const d of Object.values(docs)) {
    d.usageCode = `${importLine(d)}\n\n${usageExample(d, sources[d.name].demo)}`;
    d.usageHtml = await highlight(d.usageCode);
  }
  writeFileSync(join(GEN, "docs.json"), JSON.stringify(docs));
  // Without the highlighted HTML: this one is bundled into the server for the MCP endpoint.
  writeFileSync(
    join(GEN, "docs-raw.json"),
    JSON.stringify(Object.fromEntries(Object.entries(docs).map(([k, d]) => [k, { ...d, usageHtml: undefined }]))),
  );
  writeLlms(docs, sources);
  writeFileSync(
    join(GEN, "sources-raw.json"),
    JSON.stringify(Object.fromEntries(Object.entries(sources).map(([k, v]) => [k, { source: v.source, demo: v.demo }]))),
  );
  console.log(`registry: ${index.length} items → public/r`);
}

/**
 * llms-full.txt: every component's docs inline, for agents that want the whole API in one read.
 * The site map, /llms.txt, is a route (app/llms.txt/route.ts) and links here.
 */
function writeLlms(docs: ReturnType<typeof extractDocs>, sources: Record<string, { demo: string }>) {
  const intro = [
    `# ${settings.name}: component docs`,
    "",
    `> ${isPrivate ? "Private" : "Free, open-source (MIT) copy-paste"} React + Tailwind v4 components with swappable themes. Props, usage, accessibility and related components for every component. Site map: ${BASE}/llms.txt`,
    "",
    `- Every component is one file in components/ui/<name>.tsx, styled only with theme tokens (bg-surface, text-muted, border-border, text-accent…), so it follows whichever theme is loaded.`,
    `- Install: \`${installCommand(["<name>"], BASE)}\`. Set up a theme first: \`${installCommand([`theme-${settings.themes.default}`], BASE)}\`.`,
    `- MCP server (Streamable HTTP): ${BASE}/api/mcp. Machine-readable index: ${BASE}/r/manifest.json.`,
    `- Themes: ${themes.map((t) => t.slug).join(", ")}.`,
  ];
  const full = [...intro, ""];
  for (const c of categories) {
    const items = registry.filter((e) => e.category === c.slug);
    if (!items.length) continue;
    full.push(`# ${c.title}`, "", c.description, "");
    for (const e of items) full.push(componentMarkdown(docs[e.name], { site: BASE, demo: sources[e.name].demo }), "");
  }
  writeFileSync(join(ROOT, "public/llms-full.txt"), full.join("\n"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
