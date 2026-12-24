/**
 * Every URL, command and prompt the site hands out for copying.
 * Kept in one place so the component pages, recipes and ⌘K agree.
 */

export const SITE = "https://design.shifulab.com";
export const MCP_URL = `${SITE}/api/mcp`;

/** The template companies copy to get a library of their own. */
export const LIBRARY_REPO_URL = "https://github.com/shifulaboratories/internal-design-library";

export const registryUrl = (name: string) => `${SITE}/r/${name}.json`;

/** One shadcn command that installs every item named. */
export const installCommand = (names: string[]) =>
  `npx shadcn@latest add ${names.map(registryUrl).join(" ")}`;

export const mcpCommand = `claude mcp add --transport http shifu-design ${MCP_URL}`;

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
  `Theme: the components read CSS variables. If the project has no Shifu theme yet, install one first, for example \`npx shadcn@latest add ${registryUrl("theme-soft")}\`. Every theme is listed in ${SITE}/r/manifest.json.`,
  `Without the shadcn CLI: each registry URL is JSON whose files[].content is the source. Save it at files[].path, and add lib/utils.ts from ${registryUrl("utils")}.`,
  `For more parts, connect the library's MCP server: ${mcpCommand}`,
];

/** A prompt a coding agent can act on without visiting the site. */
export function componentPrompt(item: PromptItem) {
  const deps = ["clsx", "tailwind-merge", ...(item.dependencies ?? [])];
  return [
    `Add the "${item.title}" component from the Shifu Design Library (${SITE}) to this project.`,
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
    `Build a "${recipe.title}" from the Shifu Design Library (${SITE}).`,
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
