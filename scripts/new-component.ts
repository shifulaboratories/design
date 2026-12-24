/**
 * Scaffolds a component in the agent-friendly format.
 *
 *   npm run new:component -- <name> [--category app] [--theme cobalt] [--title "Deal card"]
 *   npm run new:component -- <name> --category motion --group "scroll effects"
 *
 *   npm run new:component -- <name> --company
 *
 * Writes components/ui/<name>.tsx and registry/demos/<name>.tsx from templates/component/,
 * registers the demo in registry/demos/index.ts and adds a registry entry with TODO metadata.
 * --company puts all of it in company/ instead, for components that belong to the company running this library.
 * --group puts both under that comment ("// Motion: scroll effects") instead of at the end of the file.
 * Fill in the TODOs, then run `npm run check:components`.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { allComponents, categories } from "../registry/index";
import { themes } from "../lib/themes";

const ROOT = join(__dirname, "..");
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { category: { type: "string", default: "app" }, theme: { type: "string" }, title: { type: "string" }, group: { type: "string" }, company: { type: "boolean" } },
});

const name = positionals[0];
const die = (msg: string) => {
  console.error(msg);
  process.exit(1);
};
if (!name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) die("Usage: npm run new:component -- <kebab-case-name> [--category app] [--theme cobalt]");
if (!categories.some((c) => c.slug === values.category))
  die(`Unknown category "${values.category}". Pick one of: ${categories.map((c) => c.slug).join(", ")}`);
if (values.theme && !themes.some((t) => t.slug === values.theme))
  die(`Unknown theme "${values.theme}". Pick one of: ${themes.map((t) => t.slug).join(", ")}`);

// Paths from the repo root.
const componentFile = values.company ? `company/components/${name}.tsx` : `components/ui/${name}.tsx`;
const demoFile = values.company ? `company/demos/${name}.tsx` : `registry/demos/${name}.tsx`;
const demoIndexFile = values.company ? "company/demos/index.ts" : "registry/demos/index.ts";
const registryFile = values.company ? "company/registry.ts" : "registry/index.ts";

const pascal = name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
const title = values.title ?? name.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
const componentPath = join(ROOT, componentFile);
const demoPath = join(ROOT, demoFile);
if (allComponents.some((e) => e.name === name) || existsSync(componentPath)) die(`There is already a component called ${name}`);

const fill = (tmpl: string) =>
  readFileSync(join(ROOT, "templates/component", tmpl), "utf8")
    .replaceAll("__Pascal__", pascal)
    .replaceAll("__name__", name)
    .replace("__PURPOSE__", "TODO one line: what it is and what it shows.")
    .replace("__USE_WHEN__", "TODO one line: the situation an agent should pick this for.");

/** Adds a line at the end of the list, or at the end of the --group comment's block. */
function insert(src: string, listEnd: number, line: string) {
  let at = listEnd;
  if (values.group) {
    const comment = src.slice(0, listEnd).lastIndexOf(`: ${values.group}\n`);
    const last = src.slice(0, listEnd).endsWith(`: ${values.group}`);
    if (comment === -1 && !last) die(`No "// …: ${values.group}" comment to put it under`);
    const next = last ? -1 : src.indexOf("\n  //", comment);
    if (next !== -1 && next < listEnd) at = next;
  }
  return `${src.slice(0, at)}\n${line}${src.slice(at)}`;
}

// Work out both lists first, so a wrong --group leaves nothing half-written.
const demoIndexPath = join(ROOT, demoIndexFile);
const demoIndexSrc = readFileSync(demoIndexPath, "utf8");
const demoIndex = insert(demoIndexSrc, demoIndexSrc.indexOf("\n};\n"), `  "${name}": dynamic(() => import("./${name}")),`);

const registryPath = join(ROOT, registryFile);
const registrySrc = readFileSync(registryPath, "utf8");
const theme = values.theme ? `, theme: "${values.theme}"` : "";
const line = `  { name: "${name}", title: "${title}", category: "${values.category}", description: "TODO one sentence for the gallery card.", tags: ["TODO"], useWhen: "TODO one sentence telling an agent when to pick this."${theme} },`;
const registryIndex = insert(registrySrc, registrySrc.indexOf("\n];", registrySrc.indexOf(values.company ? "export const companyComponents" : "export const library")), line);

writeFileSync(componentPath, fill("component.tsx.tmpl"));
writeFileSync(demoPath, fill("demo.tsx.tmpl").replace("@/components/ui/", values.company ? "@/company/components/" : "@/components/ui/"));

writeFileSync(demoIndexPath, demoIndex);
writeFileSync(registryPath, registryIndex);

console.log(`Created
  ${componentFile}
  ${demoFile}
and registered it in ${demoIndexFile} and ${registryFile}.

Next:
  1. Replace the TODOs in the JSDoc header and the registry entry (tags, useWhen, description).
  2. Build the component; keep imports to react, lucide-react, @/lib/utils and components/ui.
  3. npm run dev, open /components/${name} and check it in every theme.
  4. npm run check:components && npm run lint
  5. With a build running, npm run thumbs -- ${name} and npm run clips -- ${name}, and commit what they make.`);
