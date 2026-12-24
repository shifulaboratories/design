/** Runs the real library in Cloudflare's local runtime, with other sites replaced by the pages in `sites`. */
import assert from "node:assert/strict";
import { join } from "node:path";
import { createTestHarness } from "wrangler";
import type { Env } from "../src/types";

export const PASSWORD = "a long enough password";
export const HOME = "https://library.test";

const component = (name: string, code: string, more = {}) => JSON.stringify({ name, type: "registry:ui", files: [{ path: `components/ui/${name}.tsx`, type: "registry:ui", content: code }], ...more });
export const sites: Record<string, string> = {
  "https://ui.shadcn.com/r/registries.json": JSON.stringify([{ name: "@odd", url: "https://odd.test/r/{name}.json", homepage: "https://odd.test" }]),
  "https://design.shifulab.com/r/theme-cobalt.json": JSON.stringify({
    name: "theme-cobalt",
    type: "registry:theme",
    title: "Cobalt",
    cssVars: { theme: { "color-muted": "var(--muted)" }, light: { background: "#ffffff", surface: "#fafafa", "surface-2": "#eeeeee", foreground: "#111111", muted: "#666666", primary: "#164cf4", "primary-foreground": "#ffffff" } },
  }),
  "https://design.shifulab.com/r/button.json": component("button", `export const Button = () => <button className="bg-primary text-muted">Go</button>;`, { meta: { example: "export default () => null", useWhen: "Any action." } }),
  "https://design.shifulab.com/r/price-card.json": component("price-card", `import { Button } from "@/components/ui/button";\nexport const PriceCard = () => <Button />;`, {
    registryDependencies: ["https://design.shifulab.com/r/utils.json", "https://design.shifulab.com/r/button.json"],
  }),
  "https://magicui.design/r/marquee.json": component("marquee", `export const Marquee = () => <div />;`),
  // Another site's button, which offers something else, and a component that needs that.
  "https://magicui.design/r/button.json": component("button", `export function ShinyButton() { return <b />; }`),
  "https://magicui.design/r/toolbar.json": component("toolbar", `import { ShinyButton } from "@/registry/magicui/button";\nexport const Toolbar = () => <ShinyButton />;`),
  "https://odd.test/components/fancy-thing": `<code>npx shadcn@latest add <b>https://odd.test/r/fancy.json</b></code>`,
  "https://odd.test/r/fancy.json": component("fancy", `export const Fancy = () => <i className="text-muted-foreground" />;`),
};

// The library's own requests to other sites pass through this process's fetch.
const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!url.startsWith("https://")) return real(input, init);
  return url in sites ? new Response(sites[url]) : new Response("Not found", { status: 404 });
};

export async function library() {
  const server = createTestHarness({ root: join(import.meta.dirname, ".."), workers: [{ configPath: "wrangler.jsonc", secrets: { OWNER_PASSWORD: PASSWORD } }] });
  await server.listen();
  const worker = server.getWorker<Env>();
  await worker.applyD1Migrations("DB");
  const db = (await worker.getEnv()).DB;

  /** A browser: keeps cookies, sends forms, doesn't follow redirects. */
  class Browser {
    cookies = new Map<string, string>();
    async send(path: string, init: { method?: string; body?: string; headers?: Record<string, string> } = {}) {
      const res = await worker.fetch(new URL(path, HOME).href, {
        ...init,
        redirect: "manual",
        headers: { cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "), ...init.headers },
      } as never);
      for (const line of res.headers.getSetCookie()) {
        const [, name, value] = line.match(/^([^=]+)=([^;]*)/)!;
        if (/max-age=0/i.test(line) || !value) this.cookies.delete(name);
        else this.cookies.set(name, value);
      }
      return { status: res.status, to: res.headers.get("location"), text: await res.text(), headers: res.headers };
    }
    get = (path: string) => this.send(path);
    post = (path: string, form: Record<string, string> = {}, headers: Record<string, string> = {}) =>
      this.send(path, { method: "POST", body: new URLSearchParams(form).toString(), headers: { "content-type": "application/x-www-form-urlencoded", origin: HOME, ...headers } });
    async key() {
      const { text } = await this.post("/keys", { label: "test" });
      return text.match(/lib_[\w-]+/)![0];
    }
  }

  let id = 0;
  async function rpc(method: string, params: object, token: string | null, path = "/mcp") {
    const res = await worker.fetch(HOME + path, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
    } as never);
    const text = await res.text();
    if (!res.ok) return { status: res.status, result: undefined };
    return { status: res.status, ...(JSON.parse(text.match(/^data: (.*)$/m)?.[1] ?? text) as { result?: { isError?: boolean; tools?: { name: string }[]; content?: { text: string }[] }; error?: { message: string } }) };
  }
  /** Calls a tool and returns what it says. A refusal starts with "REFUSED". */
  async function tool(token: string | null, name: string, args: object = {}, path?: string) {
    const { result, error, status } = await rpc("tools/call", { name, arguments: args }, token, path);
    if (!result) return `REFUSED ${status} ${error?.message}`;
    return (result.isError ? "REFUSED " : "") + (result.content ?? []).map((c) => c.text).join("\n");
  }

  const owner = new Browser();
  assert.equal((await owner.post("/sign-in", { secret: PASSWORD })).status, 303);
  async function setUp(visibility = "private") {
    const { to } = await owner.post("/setup", { name: "Acme", owner: "Olivia", visibility, style: "cobalt" });
    assert.equal(to, "/add");
    return owner.key();
  }
  /** Invites someone and signs them in. */
  async function invite(name: string, role: string) {
    const { text } = await owner.post("/people", { name, role });
    const person = new Browser();
    const joined = await person.post("/join", { secret: text.match(/\/join#([\w-]+)/)![1] });
    assert.equal(joined.to, "/connect");
    return { person, key: await person.key() };
  }
  return { db, owner, rpc, tool, setUp, invite, visitor: () => new Browser(), close: () => server.close() };
}
