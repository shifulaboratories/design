/**
 * Scaffolds a component in the agent-friendly format.
 *
 *   npm run new:component -- <name> [--category blocks] [--theme cobalt] [--title "Deal card"]
 *
 * Writes components/ui/<name>.tsx and registry/demos/<name>.tsx from templates/component/,
 * registers the demo in registry/demos/index.ts and adds a registry entry with TODO metadata.
 * Fill in the TODOs, then run `npm run check:components`.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { categories } from "../registry/index";
import { themes } from "../lib/themes";

const ROOT = join(__dirname, "..");
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { category: { type: "string", default: "blocks" }, theme: { type: "string" }, title: { type: "string" } },
});

const name = positionals[0];
const die = (msg: string) => {
  console.error(msg);
  process.exit(1);
};
if (!name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) die("Usage: npm run new:component -- <kebab-case-name> [--category blocks] [--theme cobalt]");
if (!categories.some((c) => c.slug === values.category))
  die(`Unknown category "${values.category}". Pick one of: ${categories.map((c) => c.slug).join(", ")}`);
if (values.theme && !themes.some((t) => t.slug === values.theme))
  die(`Unknown theme "${values.theme}". Pick one of: ${themes.map((t) => t.slug).join(", ")}`);

const pascal = name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
const title = values.title ?? name.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
const componentPath = join(ROOT, `components/ui/${name}.tsx`);
const demoPath = join(ROOT, `registry/demos/${name}.tsx`);
if (existsSync(componentPath)) die(`components/ui/${name}.tsx already exists`);

const fill = (tmpl: string) =>
  readFileSync(join(ROOT, "templates/component", tmpl), "utf8")
    .replaceAll("__Pascal__", pascal)
    .replaceAll("__name__", name)
    .replace("__PURPOSE__", "TODO one line: what it is and what it shows.")
    .replace("__USE_WHEN__", "TODO one line: the situation an agent should pick this for.");

writeFileSync(componentPath, fill("component.tsx.tmpl"));
writeFileSync(demoPath, fill("demo.tsx.tmpl"));

// registry/demos/index.ts: import after the last import, entry before the closing brace of `demos`.
const demoIndexPath = join(ROOT, "registry/demos/index.ts");
let demoIndex = readFileSync(demoIndexPath, "utf8");
const imports = [...demoIndex.matchAll(/^import .*;$/gm)];
const lastImport = imports.at(-1)!;
const at = lastImport.index! + lastImport[0].length;
demoIndex = `${demoIndex.slice(0, at)}\nimport ${pascal}Demo from "./${name}";${demoIndex.slice(at)}`;
demoIndex = demoIndex.replace(/\n};\s*$/, `\n  "${name}": ${pascal}Demo,\n};\n`);
writeFileSync(demoIndexPath, demoIndex);

// registry/index.ts: entry before the closing bracket of `registry`.
const registryPath = join(ROOT, "registry/index.ts");
const registrySrc = readFileSync(registryPath, "utf8");
const start = registrySrc.indexOf("export const registry");
const end = registrySrc.indexOf("\n];", start);
const theme = values.theme ? `, theme: "${values.theme}"` : "";
const line = `  { name: "${name}", title: "${title}", category: "${values.category}", description: "TODO one sentence for the gallery card.", tags: ["TODO"], useWhen: "TODO one sentence telling an agent when to pick this."${theme} },`;
writeFileSync(registryPath, `${registrySrc.slice(0, end)}\n${line}${registrySrc.slice(end)}`);

console.log(`Created
  components/ui/${name}.tsx
  registry/demos/${name}.tsx
and registered it in registry/demos/index.ts and registry/index.ts.

Next:
  1. Replace the TODOs in the JSDoc header and the registry entry (tags, useWhen, description).
  2. Build the component; keep imports to react, lucide-react, @/lib/utils and components/ui.
  3. npm run dev, open /components/${name} and check it in every theme.
  4. npm run check:components && npm run lint`);
