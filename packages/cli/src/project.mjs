/**
 * Everything that touches the user's project: the shifu.json config, where
 * files go, the theme block in the global stylesheet and npm packages.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { DEFAULT_REGISTRY } from "./registry.mjs";

export const CONFIG_FILE = "shifu.json";
const CSS_START = "/* shifu-design theme: start */";
const CSS_END = "/* shifu-design theme: end */";

const CSS_CANDIDATES = [
  "app/globals.css",
  "src/app/globals.css",
  "styles/globals.css",
  "src/styles/globals.css",
  "src/index.css",
  "src/globals.css",
  "app/app.css",
  "src/app.css",
];

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw new Error(`Could not read ${path}: ${err.message}`);
  }
}

/** Guesses sensible settings for a project that has no shifu.json yet. */
export async function detectConfig(cwd) {
  const src = existsSync(join(cwd, "src")) && !existsSync(join(cwd, "app")) && !existsSync(join(cwd, "components"));
  const root = src ? "src" : ".";
  const shadcn = await readJson(join(cwd, "components.json"));
  const css = shadcn?.tailwind?.css ?? CSS_CANDIDATES.find((p) => existsSync(join(cwd, p))) ?? join(root, "app/globals.css");
  return {
    registry: DEFAULT_REGISTRY,
    theme: "soft",
    css: normalise(css),
    root: normalise(root),
    alias: "@/",
  };
}

const normalise = (p) => p.replace(/\\/g, "/").replace(/^\.\//, "") || ".";

export async function loadConfig(cwd) {
  const found = await readJson(join(cwd, CONFIG_FILE));
  return found ? { ...(await detectConfig(cwd)), ...found } : null;
}

export async function saveConfig(cwd, config, { dryRun = false } = {}) {
  const body = {
    registry: config.registry,
    theme: config.theme,
    css: config.css,
    root: config.root,
    alias: config.alias,
  };
  if (body.registry === DEFAULT_REGISTRY) delete body.registry;
  return writeProjectFile(cwd, CONFIG_FILE, JSON.stringify(body, null, 2) + "\n", { overwrite: true, dryRun });
}

/** Where a registry file lands. Paths in the registry are relative to the source root. */
export function targetPath(config, file) {
  const rel = file.target || file.path;
  return normalise(config.root === "." ? rel : join(config.root, rel));
}

/** Registry sources import with "@/"; rewrite that when the project uses another alias. */
export function rewriteImports(source, alias) {
  if (!alias || alias === "@/") return source;
  return source.replace(/(from\s+["']|import\(\s*["'])@\//g, `$1${alias}`);
}

/**
 * Writes one file. Returns "created", "updated", "unchanged" or "skipped"
 * (exists with different content and overwrite is off).
 */
export async function writeProjectFile(cwd, rel, content, { overwrite = false, dryRun = false } = {}) {
  const abs = join(cwd, rel);
  let current = null;
  try {
    current = await readFile(abs, "utf8");
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
  if (current === content) return "unchanged";
  if (current !== null && !overwrite) return "skipped";
  if (!dryRun) {
    await mkdir(dirname(abs), { recursive: true });
    await writeFile(abs, content);
  }
  return current === null ? "created" : "updated";
}

/** Turns a registry:theme item into the CSS block we keep between markers. */
export function themeCss(item) {
  const slug = item.name.replace(/^theme-/, "");
  const lines = [CSS_START, `/* theme: ${slug}. Switch with: npx shifu-design theme <name> */`];
  const theme = item.cssVars?.theme ?? {};
  if (Object.keys(theme).length) {
    lines.push("@theme inline {");
    for (const [k, v] of Object.entries(theme)) lines.push(`  --${k}: ${v};`);
    lines.push("}");
  }
  const light = item.cssVars?.light ?? {};
  if (Object.keys(light).length) {
    lines.push(":root {");
    for (const [k, v] of Object.entries(light)) lines.push(`  --${k}: ${v};`);
    lines.push("}");
  }
  for (const [selector, body] of Object.entries(item.css ?? {})) lines.push(...cssRule(selector, body, ""));
  lines.push(CSS_END);
  return lines.join("\n");
}

function cssRule(selector, body, indent) {
  const out = [`${indent}${selector} {`];
  for (const [k, v] of Object.entries(body)) {
    if (v && typeof v === "object") out.push(...cssRule(k, v, indent + "  "));
    else out.push(`${indent}  ${k}: ${v};`);
  }
  out.push(`${indent}}`);
  return out;
}

/** Puts the theme block into the stylesheet, replacing an earlier one. */
export function applyThemeBlock(existing, block) {
  const start = existing.indexOf(CSS_START);
  const end = existing.indexOf(CSS_END);
  if (start !== -1 && end > start) {
    return existing.slice(0, start) + block + existing.slice(end + CSS_END.length);
  }
  const lines = existing.split("\n");
  const at = lines.findIndex((l) => /@import\s+["']tailwindcss["']/.test(l));
  if (at === -1) {
    const head = existing.trim() ? existing.replace(/\n*$/, "\n\n") : "";
    return `@import "tailwindcss";\n\n${head ? head : ""}${block}\n`;
  }
  lines.splice(at + 1, 0, "", block);
  return lines.join("\n").replace(/\n*$/, "\n");
}

/** The theme slug currently in the stylesheet, if any. */
export function currentTheme(css) {
  const m = /shifu-design theme: start \*\/\s*\/\* theme: ([\w-]+)\./.exec(css);
  return m ? m[1] : null;
}

export async function writeTheme(cwd, config, themeItem, { dryRun = false } = {}) {
  const path = join(cwd, config.css);
  let existing = "";
  try {
    existing = await readFile(path, "utf8");
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
  const next = applyThemeBlock(existing, themeCss(themeItem));
  if (next === existing) return "unchanged";
  if (!dryRun) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, next);
  }
  return existing ? "updated" : "created";
}

export function packageManager(cwd) {
  const ua = process.env.npm_config_user_agent ?? "";
  if (existsSync(join(cwd, "bun.lockb")) || existsSync(join(cwd, "bun.lock"))) return "bun";
  if (existsSync(join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(cwd, "yarn.lock"))) return "yarn";
  if (existsSync(join(cwd, "package-lock.json"))) return "npm";
  for (const pm of ["pnpm", "yarn", "bun"]) if (ua.startsWith(pm)) return pm;
  return "npm";
}

/** Packages from the list that package.json does not already declare. */
export async function missingPackages(cwd, wanted) {
  const pkg = (await readJson(join(cwd, "package.json"))) ?? {};
  const have = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
  return [...new Set(wanted)].filter((name) => !have[name.replace(/(.)@.*$/, "$1")]);
}

export function installCommand(pm, packages) {
  const verb = pm === "npm" ? "install" : "add";
  return [pm, verb, ...packages];
}

export function install(cwd, packages) {
  const [cmd, ...args] = installCommand(packageManager(cwd), packages);
  const res = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  return res.status === 0;
}

export const rel = (cwd, p) => relative(cwd, join(cwd, p)) || ".";
