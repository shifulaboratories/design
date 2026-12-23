import { test } from "node:test";
import assert from "node:assert/strict";
import { handleRpc, PROTOCOL_VERSIONS } from "../lib/mcp";
import { emptyKit, type Kit } from "../lib/kit";
import { templates } from "../registry/templates";
import { needs } from "./helpers";
import { installCommand } from "../lib/links";

/* eslint-disable @typescript-eslint/no-explicit-any -- loose JSON-RPC shapes in tests */

const call = async (method: string, params: Record<string, unknown> = {}, kit: Kit | null = null, save?: (k: Kit) => Promise<void>) =>
  (await handleRpc({ jsonrpc: "2.0", id: 1, method, params }, { kit, save })) as { result?: any; error?: any };
const text = (r: { result?: any }) => r.result.content[0].text as string;

test("initialize negotiates the protocol version", async () => {
  const r = await call("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } });
  assert.equal(r.result.protocolVersion, "2025-06-18");
  assert.ok(r.result.capabilities.tools);
  const r2 = await call("initialize", { protocolVersion: "1999-01-01" });
  assert.equal(r2.result.protocolVersion, PROTOCOL_VERSIONS[0]);
});

test("notifications get no response, unknown methods an error", async () => {
  assert.equal(await handleRpc({ jsonrpc: "2.0", method: "notifications/initialized" }, { kit: null }), null);
  assert.equal((await call("nope")).error.code, -32601);
  assert.equal((await handleRpc({ foo: 1 }, { kit: null }))!.error!.code, -32600);
});

test("tools/list exposes every tool with a schema", async () => {
  const r = await call("tools/list");
  const names = r.result.tools.map((t: { name: string }) => t.name);
  for (const n of ["get_my_kit", "search_components", "get_component", "get_component_docs", "plan_page", "get_theme", "favorite_component"])
    assert.ok(names.includes(n), n);
  for (const t of r.result.tools) assert.equal(t.inputSchema.type, "object");
});

test("search is personalised by the kit", needs("testimonial-wall"), async () => {
  const kit: Kit = { ...emptyKit(), favorites: ["testimonial-wall"], notes: { "testimonial-wall": "keep quotes short" } };
  const t = text(await call("tools/call", { name: "search_components", arguments: { query: "social proof" } }, kit));
  assert.match(t.split("\n")[1], /^- testimonial-wall/);
  assert.match(t, /keep quotes short/);
});

test("get_component returns source, deps and the note", needs("stat-card"), async () => {
  const kit: Kit = { ...emptyKit(), notes: { "stat-card": "use segments" } };
  const t = text(await call("tools/call", { name: "get_component", arguments: { name: "stat-card" } }, kit));
  assert.match(t, /export function StatCard/);
  assert.match(t, /components\/ui\/progress\.tsx/);
  assert.match(t, /use segments/);
  assert.match(t, /npx shadcn@latest add/);
});

test("plan_page fills slots without repeats", needs("navbar", "hero", "feature-grid", "pricing", "faq", "site-footer"), async () => {
  const t = text(await call("tools/call", { name: "plan_page", arguments: { page_type: "landing" } }));
  const picks = [...t.matchAll(/^\d+\. [^:]+: ([a-z-]+)/gm)].map((m) => m[1]);
  assert.ok(picks.length >= 6);
  assert.equal(new Set(picks).size, picks.length);
  assert.equal(picks[0], "navbar");
  assert.equal(picks.at(-1), "site-footer");
});

test("get_theme defaults to the kit's first theme", async () => {
  const t = text(await call("tools/call", { name: "get_theme", arguments: {} }, { ...emptyKit(), themes: ["paper"] }));
  assert.match(t, /# Paper theme/);
  assert.match(t, /--background:/);
});

test("favorite_component saves through the context and needs a key", needs("faq"), async () => {
  const none = text(await call("tools/call", { name: "favorite_component", arguments: { name: "faq" } }));
  assert.match(none, /No key connected/);
  let saved: Kit | null = null;
  await call("tools/call", { name: "favorite_component", arguments: { name: "faq", note: "two columns" } }, emptyKit(), async (k) => {
    saved = k;
  });
  assert.deepEqual(saved!.favorites, ["faq"]);
  assert.equal(saved!.notes.faq, "two columns");
});

test("starter kits list and return install steps with the page source", { skip: templates.length < 4 }, async () => {
  const list = text(await call("tools/call", { name: "get_starter_kit", arguments: {} }));
  for (const slug of ["crm", "client-portal", "ops-dashboard", "agency-site"]) assert.match(list, new RegExp(`- ${slug}:`));
  const crm = text(await call("tools/call", { name: "get_starter_kit", arguments: { slug: "crm" } }));
  assert.ok(crm.includes(installCommand(["template-crm"])));
  assert.match(crm, /app\/crm\/page\.tsx/);
  assert.match(crm, /export default function CrmPage/);
});

test("get_component_docs returns props, usage and accessibility without the source", needs("stat-card"), async () => {
  const t = text(await call("tools/call", { name: "get_component_docs", arguments: { name: "stat-card" } }));
  assert.match(t, /# StatCard props/);
  assert.match(t, /\| `label` \(required\) \| `string`/);
  assert.match(t, /\| `tone` \| `'primary' \\\| 'accent' .*\| `"accent"` \|/);
  assert.match(t, /import \{ StatCard, .*\} from "@\/components\/ui\/stat-card";/);
  assert.match(t, /# Related/);
  assert.doesNotMatch(t, /export function StatCard/);
});

test("get_component includes a props summary", needs("button"), async () => {
  const t = text(await call("tools/call", { name: "get_component", arguments: { name: "button", include_example: false } }));
  assert.match(t, /## Props\n- <Button> variant\?: 'primary' \| 'accent' \| 'outline' \| 'ghost'/);
  assert.match(t, /React\.ButtonHTMLAttributes<HTMLButtonElement>/);
});
