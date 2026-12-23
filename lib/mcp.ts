/**
 * The library's MCP server: tools an agent calls to find, rank and install
 * components, personalised by the caller's kit (favourites, themes, notes).
 *
 * Transport is MCP Streamable HTTP in stateless mode: every POST is one
 * JSON-RPC message and gets one JSON response. See app/api/mcp/route.ts.
 */
import { movedTo } from "@/registry/moved";
import { registry, categories, getEntry } from "@/registry";
import { libsUsed } from "@/registry/libs";
import sourcesJson from "@/registry/__generated__/sources-raw.json";
import templateSourcesJson from "@/registry/__generated__/templates.json";
import docsJson from "@/registry/__generated__/docs-raw.json";
import { a11yGuidance, componentMarkdown, type ComponentDocs } from "@/lib/component-docs";
import { getTemplate, templateTarget, templates } from "@/registry/templates";
import { installCommand, itemRef, registryConfig, SITE as OWN_SITE } from "@/lib/links";
import { isPrivate, settings } from "@/lib/settings";
import { defaultTheme, getTheme, themes, themeToCss } from "@/lib/themes";
import { emptyKit, NOTE_MAX, rankComponents, type Kit } from "@/lib/kit";

export const SITE = process.env.REGISTRY_URL ?? OWN_SITE;
const sources = sourcesJson as Record<string, { source: string; demo: string }>;
const templateSources = templateSourcesJson as Record<string, { source: string }>;
const docs = docsJson as Record<string, ComponentDocs>;

export const SERVER_INFO = { name: settings.slug, title: settings.name, version: "0.1.0" };
export const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const kitStep = templates.length
  ? `0. If the project is one of these, call get_starter_kit first (one command installs a whole working page you then adapt): ${templates.map((t) => t.title.replace(/^[A-Z](?=[a-z])/, (l) => l.toLowerCase())).join(", ")}.\n`
  : "";
const privateStep = isPrivate ? `Install commands need this in the project's components.json once, or they fail with "not authorized":\n${registryConfig}\n` : "";

export const INSTRUCTIONS = `${settings.name}: copy-paste React + Tailwind v4 components with swappable themes.
${privateStep}Workflow for building a page or site:
${kitStep}1. Call get_my_kit once. It returns the person's favourite components, favourite themes and their notes. Respect notes as instructions about how they like a component used.
2. Call get_theme for the theme to use (their first favourite theme, else "${defaultTheme.slug}") and add its CSS and the cn() helper to the project once.
3. Call plan_page for each page, or search_components for a specific need. Results are already ranked with the person's favourites and notes weighted in; prefer the top result unless it clearly doesn't fit.
4. Call get_component for each pick and write its source to components/ui/<name>.tsx (or run its install command). Also fetch everything listed under "Needs".
5. Use the demo in get_component as the usage reference, replacing its copy with real content. Call get_component_docs for the full props table, accessibility notes and related components (it is lighter than get_component when you only need the API).
Docs for every component are also at ${SITE}/llms-full.txt (everything in one file); ${SITE}/llms.txt maps the whole site.
If the person tells you they like or dislike a component, call favorite_component to remember it.`;

/* ---------- Tool definitions ---------- */

type Json = Record<string, unknown>;
type Ctx = { kit: Kit | null; save?: (kit: Kit) => Promise<void> };
type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: Json;
  annotations?: Json;
  run: (args: Json, ctx: Ctx) => Promise<string> | string;
};

const categorySlugs = categories.map((c) => c.slug);
const themeSlugs = themes.map((t) => t.slug);
const componentNames = registry.map((e) => e.name);

const installCmd = (name: string) => installCommand([name], SITE);

/** Every registry entry a component needs, depth first, without duplicates. */
function needs(name: string, seen = new Set<string>()): string[] {
  for (const dep of getEntry(name)?.registryDependencies ?? []) {
    if (seen.has(dep)) continue;
    seen.add(dep);
    needs(dep, seen);
  }
  return [...seen];
}

function line(r: ReturnType<typeof rankComponents>[number]) {
  const e = r.entry;
  const why = r.reasons.length ? ` [${r.reasons.join(", ")}]` : "";
  const note = r.note ? `\n  Their note: ${r.note}` : "";
  return `- ${e.name} (${e.category}): ${e.description}${e.useWhen ? ` Use when: ${e.useWhen}` : ""}${why}${note}`;
}

/** One line per exported component listing its props, for get_component. */
function propsSummary(name: string) {
  const d = docs[name];
  if (!d?.exports.length) return "";
  const rows = d.exports.map((x) => {
    const props = x.props.map((p) => `${p.name}${p.required ? "" : "?"}: ${p.type}${p.default ? ` = ${p.default}` : ""}`);
    const rest = x.inherits?.length ? ` (+ ${x.inherits.join(", ")})` : "";
    return `- <${x.name}> ${props.length ? props.join("; ") : "no props"}${rest}`;
  });
  const a11y = a11yGuidance[name] ?? [];
  return `\n## Props\n${rows.join("\n")}${a11y.length ? `\n\n## Accessibility\n${a11y.map((a) => `- ${a}`).join("\n")}` : ""}`;
}

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : undefined);
const num = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d;

/** Page recipes: ordered slots, each filled with the best-ranked component for that slot. */
const PAGE_TYPES: Record<string, { slot: string; query: string; category?: string; optional?: boolean }[]> = {
  landing: [
    { slot: "Navigation", query: "navbar header navigation" },
    { slot: "Hero", query: "hero landing headline" },
    { slot: "Social proof", query: "logos customers social proof", optional: true },
    { slot: "Features", query: "features benefits grid" },
    { slot: "How it works", query: "how it works steps process", optional: true },
    { slot: "Testimonial", query: "testimonial quote review", optional: true },
    { slot: "Pricing", query: "pricing plans tiers", optional: true },
    { slot: "FAQ", query: "faq questions", optional: true },
    { slot: "Closing CTA", query: "call to action signup closing", category: "sections" },
    { slot: "Footer", query: "footer links legal" },
  ],
  pricing: [
    { slot: "Navigation", query: "navbar header navigation" },
    { slot: "Plans", query: "pricing plans tiers" },
    { slot: "Reassurance", query: "trust proof chips", optional: true },
    { slot: "FAQ", query: "faq questions" },
    { slot: "Closing CTA", query: "call to action signup closing", category: "sections" },
    { slot: "Footer", query: "footer links legal" },
  ],
  dashboard: [
    { slot: "Headline metrics", query: "kpi metric stat dashboard" },
    { slot: "Pipeline or board", query: "pipeline board workflow", optional: true },
    { slot: "Records", query: "table rows data" },
    { slot: "Recent activity", query: "activity timeline events", optional: true },
  ],
  portfolio: [
    { slot: "Navigation", query: "navbar header navigation" },
    { slot: "Intro", query: "hero headline" },
    { slot: "Work", query: "portfolio projects index list" },
    { slot: "Testimonial", query: "testimonial quote", optional: true },
    { slot: "Contact CTA", query: "call to action closing", category: "sections" },
    { slot: "Footer", query: "footer links" },
  ],
};

const everyTool: Tool[] = [
  {
    name: "get_my_kit",
    title: "Get my kit",
    description:
      "Returns the connected person's saved preferences: favourite components (newest first), favourite themes (first is their default) and their notes on components. Call this first, once per session.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true },
    run: (_args, { kit }) => {
      if (!kit)
        return `No kit connected. Results are unpersonalised. The person can favourite components at ${SITE}/components and connect a key from ${SITE}/components?category=saved. Default theme: ${defaultTheme.slug}.`;
      const notes = Object.entries(kit.notes);
      return [
        `Default theme: ${kit.themes[0] ?? defaultTheme.slug}${kit.themes.length > 1 ? ` (also likes: ${kit.themes.slice(1).join(", ")})` : ""}`,
        `Favourite components: ${kit.favorites.length ? kit.favorites.join(", ") : "none yet"}`,
        notes.length ? `Notes:\n${notes.map(([n, t]) => `- ${n}: ${t}`).join("\n")}` : "Notes: none",
      ].join("\n");
    },
  },
  {
    name: "search_components",
    title: "Search components",
    description:
      "Finds components by what you need (e.g. 'pricing table', 'kpi cards', 'landing hero'). Results are ranked with the person's favourites and notes weighted in. Leave query empty to list everything in preference order.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What the component is for, in plain words." },
        category: { type: "string", enum: categorySlugs, description: "Optional filter." },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 8 },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    run: (args, { kit }) => {
      const category = categorySlugs.includes(args.category as never) ? (args.category as string) : undefined;
      const results = rankComponents(str(args.query) ?? "", kit ?? emptyKit(), {
        category,
        limit: num(args.limit, 1, 50, 8),
      });
      if (!results.length) return `Nothing matches. Categories: ${categorySlugs.join(", ")}. Try search_components with an empty query to see everything.`;
      return `${results.length} result(s), best first:\n${results.map(line).join("\n")}\n\nNext: get_component with a name.`;
    },
  },
  {
    name: "get_component",
    title: "Get component",
    description:
      "Returns a component's full source to save as components/ui/<name>.tsx, the components and npm packages it needs, an install command, a usage example, and the person's note on it if any.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", enum: componentNames },
        include_example: { type: "boolean", default: true },
      },
      required: ["name"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    run: (args, { kit }) => {
      const name = str(args.name) ?? "";
      const e = getEntry(name);
      if (!e && getEntry(movedTo[name])) return `"${name}" is now part of "${movedTo[name]}". Call get_component with that name.`;
      if (!e) return `Unknown component "${name}". Known: ${componentNames.join(", ")}`;
      const src = sources[name];
      const deps = needs(name);
      const note = kit?.notes[name];
      const parts = [
        `# ${e.title} (${e.name})`,
        e.description,
        e.useWhen ? `Use when: ${e.useWhen}` : "",
        note ? `\n**The person's note:** ${note}` : "",
        kit?.favorites.includes(name) ? "The person has favourited this." : "",
        `\nInstall: \`${installCmd(name)}\``,
        `Needs: lib/utils.ts (cn helper)${libsUsed(src.source).map((l) => `, ${l.path} (from ${itemRef(l.name, SITE)})`).join("")}${deps.length ? `, ${deps.map((d) => `components/ui/${d}.tsx`).join(", ")}` : ""}`,
        `npm: clsx tailwind-merge${(e.dependencies ?? []).map((d) => ` ${d}`).join("")}`,
        propsSummary(name),
        `\n## components/ui/${name}.tsx\n\`\`\`tsx\n${src.source.trim()}\n\`\`\``,
      ];
      if (args.include_example !== false) parts.push(`\n## Example usage\n\`\`\`tsx\n${src.demo.trim()}\n\`\`\``);
      return parts.filter(Boolean).join("\n");
    },
  },
  {
    name: "get_component_docs",
    title: "Get component docs",
    description:
      "Returns a component's documentation without its source: usage example, a props table for every exported component (type, default, required, description), accessibility notes and related components. Use it to learn a component's API or compare options before calling get_component.",
    inputSchema: {
      type: "object",
      properties: { name: { type: "string", enum: componentNames } },
      required: ["name"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    run: (args, { kit }) => {
      const name = str(args.name) ?? "";
      const d = docs[name];
      if (!d) return `Unknown component "${name}". Known: ${componentNames.join(", ")}`;
      const note = kit?.notes[name];
      const md = componentMarkdown(d, { site: SITE, demo: sources[name].demo, headingLevel: 1 });
      return note ? `${md}\n\n**The person's note:** ${note}` : md;
    },
  },
  {
    name: "plan_page",
    title: "Plan a page",
    description: `Proposes an ordered stack of components for a page, each slot filled with the best match for this person plus alternatives. Page types: ${Object.keys(PAGE_TYPES).join(", ")}.`,
    inputSchema: {
      type: "object",
      properties: {
        page_type: { type: "string", enum: Object.keys(PAGE_TYPES) },
        include_optional: { type: "boolean", default: true, description: "Include slots that not every page needs." },
      },
      required: ["page_type"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    run: (args, { kit }) => {
      const type = str(args.page_type) ?? "";
      const recipe = PAGE_TYPES[type];
      if (!recipe) return `Unknown page type. Use one of: ${Object.keys(PAGE_TYPES).join(", ")}.`;
      const k = kit ?? emptyKit();
      const used = new Set<string>();
      const rows: string[] = [];
      for (const s of recipe) {
        if (s.optional && args.include_optional === false) continue;
        const ranked = rankComponents(s.query, k, { category: s.category }).filter((r) => !used.has(r.entry.name));
        if (!ranked.length) continue;
        const [pick, ...alts] = ranked;
        used.add(pick.entry.name);
        const why = pick.reasons.length ? ` (${pick.reasons.join(", ")})` : "";
        const note = pick.note ? ` Their note: ${pick.note}` : "";
        // Only offer real swaps: same kind of thing, and a reasonable match for the slot.
        const alt = alts
          .filter((a) => a.entry.category === pick.entry.category && a.relevance >= pick.relevance * 0.4)
          .slice(0, 2)
          .map((a) => a.entry.name);
        rows.push(`${rows.length + 1}. ${s.slot}${s.optional ? " (optional)" : ""}: ${pick.entry.name}${why}.${note}${alt.length ? ` Alternatives: ${alt.join(", ")}.` : ""}`);
      }
      return `${type} page, theme ${k.themes[0] ?? defaultTheme.slug}:\n${rows.join("\n")}\n\nNext: get_component for each pick.`;
    },
  },
  {
    name: "get_theme",
    title: "Get theme setup",
    description:
      "Returns everything to set a project up for a theme: the CSS for globals.css, the fonts to load, the cn() helper and the npm packages. Omit slug to use the person's default theme.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", enum: themeSlugs } },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    run: (args, { kit }) => {
      const slug = str(args.slug) ?? kit?.themes[0] ?? defaultTheme.slug;
      const t = getTheme(slug);
      const others = themes.filter((x) => x.slug !== t.slug).map((x) => `${x.slug} (${x.tagline})`);
      return [
        `# ${t.name} theme (${t.slug}, ${t.mode})`,
        t.description,
        `Fonts: ${t.fonts.map((f) => `${f.name} for ${f.role.toLowerCase()}`).join("; ")}. Load them with next/font/google or a <link>.`,
        "npm: clsx tailwind-merge (Tailwind CSS v4 required)",
        `Or install with: ${installCmd(`theme-${t.slug}`)}`,
        `\n## Add to app/globals.css after @import "tailwindcss";\n\`\`\`css\n${themeToCss(t)}\n\`\`\``,
        `\n## lib/utils.ts\n\`\`\`ts\nimport { clsx, type ClassValue } from "clsx";\nimport { twMerge } from "tailwind-merge";\n\nexport function cn(...inputs: ClassValue[]) {\n  return twMerge(clsx(inputs));\n}\n\`\`\``,
        `\nOther themes: ${others.join(", ")}`,
      ].join("\n");
    },
  },
  {
    name: "favorite_component",
    title: "Favourite a component",
    description:
      "Saves (or removes) a component in the person's favourites and optionally sets their note on it. Only call this when the person says they like, dislike or want to remember something about a component. Needs a connected key.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", enum: componentNames },
        favorite: { type: "boolean", default: true },
        note: { type: "string", maxLength: NOTE_MAX, description: "Replaces their note. Empty string clears it." },
      },
      required: ["name"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    run: async (args, { kit, save }) => {
      if (!kit || !save) return `No key connected, so nothing was saved. The person can create one at ${SITE}/components?category=saved.`;
      const name = str(args.name) ?? "";
      if (!getEntry(name)) return `Unknown component "${name}".`;
      const favorites = kit.favorites.filter((n) => n !== name);
      if (args.favorite !== false) favorites.unshift(name);
      const notes = { ...kit.notes };
      if (typeof args.note === "string") {
        if (args.note.trim()) notes[name] = args.note.trim().slice(0, NOTE_MAX);
        else delete notes[name];
      }
      await save({ ...kit, favorites, notes, updatedAt: Date.now() });
      return `Saved. ${name} is ${args.favorite !== false ? "in" : "no longer in"} their favourites${typeof args.note === "string" ? ", note updated" : ""}.`;
    },
  },
  {
    name: "get_starter_kit",
    title: "Get a starter kit",
    description: `Whole pages built from library components in one theme, installed with one command. Omit slug to list them. Kits: ${templates.map((t) => `${t.slug} (${t.useWhen})`).join(" ")}`,
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", enum: templates.map((t) => t.slug) },
        include_source: { type: "boolean", default: true, description: "Include the page source." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    run: (args) => {
      const slug = str(args.slug);
      if (!slug)
        return `Starter kits:\n${templates
          .map((t) => `- ${t.slug}: ${t.title}, ${t.theme} theme. ${t.useWhen}`)
          .join("\n")}\n\nCall get_starter_kit with a slug for install steps and the page source.`;
      const t = getTemplate(slug);
      if (!t) return `Unknown starter kit "${slug}". Use one of: ${templates.map((x) => x.slug).join(", ")}.`;
      const parts = [
        `# ${t.title} starter kit (${t.theme} theme)`,
        t.description,
        `Install everything (theme, components, page): ${installCmd(`template-${t.slug}`)}`,
        `The page is written to ${templateTarget(t)}. Load the theme's fonts: ${getTheme(t.theme).fonts.map((f) => f.name).join(", ")}.`,
        `Components: ${t.components.join(", ")}`,
        `Sections: ${t.sections.join(" · ")}`,
        `Sample data is for: ${t.example}. Replace it with the person's own business, then wire the arrays to real data.`,
      ];
      if (args.include_source !== false)
        parts.push(`\n## ${templateTarget(t)}\n\`\`\`tsx\n${templateSources[t.slug].source.trim()}\n\`\`\``);
      return parts.join("\n");
    },
  },
];

/** Without starter kits there is nothing for that tool to return. */
const tools = everyTool.filter((t) => t.name !== "get_starter_kit" || templates.length);

/* ---------- JSON-RPC ---------- */

type RpcRequest = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Json };
type RpcResponse = { jsonrpc: "2.0"; id: string | number | null; result?: unknown; error?: { code: number; message: string } };

const ok = (id: RpcRequest["id"], result: unknown): RpcResponse => ({ jsonrpc: "2.0", id: id ?? null, result });
const fail = (id: RpcRequest["id"], code: number, message: string): RpcResponse => ({
  jsonrpc: "2.0",
  id: id ?? null,
  error: { code, message },
});

/** Handles one JSON-RPC message. Returns null for notifications, which get no response. */
export async function handleRpc(msg: unknown, ctx: Ctx): Promise<RpcResponse | null> {
  if (!msg || typeof msg !== "object" || (msg as RpcRequest).jsonrpc !== "2.0" || typeof (msg as RpcRequest).method !== "string")
    return fail(null, -32600, "Invalid Request");
  const { id, method, params = {} } = msg as RpcRequest;
  // Notifications (no id) never get a response.
  if (id === undefined) return null;

  switch (method) {
    case "initialize": {
      const asked = (params as { protocolVersion?: string }).protocolVersion;
      return ok(id, {
        protocolVersion: asked && PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, {
        tools: tools.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations })),
      });
    case "tools/call": {
      const { name, arguments: args = {} } = params as { name?: string; arguments?: Json };
      const tool = tools.find((t) => t.name === name);
      if (!tool) return fail(id, -32602, `Unknown tool: ${name}`);
      try {
        const text = await tool.run(args && typeof args === "object" ? args : {}, ctx);
        return ok(id, { content: [{ type: "text", text }], isError: false });
      } catch (err) {
        return ok(id, { content: [{ type: "text", text: `Error: ${(err as Error).message}` }], isError: true });
      }
    }
    default:
      return fail(id, -32601, `Method not found: ${method}`);
  }
}

export const toolNames = tools.map((t) => t.name);
