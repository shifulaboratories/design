import { SITE_NAME, SITE_URL, seoPages, type SeoKind } from "@/lib/seo";
import { installCommand } from "@/lib/links";
import { isPrivate, settings } from "@/lib/settings";

export const dynamic = "force-static";

const sections: { kind: SeoKind; title: string }[] = [
  { kind: "page", title: "Site" },
  { kind: "component", title: "Components" },
  { kind: "example", title: "Examples" },
];

/** llms.txt (llmstxt.org): a plain map of the site for agents and LLM crawlers. */
export function GET() {
  const pages = seoPages();
  const body = [
    `# ${SITE_NAME}`,
    "",
    `> ${isPrivate ? "Private themes and" : "Free, open-source (MIT) themes and copy-paste"} React + Tailwind v4 components from ${settings.owner.name}. Every component is a shadcn registry item, and agents can search and install them over MCP.`,
    "",
    `- MCP server (Streamable HTTP): ${SITE_URL}/api/mcp`,
    `- Registry index (shadcn): ${SITE_URL}/r/registry.json`,
    `- Agent manifest with tags and use-when hints: ${SITE_URL}/r/manifest.json`,
    `- Install one item: ${installCommand(["<name>"])}`,
    `- Full component docs in one file (props, usage, accessibility, related): ${SITE_URL}/llms-full.txt`,
    "",
    ...sections.flatMap(({ kind, title }) => [
      `## ${title}`,
      "",
      ...pages.filter((p) => p.kind === kind).map((p) => `- [${(p.card?.title ?? p.title).replace(/\.$/, "")}](${SITE_URL}${p.path === "/" ? "" : p.path}): ${p.card?.text ?? p.description}`),
      "",
    ]),
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
