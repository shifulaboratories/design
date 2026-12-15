/**
 * One-command MCP setup. Writes the project-level config file each client
 * reads, merging with whatever servers are already there.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export const SERVER_NAME = "shifu-design";
export const KEY_ENV = "SHIFU_DESIGN_KEY";

export const CLIENTS = {
  claude: {
    label: "Claude Code",
    file: () => ".mcp.json",
    entry: (url, withKey) => ({
      type: "http",
      url,
      ...(withKey ? { headers: { Authorization: `Bearer \${${KEY_ENV}}` } } : {}),
    }),
    root: "mcpServers",
  },
  cursor: {
    label: "Cursor",
    file: () => ".cursor/mcp.json",
    entry: (url, withKey) => ({
      url,
      ...(withKey ? { headers: { Authorization: `Bearer \${env:${KEY_ENV}}` } } : {}),
    }),
    root: "mcpServers",
  },
  vscode: {
    label: "VS Code",
    file: () => ".vscode/mcp.json",
    entry: (url, withKey) => ({
      type: "http",
      url,
      ...(withKey ? { headers: { Authorization: `Bearer \${env:${KEY_ENV}}` } } : {}),
    }),
    root: "servers",
  },
  windsurf: {
    label: "Windsurf",
    global: true,
    file: () => join(homedir(), ".codeium/windsurf/mcp_config.json"),
    entry: (url, withKey) => ({
      serverUrl: url,
      ...(withKey ? { headers: { Authorization: `Bearer \${env:${KEY_ENV}}` } } : {}),
    }),
    root: "mcpServers",
  },
};

/** The MCP endpoint for a registry setting ("https://x.com" or "https://x.com/r"). */
export function mcpUrl(registry) {
  return `${registry.replace(/\/+$/, "").replace(/\/r$/, "")}/api/mcp`;
}

/** Clients to configure when none is named: Claude Code always, plus any editor folder that exists. */
export function detectClients(cwd) {
  const found = ["claude"];
  if (existsSync(join(cwd, ".cursor"))) found.push("cursor");
  if (existsSync(join(cwd, ".vscode"))) found.push("vscode");
  return found;
}

/** Adds or updates the server in one client's config. Returns the file and whether it changed. */
export async function configureClient(cwd, client, url, { withKey = false, dryRun = false } = {}) {
  const spec = CLIENTS[client];
  if (!spec) throw new Error(`Unknown client "${client}". Use one of: ${Object.keys(CLIENTS).join(", ")}.`);
  const file = spec.file();
  const path = spec.global ? file : join(cwd, file);
  let config = {};
  try {
    config = JSON.parse(await readFile(path, "utf8"));
  } catch (err) {
    if (err.code !== "ENOENT") throw new Error(`${file} is not valid JSON, so it was left alone: ${err.message}`);
  }
  const before = JSON.stringify(config);
  config[spec.root] = { ...(config[spec.root] ?? {}), [SERVER_NAME]: spec.entry(url, withKey) };
  const changed = JSON.stringify(config) !== before;
  if (changed && !dryRun) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, JSON.stringify(config, null, 2) + "\n");
  }
  return { client, label: spec.label, file, changed };
}
