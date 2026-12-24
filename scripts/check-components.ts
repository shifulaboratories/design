/**
 * Enforces the agent-friendly component format (see CONTRIBUTING.md).
 *
 *   npm run check:components
 *
 * For every entry in registry/index.ts and company/registry.ts, on or off, it checks that:
 *  - components/ui/<name>.tsx and registry/demos/<name>.tsx exist, and the demo is in registry/demos/index.ts
 *  - the component only imports react, lucide-react, @/lib/utils, the shared helpers in registry/libs.ts and @/components/ui/<dep>
 *    (each <dep> listed in registryDependencies, and lucide-react listed in dependencies)
 *  - it opens with a JSDoc header that has a purpose line, a "Use when:" line and a "Usage:" example using the component
 *  - it exports a PascalCase name that matches the file (stat-card → StatCard)
 *  - the entry has tags, a one-sentence useWhen, and a theme that exists
 * and that every file in components/ui has a registry entry.
 *
 * Components that predate the rule and still lack a JSDoc header are listed in
 * scripts/component-format-baseline.json. The list may only shrink: add the header, then
 * remove the name. New components are never exempt.
 *
 * Raw colours (hex, rgb(), Tailwind palette classes like bg-blue-500) are reported as warnings,
 * since a few components use them on purpose (avatar palettes, inset highlights).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { allComponents, categories, componentFile, demoFile } from "../registry/index";
import { sharedLibs } from "../registry/libs";
import { themes } from "../lib/themes";
import { tagGroups } from "../lib/tags";

const ROOT = join(__dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const baseline: string[] = JSON.parse(read("scripts/component-format-baseline.json")).missingHeader;

const errors: string[] = [];
const warnings: string[] = [];
const fail = (name: string, msg: string) => errors.push(`${name}: ${msg}`);
const warn = (name: string, msg: string) => warnings.push(`${name}: ${msg}`);

const pascal = (name: string) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
const themeSlugs = new Set(themes.map((t) => t.slug));
const categorySlugs = new Set(categories.map((c) => c.slug));
const names = new Set<string>();
const demoIndex = { library: read("registry/demos/index.ts"), company: read("company/demos/index.ts") };

const RAW_COLOUR =
  /#[0-9a-fA-F]{3,8}\b|\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|divide|decoration|caret|accent)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/;

for (const entry of allComponents) {
  const { name } = entry;
  if (names.has(name)) fail(name, "registered twice");
  names.add(name);

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) fail(name, "name must be kebab-case");
  if (!categorySlugs.has(entry.category)) fail(name, `unknown category "${entry.category}"`);

  // Registry metadata the agent manifest and MCP server read.
  if (!entry.title?.trim()) fail(name, "registry entry needs a title");
  if (!entry.description?.trim()) fail(name, "registry entry needs a description");
  if (!entry.tags?.length) fail(name, "registry entry needs tags (search keywords for people and agents)");
  const tagged = (group: string) => tagGroups.find((g) => g.slug === group)!.tags.some((t) => entry.tags?.includes(t));
  if (!tagged("kind")) fail(name, `needs a filter tag for what it is, from lib/tags.ts: ${tagGroups[0].tags.join(", ")}`);
  if (entry.category === "motion" && !tagged("moves")) fail(name, `needs a filter tag for how it moves, from lib/tags.ts: ${tagGroups[1].tags.join(", ")}`);
  if (!entry.useWhen?.trim()) fail(name, "registry entry needs useWhen (one sentence telling an agent when to pick it)");
  if (/TODO/.test(JSON.stringify(entry))) fail(name, "registry entry still has TODOs from the template");
  if (entry.theme && !themeSlugs.has(entry.theme)) fail(name, `theme "${entry.theme}" is not in lib/themes.ts`);
  for (const dep of entry.registryDependencies ?? [])
    if (!allComponents.some((e) => e.name === dep)) fail(name, `registryDependencies names "${dep}", which is not in the registry`);

  // Files.
  const file = componentFile(name);
  const own = file.startsWith("company/");
  if (!existsSync(join(ROOT, file))) {
    fail(name, `missing ${file}`);
    continue;
  }
  if (!existsSync(join(ROOT, demoFile(name)))) fail(name, `missing ${demoFile(name)}`);
  if (!new RegExp(`["']?${name}["']?\\s*:`).test(own ? demoIndex.company : demoIndex.library))
    fail(name, `demo is not registered in ${own ? "company" : "registry"}/demos/index.ts`);

  const src = read(file);

  // JSDoc header: optional "use client", then /** … */ before the first import.
  const header = src.match(/^(?:\s*["']use client["'];?\s*)?\/\*\*([\s\S]*?)\*\//);
  const firstImport = src.search(/^import /m);
  const hasHeader = !!header && (firstImport === -1 || src.indexOf(header[0]) + header[0].length <= firstImport);
  if (!hasHeader) {
    if (!baseline.includes(name)) fail(name, "needs a JSDoc header above the imports (purpose, Use when:, Usage:)");
  } else {
    const body = header![1];
    if (baseline.includes(name)) fail(name, "has a JSDoc header now; remove it from scripts/component-format-baseline.json");
    if (/TODO/.test(body)) fail(name, "JSDoc header still has TODOs from the template");
    const lines = body.split("\n").map((l) => l.replace(/^\s*\*\s?/, "").trim());
    const purpose = lines.find(Boolean) ?? "";
    if (!purpose || /^(Use when|Usage):/.test(purpose)) fail(name, "JSDoc header should open with a purpose line saying what it is");
    if (!/Use when:/.test(body)) fail(name, 'JSDoc header needs a "Use when:" line');
    const usage = body.split(/(?<![A-Za-z])Usage:/)[1];
    if (!usage || !new RegExp(`<${pascal(name)}\\b|${pascal(name).replace(/^./, (c) => c.toLowerCase())}`).test(usage))
      fail(name, `JSDoc header needs a "Usage:" example that renders <${pascal(name)} …>`);
  }

  // Imports.
  const imports = [...src.matchAll(/^import\s+(?:type\s+)?[\s\S]*?from\s+["']([^"']+)["'];?/gm)].map((m) => m[1]);
  const sideEffect = [...src.matchAll(/^import\s+["']([^"']+)["'];?/gm)].map((m) => m[1]);
  for (const spec of [...imports, ...sideEffect]) {
    if (spec === "react" || spec === "@/lib/utils" || sharedLibs.some((l) => spec === `@/lib/${l.name}`)) continue;
    if (spec === "lucide-react") {
      if (!entry.dependencies?.includes("lucide-react")) fail(name, 'imports lucide-react; add dependencies: ["lucide-react"] to its registry entry');
      continue;
    }
    const ui = spec.match(/^@\/(?:components\/ui|company\/components)\/([a-z0-9-]+)$/);
    if (ui && !own && spec.startsWith("@/company/")) {
      fail(name, `imports ${spec}; library components can't depend on company ones`);
      continue;
    }
    if (ui) {
      if (!entry.registryDependencies?.includes(ui[1]))
        fail(name, `imports ${spec}; add "${ui[1]}" to its registryDependencies`);
      continue;
    }
    fail(name, `imports "${spec}"; components may only import react, lucide-react, @/lib/utils, the helpers in registry/libs.ts and other components/ui files`);
  }
  if (entry.dependencies?.includes("lucide-react") && !imports.includes("lucide-react"))
    warn(name, "lists lucide-react in dependencies but does not import it");

  // Export.
  if (!new RegExp(`export\\s+(?:function|const)\\s+${pascal(name)}\\b`).test(src))
    fail(name, `should export ${pascal(name)} (named after the file)`);

  // Colour: tokens only, warn on raw values.
  src.split("\n").forEach((line, i) => {
    if (/^\s*(\*|\/\/)/.test(line)) return;
    const hit = line.match(RAW_COLOUR);
    if (hit) warn(name, `line ${i + 1} uses a raw colour (${hit[0]}); prefer theme tokens like bg-surface, text-muted, text-accent`);
  });
}

for (const dir of ["components/ui", "company/components"])
  for (const f of readdirSync(join(ROOT, dir))) {
    const n = f.replace(/\.tsx$/, "");
    if (f.endsWith(".tsx") && !(names.has(n) && componentFile(n) === `${dir}/${f}`))
      fail(n, `${dir}/${f} has no entry in ${dir === "components/ui" ? "registry/index.ts" : "company/registry.ts"}`);
  }
for (const n of baseline) if (!names.has(n)) fail(n, "is in scripts/component-format-baseline.json but not in the registry; remove it");

for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`error ${e}`);
console.log(
  `\n${allComponents.length} components checked: ${errors.length} error${errors.length === 1 ? "" : "s"}, ${warnings.length} warning${warnings.length === 1 ? "" : "s"}` +
    (baseline.length ? ` (${baseline.length} older components still exempt from the JSDoc header rule)` : ""),
);
if (process.env.GITHUB_ACTIONS) {
  for (const w of warnings) console.log(`::warning title=Component format::${w}`);
  for (const e of errors) console.log(`::error title=Component format::${e}`);
}
process.exit(errors.length ? 1 : 0);
