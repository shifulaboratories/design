/**
 * Works out which components a change can affect, so CI only opens those in a browser.
 *
 *   node scripts/affected.ts [base]     # base defaults to HEAD^1 (in CI, the branch a PR merges into)
 *
 * It follows imports from each component and its demo. A change to a file every component page is built from
 * (themes, global styles, packages), to the checks, or to a file it doesn't recognise means all of them.
 * Prints the CI matrix: components split into groups, one runner each. The first group also checks the site's own pages.
 * Needs no install: Node runs it directly.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

type Entry = { name: string };
type Registry = { registry: Entry[] };

/** One runner per this many components, up to MAX_GROUPS. */
const GROUP_SIZE = 20;
const MAX_GROUPS = 8;

const REGISTRY = "registry/index.ts";
const DEMO_INDEX = "registry/demos/index.ts";
/** What every preview sits in: a change here can restyle any component. */
const FRAME = ["components/site/component-preview.tsx", "app/globals.css"];
const PAGE = ["app/components/[name]/page.tsx", "app/layout.tsx"];
/** Stands in for all component pages when only the page around the preview changed (header, docs, buttons). */
const SAMPLE = "button";
/** Can't change how a component page looks or works. Unit tests and the build cover them. */
const HARMLESS = [/\.md$/, /^docs\//, /^packages\//, /^public\/(thumbs|clips)\//, /^registry\/previews\//, /^templates\//, /^LICENSE$/, /^\.github\/(?!workflows\/)/, /^tests\/[^/]+\.test\.ts$/, /^scripts\/(build-thumbs|build-clips|frame-demo|build-og|new-component|check-components)\.tsx?$/];
/** Site source: affects components only if one of them, or their page, imports it. */
const SOURCE = /^(app|components|lib|registry)\//;

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28 });

/** The local files one file imports, including `import()` and stylesheets. */
export function importsOf(file: string): string[] {
  const source = readFileSync(file, "utf8");
  const found: string[] = [];
  for (const [, spec] of source.matchAll(/(?:\bfrom|\bimport|\bimport\()\s*["']([^"']+)["']/g)) {
    const path = spec.startsWith("@/") ? spec.slice(2) : spec.startsWith(".") ? normalize(join(dirname(file), spec)) : undefined;
    if (!path) continue;
    const hit = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((ext) => path + ext).find((p) => existsSync(p) && statSync(p).isFile());
    if (hit) found.push(hit);
  }
  return found;
}

/** A file and everything it imports, directly or not. The demo list is a dead end: it imports every demo. */
export function closure(starts: string[]): Set<string> {
  const seen = new Set<string>();
  const queue = starts.filter((f) => existsSync(f));
  for (let file = queue.pop(); file; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    if (file !== DEMO_INDEX && /\.tsx?$/.test(file)) queue.push(...importsOf(file));
  }
  return seen;
}

/** The demo list without its one-line-per-component entries. */
const demoLogic = (source: string) => source.replace(/^.*dynamic\(\(\) => import\(.*\n/gm, "").trim();

/** Which of `entries` the changed files can affect. `before` is the registry and demo list on the base branch. */
export function affected(entries: Entry[], changed: string[], before: { entries: Entry[]; demoIndex: string }): string[] {
  const all = entries.map((e) => e.name);
  const frame = closure(FRAME);
  const page = closure(PAGE);
  const files = new Map(all.map((name) => [name, closure([`components/ui/${name}.tsx`, `registry/demos/${name}.tsx`])]));
  const hit = new Set<string>();

  for (const file of changed) {
    if (HARMLESS.some((re) => re.test(file))) continue;
    if (file === REGISTRY) {
      const old = new Map(before.entries.map((e) => [e.name, JSON.stringify(e)]));
      for (const e of entries) if (old.get(e.name) !== JSON.stringify(e)) hit.add(e.name);
    } else if (file === DEMO_INDEX) {
      if (demoLogic(before.demoIndex) !== demoLogic(readFileSync(file, "utf8"))) return all;
    } else if (frame.has(file) || PAGE.includes(file)) {
      return all;
    } else if (SOURCE.test(file)) {
      if (page.has(file)) hit.add(SAMPLE);
      // A deleted file is imported by nothing any more; whatever stopped importing it changed too.
      for (const [name, deps] of files) if (deps.has(file)) hit.add(name);
    } else if (/^public\/[^/]+\//.test(file)) {
      const folder = `/${file.split("/")[1]}/`;
      for (const [name, deps] of files) if ([...deps].some((d) => readFileSync(d, "utf8").includes(folder))) hit.add(name);
    } else {
      return all;
    }
  }
  return all.filter((name) => hit.has(name));
}

/** Deals names out in turn, so slow neighbours (the 3D scenes sit together) spread over the runners. */
export function groups(names: string[]) {
  const count = Math.min(MAX_GROUPS, Math.max(1, Math.ceil(names.length / GROUP_SIZE)));
  return Array.from({ length: count }, (_, i) => ({
    group: i + 1,
    of: count,
    pages: i === 0,
    components: names.filter((_, n) => n % count === i).join(","),
  }));
}

const load = async (file: string) => ((await import(pathToFileURL(file).href)) as Registry).registry;

async function main() {
  const base = process.argv[2] ?? "HEAD^1";
  const changed = git("diff", "--name-only", "--no-renames", base, "HEAD").split("\n").filter(Boolean);
  const temp = mkdtempSync(join(tmpdir(), "affected-"));
  try {
    writeFileSync(join(temp, "registry.ts"), git("show", `${base}:${REGISTRY}`));
    const entries = await load(join(process.cwd(), REGISTRY));
    const names = affected(entries, changed, { entries: await load(join(temp, "registry.ts")), demoIndex: git("show", `${base}:${DEMO_INDEX}`) });
    const summary = `${names.length} of ${entries.length} components can be affected by ${changed.length} changed files.`;
    console.log(`${summary}\n${names.join(", ")}`);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${JSON.stringify({ include: groups(names) })}\n`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n\n${names.join(", ")}\n`);
  } finally {
    rmSync(temp, { recursive: true });
  }
}

if (process.argv[1]?.endsWith("affected.ts")) main();
