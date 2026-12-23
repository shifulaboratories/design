/**
 * Every URL, command and prompt the site hands out for copying.
 * Kept in one place so the component pages, recipes and ⌘K agree.
 */
import { isPrivate, nameInText, settings } from "@/lib/settings";

export const SITE = settings.url;
export const MCP_URL = `${SITE}/api/mcp`;

export const registryUrl = (name: string, site = SITE) => `${site}/r/${name}.json`;

/**
 * How one registry item names another, in install commands and dependencies. A public library uses
 * full URLs, which work with no setup. A private one uses @slug/name: the shadcn CLI only sends a
 * registry's sign-in headers to items named that way, never to a dependency given as a URL.
 */
export const itemRef = (name: string, site = SITE) => (isPrivate ? `@${settings.slug}/${name}` : registryUrl(name, site));

const headers = Object.entries(settings.accessHeaders ?? {});

/** What a project adds to components.json, once, before installing from a private library. */
export const registryConfig = JSON.stringify(
  { registries: { [`@${settings.slug}`]: headers.length ? { url: registryUrl("{name}"), headers: settings.accessHeaders } : registryUrl("{name}") } },
  null,
  2,
);

/** MCP client config for an editor. `extra` adds headers, like a person's agent key. Editors write ${NAME} as ${env:NAME}. */
export const mcpServer = (url: string, extra: Record<string, string> = {}) => {
  const access = headers.map(([k, v]) => [k, v.replace(/\$\{(\w+)\}/g, "${env:$1}")]);
  const all = { ...Object.fromEntries(access), ...extra };
  return { url, ...(Object.keys(all).length ? { headers: all } : {}) };
};

/** One shadcn command that installs every item named. */
export const installCommand = (names: string[], site = SITE) => `npx shadcn@latest add ${names.map((n) => itemRef(n, site)).join(" ")}`;

/** The Claude Code command that connects the library. Header values keep ${NAME}, so the shell fills them in. */
export const connectCommand = (url: string, extra: Record<string, string> = {}) =>
  [
    `claude mcp add --transport http ${settings.slug} ${url}`,
    ...Object.entries({ ...settings.accessHeaders, ...extra }).map(([k, v]) => `--header "${k}: ${v}"`),
  ].join(" \\\n  ");

export const mcpCommand = connectCommand(MCP_URL);

/** v0 opens any shadcn registry item from its URL. */
export const v0Url = (name: string) => `https://v0.dev/chat/api/open?url=${encodeURIComponent(registryUrl(name))}`;

/** Starts a new Claude chat with the prompt filled in. */
export const claudeUrl = (prompt: string) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`;

type PromptItem = {
  name: string;
  title: string;
  description: string;
  useWhen?: string;
  registryDependencies?: string[];
  dependencies?: string[];
};

const setupLines = [
  ...(isPrivate ? [`This library is private. Before installing, merge this into components.json:\n${registryConfig}`] : []),
  `Theme: the components read CSS variables. If the project has no theme from this library yet, install one first, for example \`${installCommand([`theme-${settings.themes.default}`])}\`. Every theme is listed in ${SITE}/r/manifest.json.`,
  `Without the shadcn CLI: each registry URL is JSON whose files[].content is the source. Save it at files[].path, and add lib/utils.ts from ${registryUrl("utils")}.`,
  `For more parts, connect the library's MCP server: ${mcpCommand}`,
];

/** A prompt a coding agent can act on without visiting the site. */
export function componentPrompt(item: PromptItem) {
  const deps = ["clsx", "tailwind-merge", ...(item.dependencies ?? [])];
  return [
    `Add the "${item.title}" component from ${nameInText} (${SITE}) to this project.`,
    "",
    `What it is: ${item.description}`,
    item.useWhen ? `Use it when: ${item.useWhen}` : null,
    "",
    `Install: ${installCommand([item.name])}`,
    item.registryDependencies?.length ? `It also pulls in: ${item.registryDependencies.join(", ")}.` : null,
    `npm packages: ${deps.join(", ")}.`,
    "",
    ...setupLines,
    "",
    `Then use <${pascal(item.name)}> where it fits, match the existing page's data, and show me the result.`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export function recipePrompt(recipe: { slug: string; title: string; description: string; components: string[] }) {
  return [
    `Build a "${recipe.title}" from ${nameInText} (${SITE}).`,
    "",
    recipe.description,
    "",
    `Install it: ${installCommand([`recipe-${recipe.slug}`])}`,
    `That one command adds components/recipes/${recipe.slug}.tsx and every part it uses (${recipe.components.join(", ")}).`,
    "",
    ...setupLines,
    "",
    "Render it on a route, swap the sample data for this project's real data, and show me the result.",
  ].join("\n");
}

function pascal(name: string) {
  return name.replace(/(^|-)([a-z])/g, (_, __, c: string) => c.toUpperCase());
}
