import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "../packages/cli/src/cli.mjs";
import { applyThemeBlock, currentTheme, rewriteImports } from "../packages/cli/src/project.mjs";
import { mcpUrl } from "../packages/cli/src/mcp.mjs";
import { templates } from "../registry/templates";
import { needs } from "./helpers";

/*
 * The CLI (packages/cli) against the registry this repo builds into public/r.
 * `npm test` runs the registry build first, so these see the current items.
 */
const REGISTRY = join(__dirname, "../public/r");

function project(files: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "shifu-cli-"));
  for (const [path, content] of Object.entries({ "package.json": "{}", ...files })) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

async function cli(dir: string, ...args: string[]) {
  const out: string[] = [];
  const code = await run([...args, "--cwd", dir, "--registry", REGISTRY, "--no-install"], {
    log: (s: string) => out.push(s),
    error: (s: string) => out.push(s),
  });
  return { code, out: out.join("\n") };
}

const read = (dir: string, p: string) => readFileSync(join(dir, p), "utf8");

test("init writes config, theme block and cn() helper", async () => {
  const dir = project({ "app/globals.css": '@import "tailwindcss";\n\nbody { margin: 0; }\n' });
  const { code } = await cli(dir, "init", "--theme", "porcelain");
  assert.equal(code, 0);
  assert.equal(JSON.parse(read(dir, "shifu.json")).theme, "porcelain");
  const css = read(dir, "app/globals.css");
  assert.equal(currentTheme(css), "porcelain");
  assert.match(css, /^@import "tailwindcss";/);
  assert.match(css, /body \{ margin: 0; \}/, "keeps the user's own CSS");
  assert.match(css, /--color-surface: var\(--surface\);/);
  assert.ok(existsSync(join(dir, "lib/utils.ts")));
});

test("add resolves registry dependencies and is idempotent", needs("auth-form"), async () => {
  const dir = project({ "app/globals.css": '@import "tailwindcss";\n' });
  const first = await cli(dir, "add", "auth-form");
  assert.equal(first.code, 0, first.out);
  for (const f of ["components/ui/auth-form.tsx", "components/ui/button.tsx", "components/ui/input.tsx", "lib/utils.ts"]) {
    assert.ok(existsSync(join(dir, f)), `${f} should exist`);
  }
  assert.match(first.out, /npm install .*lucide-react/);
  const again = await cli(dir, "add", "auth-form");
  assert.doesNotMatch(again.out, /created/);
});

test("add leaves edited files alone unless --overwrite", needs("button"), async () => {
  const dir = project({ "app/globals.css": '@import "tailwindcss";\n' });
  await cli(dir, "add", "button");
  writeFileSync(join(dir, "components/ui/button.tsx"), "// mine\n");
  const kept = await cli(dir, "add", "button");
  assert.match(kept.out, /skipped/);
  assert.equal(read(dir, "components/ui/button.tsx"), "// mine\n");
  await cli(dir, "add", "button", "--overwrite");
  assert.notEqual(read(dir, "components/ui/button.tsx"), "// mine\n");
});

test("starter kits install the page at its route", { skip: !templates.some((t) => t.slug === "crm") }, async () => {
  const dir = project({ "app/globals.css": '@import "tailwindcss";\n' });
  const { code } = await cli(dir, "add", "crm");
  assert.equal(code, 0);
  assert.ok(existsSync(join(dir, "app/crm/page.tsx")));
});

test("src layout and custom alias", needs("pricing"), async () => {
  const dir = project({ "src/index.css": '@import "tailwindcss";\n' });
  await cli(dir, "init");
  const cfg = JSON.parse(read(dir, "shifu.json"));
  assert.equal(cfg.root, "src");
  assert.equal(cfg.css, "src/index.css");
  writeFileSync(join(dir, "shifu.json"), JSON.stringify({ ...cfg, alias: "~/" }));
  await cli(dir, "add", "pricing");
  const src = read(dir, "src/components/ui/pricing.tsx");
  assert.match(src, /from "~\/lib\/utils"/);
  assert.doesNotMatch(src, /from "@\//);
});

test("theme switches replace the block instead of stacking", async () => {
  const dir = project({ "app/globals.css": '@import "tailwindcss";\n' });
  await cli(dir, "init");
  await cli(dir, "theme", "cobalt");
  await cli(dir, "theme", "ledger");
  const css = read(dir, "app/globals.css");
  assert.equal(css.match(/shifu-design theme: start/g)?.length, 1);
  assert.equal(currentTheme(css), "ledger");
  assert.equal(JSON.parse(read(dir, "shifu.json")).theme, "ledger");
});

test("unknown names fail with a suggestion", needs("button"), async () => {
  const dir = project();
  const { code, out } = await cli(dir, "add", "buton");
  assert.equal(code, 1);
  assert.match(out, /Did you mean button/);
});

test("mcp merges into existing client configs", async () => {
  const dir = project({ ".cursor/mcp.json": JSON.stringify({ mcpServers: { other: { url: "https://x" } } }) });
  const { code } = await cli(dir, "mcp", "--client", "claude,cursor", "--key");
  assert.equal(code, 0);
  const cursor = JSON.parse(read(dir, ".cursor/mcp.json"));
  assert.ok(cursor.mcpServers.other, "keeps other servers");
  assert.equal(cursor.mcpServers["shifu-design"].url, "https://design.shifulab.com/api/mcp");
  const claude = JSON.parse(read(dir, ".mcp.json"));
  assert.equal(claude.mcpServers["shifu-design"].type, "http");
  assert.match(claude.mcpServers["shifu-design"].headers.Authorization, /\$\{SHIFU_DESIGN_KEY\}/);
});

test("helpers", () => {
  assert.equal(mcpUrl("https://design.shifulab.com/r/"), "https://design.shifulab.com/api/mcp");
  assert.equal(rewriteImports('import { cn } from "@/lib/utils";', "~/"), 'import { cn } from "~/lib/utils";');
  assert.equal(applyThemeBlock("", "/* shifu-design theme: start */\n/* shifu-design theme: end */"), '@import "tailwindcss";\n\n/* shifu-design theme: start */\n/* shifu-design theme: end */\n');
});
