import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { join } from "node:path";
import { createRegistry, lookup, resolveTree, suggest, itemName } from "./registry.mjs";
import {
  CONFIG_FILE,
  currentTheme,
  detectConfig,
  install,
  installCommand,
  loadConfig,
  missingPackages,
  packageManager,
  rewriteImports,
  saveConfig,
  targetPath,
  writeProjectFile,
  writeTheme,
} from "./project.mjs";
import { CLIENTS, KEY_ENV, configureClient, detectClients, mcpUrl } from "./mcp.mjs";

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (color ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const dim = paint(2);
const bold = paint(1);
const green = paint(32);
const yellow = paint(33);
const accent = paint(38 + ";5;202");

const HELP = `${bold("shifu-design")} · components from the Shifu Design Library (design.shifulab.com)

${bold("Usage")}
  npx shifu-design <command> [options]

${bold("Commands")}
  init                 Set up this project: shifu.json, a theme in your stylesheet, cn() helper
  add <name...>        Add components, recipes or starter kits, with everything they import
  list [query]         Browse what's available (filter by text or category)
  info <name>          What a component is for, its tags and what it pulls in
  theme [name]         Show the current theme, or switch to another one
  mcp                  Connect the library's MCP server to Claude Code, Cursor or VS Code

${bold("Options")}
  -t, --theme <name>   Theme for init/add (soft, porcelain, cobalt, shifu, ...)
  -o, --overwrite      Replace files that already exist and differ
  -n, --dry-run        Show what would change without writing anything
      --no-install     Don't install npm packages; print the command instead
      --json           Machine-readable output for list and info
  -c, --client <name>  For mcp: claude, cursor, vscode, windsurf or all
      --key            For mcp: send your agent key from $${KEY_ENV}
      --registry <url> Use another registry (a URL or a local public/r folder)
      --cwd <dir>      Run in another directory
  -h, --help           Show this help
  -v, --version        Show the version

${bold("Examples")}
  npx shifu-design init --theme porcelain
  npx shifu-design add button pricing stat-card
  npx shifu-design add template-crm
  npx shifu-design list crm
  npx shifu-design mcp --client cursor
`;

const OPTIONS = {
  theme: { type: "string", short: "t" },
  overwrite: { type: "boolean", short: "o" },
  "dry-run": { type: "boolean", short: "n" },
  "no-install": { type: "boolean" },
  json: { type: "boolean" },
  client: { type: "string", short: "c", multiple: true },
  key: { type: "boolean" },
  registry: { type: "string" },
  cwd: { type: "string" },
  yes: { type: "boolean", short: "y" },
  help: { type: "boolean", short: "h" },
  version: { type: "boolean", short: "v" },
};

export async function run(argv, io = { log: console.log, error: console.error }) {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true, strict: true });
  } catch (err) {
    io.error(`${err.message}\n\nRun ${bold("npx shifu-design --help")} for usage.`);
    return 1;
  }
  const { values: opts, positionals } = parsed;
  const [command, ...args] = positionals;

  if (opts.version) {
    io.log(await version());
    return 0;
  }
  if (opts.help || !command || command === "help") {
    io.log(HELP);
    return 0;
  }

  const ctx = { cwd: opts.cwd ?? process.cwd(), opts, args, io };
  const commands = { init, add, list, ls: list, info, theme, mcp };
  const fn = commands[command];
  if (!fn) {
    io.error(`Unknown command "${command}".\n\n${HELP}`);
    return 1;
  }
  try {
    return (await fn(ctx)) ?? 0;
  } catch (err) {
    io.error(`${yellow("Error:")} ${err.message}`);
    return 1;
  }
}

async function version() {
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  return pkg.version;
}

/** Config from shifu.json, or a guess for a project that hasn't run init. */
async function config(ctx) {
  const saved = await loadConfig(ctx.cwd);
  const cfg = saved ?? (await detectConfig(ctx.cwd));
  if (ctx.opts.registry) cfg.registry = ctx.opts.registry;
  return { cfg, saved: Boolean(saved) };
}

function report(io, status, path) {
  const mark = {
    created: green("+ created  "),
    updated: green("~ updated  "),
    unchanged: dim("= unchanged"),
    skipped: yellow("! skipped  "),
  }[status];
  io.log(`  ${mark} ${path}`);
}

async function ensurePackages(ctx, packages) {
  const missing = await missingPackages(ctx.cwd, packages);
  if (!missing.length) return;
  const cmd = installCommand(packageManager(ctx.cwd), missing).join(" ");
  if (ctx.opts["no-install"] || ctx.opts["dry-run"]) {
    ctx.io.log(`\nInstall the packages these files import:\n  ${bold(cmd)}`);
    return;
  }
  ctx.io.log(`\n${dim("$")} ${cmd}`);
  if (!install(ctx.cwd, missing)) ctx.io.log(yellow(`Install failed. Run it yourself: ${cmd}`));
}

async function loadTheme(reg, slug) {
  const item = await reg.item(`theme-${slug.replace(/^theme-/, "")}`);
  if (!item) {
    const m = await reg.manifest();
    throw new Error(`No theme "${slug}". Themes: ${m.themes.map((t) => t.slug).join(", ")}.`);
  }
  return item;
}

async function readCss(ctx, cfg) {
  try {
    return await readFile(join(ctx.cwd, cfg.css), "utf8");
  } catch {
    return "";
  }
}

// ── init ─────────────────────────────────────────────────────────────
async function init(ctx, { quiet = false } = {}) {
  const { cfg } = await config(ctx);
  if (ctx.opts.theme) cfg.theme = ctx.opts.theme.replace(/^theme-/, "");
  const reg = createRegistry(cfg.registry);
  const dry = ctx.opts["dry-run"];
  const io = ctx.io;

  const themeItem = await loadTheme(reg, cfg.theme);
  const utils = await reg.item("utils");
  if (!utils) throw new Error(`The registry at ${reg.base} has no utils item.`);

  if (!quiet) io.log(`${accent("✱")} Setting up Shifu Design ${dim(`(theme: ${cfg.theme})`)}\n`);
  report(io, await saveConfig(ctx.cwd, cfg, { dryRun: dry }), CONFIG_FILE);
  report(io, await writeTheme(ctx.cwd, cfg, themeItem, { dryRun: dry }), `${cfg.css} ${dim(`(${cfg.theme} theme)`)}`);
  for (const file of utils.files) {
    const path = targetPath(cfg, file);
    report(io, await writeProjectFile(ctx.cwd, path, file.content, { overwrite: ctx.opts.overwrite, dryRun: dry }), path);
  }
  await ensurePackages(ctx, utils.dependencies ?? []);
  if (!quiet) {
    io.log(`\nNext: ${bold("npx shifu-design add button")}  ·  browse: ${bold("npx shifu-design list")}`);
    io.log(dim(`The theme lists fonts it expects; load them with next/font or a stylesheet, or the system fonts are used.`));
  }
  return 0;
}

// ── add ──────────────────────────────────────────────────────────────
async function add(ctx) {
  if (!ctx.args.length) throw new Error("Name at least one item, for example: npx shifu-design add button");
  let { cfg, saved } = await config(ctx);
  const io = ctx.io;
  const dry = ctx.opts["dry-run"];
  if (!saved) {
    io.log(`${dim(`No ${CONFIG_FILE} yet, so running init first.`)}`);
    await init(ctx, { quiet: true });
    ({ cfg } = await config(ctx));
    io.log("");
  }
  const reg = createRegistry(cfg.registry);

  const roots = [];
  for (const name of ctx.args) {
    const item = await lookup(reg, name);
    if (!item) {
      const hints = suggest(await reg.manifest(), name);
      throw new Error(`Nothing called "${name}".${hints.length ? ` Did you mean ${hints.join(", ")}?` : ""} See: npx shifu-design list`);
    }
    roots.push(item);
  }

  const tree = await resolveTree(reg, roots);
  const themes = tree.filter((i) => i.type === "registry:theme");
  const files = tree.filter((i) => i.type !== "registry:theme");

  io.log(`${accent("✱")} Adding ${roots.map((r) => bold(r.name)).join(", ")}${files.length > roots.length ? dim(` and ${files.length - roots.length} item(s) they use`) : ""}\n`);

  const packages = new Set();
  const counts = { created: 0, updated: 0, unchanged: 0, skipped: 0 };
  for (const item of files) {
    for (const dep of item.dependencies ?? []) packages.add(dep);
    for (const file of item.files ?? []) {
      const path = targetPath(cfg, file);
      const status = await writeProjectFile(ctx.cwd, path, rewriteImports(file.content, cfg.alias), {
        overwrite: ctx.opts.overwrite,
        dryRun: dry,
      });
      counts[status]++;
      report(io, status, path);
    }
  }

  // Theme: an explicit --theme wins; otherwise a kit's own theme is applied only if the project has none.
  const css = await readCss(ctx, cfg);
  const active = currentTheme(css);
  const wanted = ctx.opts.theme?.replace(/^theme-/, "") ?? null;
  if (wanted && wanted !== active) {
    report(io, await writeTheme(ctx.cwd, cfg, await loadTheme(reg, wanted), { dryRun: dry }), `${cfg.css} ${dim(`(${wanted} theme)`)}`);
    if (!dry) await saveConfig(ctx.cwd, { ...cfg, theme: wanted });
  } else if (!wanted) {
    const suggested = [
      ...themes.map((t) => t.name.replace(/^theme-/, "")),
      ...roots.map((r) => r.meta?.theme).filter(Boolean),
    ].find((t) => t !== active);
    if (suggested) io.log(`\n${dim("Designed in the")} ${suggested} ${dim("theme. Switch with:")} npx shifu-design theme ${suggested}`);
  }

  if (counts.skipped) {
    io.log(yellow(`\n${counts.skipped} file(s) already exist with different content and were left alone. Re-run with --overwrite to replace them.`));
  }
  await ensurePackages(ctx, [...packages]);
  if (dry) io.log(dim("\nDry run: nothing was written."));
  const page = roots.find((r) => r.files?.some((f) => f.target));
  if (page && !dry) io.log(`\nOpen ${bold("/" + page.files.find((f) => f.target).target.replace(/^app\/?|\/?page\.tsx$/g, ""))} to see the page.`);
  return 0;
}

// ── list ─────────────────────────────────────────────────────────────
async function list(ctx) {
  const { cfg } = await config(ctx);
  const m = await createRegistry(cfg.registry).manifest();
  const q = ctx.args.join(" ").toLowerCase();
  const hit = (...fields) => !q || fields.flat().filter(Boolean).some((f) => String(f).toLowerCase().includes(q));

  const components = m.components.filter((c) => hit(c.name, c.title, c.category, c.description, c.tags));
  const recipes = m.recipes.filter((r) => hit(r.slug, r.title, r.description, r.tags, "recipe"));
  const templates = m.templates.filter((t) => hit(t.slug, t.title, t.description, t.tags, "template", "kit"));
  const themes = m.themes.filter((t) => hit(t.slug, t.name, t.tagline, "theme"));

  if (ctx.opts.json) {
    ctx.io.log(JSON.stringify({ components, recipes, templates, themes }, null, 2));
    return 0;
  }
  const io = ctx.io;
  const byCat = new Map();
  for (const c of components) byCat.set(c.category, [...(byCat.get(c.category) ?? []), c]);
  for (const [cat, items] of byCat) {
    io.log(`\n${bold(cat)} ${dim(`(${items.length})`)}`);
    for (const c of items) io.log(`  ${c.name.padEnd(26)} ${dim(trim(c.description, 70))}`);
  }
  if (templates.length) {
    io.log(`\n${bold("starter kits")} ${dim("(add template-<name>)")}`);
    for (const t of templates) io.log(`  ${`template-${t.slug}`.padEnd(26)} ${dim(trim(t.description, 70))}`);
  }
  if (recipes.length) {
    io.log(`\n${bold("recipes")} ${dim("(add recipe-<name>)")}`);
    for (const r of recipes) io.log(`  ${`recipe-${r.slug}`.padEnd(26)} ${dim(trim(r.description, 70))}`);
  }
  if (themes.length) {
    io.log(`\n${bold("themes")} ${dim("(theme <name>)")}`);
    for (const t of themes) io.log(`  ${t.slug.padEnd(26)} ${dim(trim(t.tagline ?? "", 70))}`);
  }
  const total = components.length + recipes.length + templates.length + themes.length;
  if (!total) io.log(`Nothing matches "${q}".`);
  else io.log(dim(`\n${total} result(s). Add one: npx shifu-design add <name>`));
  return 0;
}

const trim = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// ── info ─────────────────────────────────────────────────────────────
async function info(ctx) {
  const name = ctx.args[0];
  if (!name) throw new Error("Name an item, for example: npx shifu-design info pricing");
  const { cfg } = await config(ctx);
  const reg = createRegistry(cfg.registry);
  const item = await lookup(reg, name);
  if (!item) {
    const hints = suggest(await reg.manifest(), name);
    throw new Error(`Nothing called "${name}".${hints.length ? ` Did you mean ${hints.join(", ")}?` : ""}`);
  }
  const summary = {
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    ...item.meta,
    dependencies: item.dependencies ?? [],
    uses: (item.registryDependencies ?? []).map(itemName).filter((n) => n !== "utils"),
    files: (item.files ?? []).map((f) => targetPath(cfg, f)),
  };
  if (ctx.opts.json) {
    ctx.io.log(JSON.stringify(summary, null, 2));
    return 0;
  }
  const io = ctx.io;
  io.log(`${bold(summary.title)} ${dim(`(${summary.name})`)}\n${summary.description}`);
  if (summary.useWhen) io.log(`\n${bold("Use when")} ${summary.useWhen}`);
  if (summary.category) io.log(`${bold("Category")} ${summary.category}`);
  if (summary.theme) io.log(`${bold("Designed in")} ${summary.theme}`);
  if (summary.tags?.length) io.log(`${bold("Tags")} ${summary.tags.join(", ")}`);
  if (summary.uses.length) io.log(`${bold("Uses")} ${summary.uses.join(", ")}`);
  if (summary.dependencies.length) io.log(`${bold("Packages")} ${summary.dependencies.join(", ")}`);
  if (summary.files.length) io.log(`${bold("Files")} ${summary.files.join(", ")}`);
  io.log(dim(`\nAdd it: npx shifu-design add ${summary.name}`));
  return 0;
}

// ── theme ────────────────────────────────────────────────────────────
async function theme(ctx) {
  const { cfg, saved } = await config(ctx);
  const reg = createRegistry(cfg.registry);
  const slug = (ctx.args[0] ?? ctx.opts.theme)?.replace(/^theme-/, "");
  const active = currentTheme(await readCss(ctx, cfg));
  if (!slug) {
    const m = await reg.manifest();
    ctx.io.log(`Current theme: ${bold(active ?? "none")} ${dim(`(${cfg.css})`)}\n`);
    for (const t of m.themes) ctx.io.log(`  ${t.slug === active ? green("●") : " "} ${t.slug.padEnd(16)} ${dim(t.tagline ?? "")}`);
    ctx.io.log(dim(`\nSwitch: npx shifu-design theme <name>`));
    return 0;
  }
  const item = await loadTheme(reg, slug);
  const dry = ctx.opts["dry-run"];
  report(ctx.io, await writeTheme(ctx.cwd, cfg, item, { dryRun: dry }), `${cfg.css} ${dim(`(${slug} theme)`)}`);
  if (!dry && (saved || cfg.theme !== slug)) await saveConfig(ctx.cwd, { ...cfg, theme: slug });
  return 0;
}

// ── mcp ──────────────────────────────────────────────────────────────
async function mcp(ctx) {
  const { cfg } = await config(ctx);
  const requested = (ctx.opts.client ?? []).flatMap((c) => c.split(",")).map((c) => c.trim().toLowerCase());
  const clients = requested.includes("all")
    ? Object.keys(CLIENTS)
    : requested.length
      ? requested.map((c) => ({ "claude-code": "claude", code: "vscode", "vs-code": "vscode" })[c] ?? c)
      : detectClients(ctx.cwd);
  const url = mcpUrl(/^https?:/.test(cfg.registry) ? cfg.registry : "https://design.shifulab.com");
  const io = ctx.io;
  io.log(`${accent("✱")} Connecting ${bold(url)}\n`);
  for (const client of clients) {
    const r = await configureClient(ctx.cwd, client, url, { withKey: ctx.opts.key, dryRun: ctx.opts["dry-run"] });
    report(io, r.changed ? "updated" : "unchanged", `${r.file} ${dim(`(${r.label})`)}`);
  }
  if (ctx.opts.key) {
    io.log(`\nThe config reads your agent key from ${bold(KEY_ENV)}, so the key never lands in a committed file:`);
    io.log(`  export ${KEY_ENV}=sdk_...   ${dim("(make one at https://design.shifulab.com/components?category=saved)")}`);
  }
  io.log(`\nRestart your editor or start a new Claude Code session, then ask: ${dim('"find me a pricing section from shifu-design"')}`);
  if (!clients.includes("cursor") || !clients.includes("vscode")) io.log(dim(`Other editors: npx shifu-design mcp --client cursor|vscode|windsurf|all`));
  return 0;
}
