import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { HOME, library, PASSWORD } from "./helpers";

type Lib = Awaited<ReturnType<typeof library>>;

describe("a private library", () => {
  let lib: Lib;
  let owner: string;
  before(async () => {
    lib = await library();
    // Nothing works before it is set up, except for the owner.
    assert.equal((await lib.visitor().get("/")).to, "/sign-in");
    assert.equal((await lib.visitor().get("/setup")).to, "/sign-in");
    owner = await lib.setUp();
  });
  after(() => lib.close());

  test("shows nothing to visitors", async () => {
    const visitor = lib.visitor();
    for (const path of ["/", "/item/house-rules", "/styles", "/people", "/export.json", "/r/registry.json", "/r/button.json", "/api/preview/button"]) {
      const { status, text } = await visitor.get(path);
      assert.ok(status === 302 || status === 401, `${path} answered ${status}`);
      assert.doesNotMatch(text, /Olivia|cobalt/i);
    }
    assert.equal((await lib.rpc("tools/list", {}, null)).status, 401);
    assert.equal((await lib.rpc("tools/list", {}, "lib_made-up")).status, 401);
    assert.equal((await lib.rpc("tools/list", {}, null, "/open/mcp")).status, 404);
  });

  test("adds components from a name, a command and a page, with what they are built from", async () => {
    const added = await lib.tool(owner, "add_component", { from: ["@shifu/price-card", "npx shadcn@latest add https://magicui.design/r/marquee.json"] });
    assert.match(added, /price-card/);
    assert.match(added, /button/);
    assert.match(added, /marquee/);
    // This page's address isn't the component's name, so its install command is read.
    const odd = await lib.tool(owner, "add_component", { from: ["https://odd.test/components/fancy-thing"] });
    assert.match(odd, /Added: fancy/);
    assert.match(odd, /licence not known/);
    // Shifu's "muted" text takes the name that other sites use.
    const code = await lib.tool(owner, "get_item", { names: ["price-card"] });
    assert.match(code, /export const PriceCard/);
    assert.match(await lib.tool(owner, "get_item", { names: ["button"] }), /text-muted-foreground/);
  });

  test("keeps two sites' components with the same name apart", async () => {
    // The toolbar's registry entry doesn't say it needs a button, but its code does.
    assert.match(await lib.tool(owner, "add_component", { from: ["https://magicui.design/r/toolbar.json"] }), /button-magicui/);
    assert.match(await lib.tool(owner, "get_item", { names: ["toolbar"] }), /from "@\/components\/ui\/button-magicui"/);
    assert.match(await lib.tool(owner, "get_item", { names: ["button"] }), /export const Button/);
    assert.match(await lib.tool(owner, "get_item", { names: ["button-magicui"] }), /components\/ui\/button-magicui\.tsx/);
  });

  test("keeps the good links when one is bad", async () => {
    const said = await lib.tool(owner, "add_component", { from: ["@shifu/nope", "@shifu/button"] });
    assert.match(said, /@shifu\/nope wasn't added/);
    assert.match(said, /Already here.*button/);
  });

  test("gives agents the style, rules and parts to build with", async () => {
    const start = await lib.tool(owner, "start_building", { task: "a pricing page" });
    assert.match(start, /--primary: #164cf4/);
    // Names that other sites' components use are filled in from the company's colours.
    assert.match(start, /--card: var\(--surface\)/);
    assert.match(start, /--muted-foreground: #666666/);
    assert.match(start, /price-card/);
    const findings = await lib.tool(owner, "check_code", { code: `<button className="bg-blue-500">Buy</button>` });
    assert.match(findings, /bg-blue-500/);
    assert.match(findings, /"button"/);
  });

  test("installs with the shadcn command, only with a key", async () => {
    const { status, text } = await lib.visitor().send("/r/price-card.json", { headers: { authorization: `Bearer ${owner}` } });
    assert.equal(status, 200);
    const item = JSON.parse(text);
    assert.equal(item.name, "price-card");
    assert.ok(item.registryDependencies.some((d: string) => d.includes("button")));
  });

  test("lets each role do its part and no more", async () => {
    const viewer = await lib.invite("Vera", "viewer");
    const member = await lib.invite("Max", "member");
    const editor = await lib.invite("Edda", "editor");
    const mine = { name: "note-card", made_here: true, code: "export const NoteCard = () => <p />;" };

    assert.match(await lib.tool(viewer.key, "find", { query: "price" }), /price-card/);
    assert.match(await lib.tool(viewer.key, "save_component", mine), /^REFUSED/);
    assert.equal((await viewer.person.post("/item/button/remove")).status, 403);
    assert.match(await lib.tool(owner, "get_item", { names: ["button"] }), /export const Button/);

    // A member's change waits.
    assert.match(await lib.tool(member.key, "save_component", mine), /editor/);
    assert.match(await lib.tool(owner, "get_item", { names: ["note-card"] }), /Not in this library: note-card/);
    const id = (await lib.tool(editor.key, "list_suggestions")).match(/(\d+)/)![1];
    assert.match(await lib.tool(member.key, "decide_suggestion", { id: Number(id), accept: true }), /^REFUSED/);
    assert.equal((await member.person.post(`/suggestions/${id}`, { decision: "accept" })).status, 403);
    assert.doesNotMatch(await lib.tool(editor.key, "decide_suggestion", { id: Number(id), accept: true }), /^REFUSED/);
    assert.match(await lib.tool(viewer.key, "get_item", { names: ["note-card"] }), /NoteCard/);

    // Only owners manage people and settings.
    for (const { person } of [viewer, member, editor]) {
      const before = await lib.db.prepare("SELECT count(*) AS n FROM people").first();
      await person.post("/people", { name: "Mallory", role: "owner" });
      await person.post("/settings", { name: "Taken", visibility: "public" });
      assert.deepEqual(await lib.db.prepare("SELECT count(*) AS n FROM people").first(), before);
      assert.equal((await person.get("/export.json")).status, 403);
      assert.match((await person.get("/")).text, /Acme/);
    }

    // Removing someone ends their access at once.
    const { id: max } = (await lib.db.prepare("SELECT id FROM people WHERE name = 'Max'").first<{ id: string }>())!;
    await lib.owner.post(`/people/${max}/remove`);
    assert.equal((await lib.rpc("tools/list", {}, member.key)).status, 401);
    assert.match((await member.person.get("/")).to!, /^\/sign-in/);
  });

  test("undoes a change and a removal", async () => {
    await lib.tool(owner, "save_component", { name: "button", code: "export const Button = () => <button>Changed</button>;" });
    assert.match(await lib.tool(owner, "get_item", { names: ["button"] }), /Changed/);
    await lib.tool(owner, "restore_version", { name: "button", version: 1 });
    assert.doesNotMatch(await lib.tool(owner, "get_item", { names: ["button"] }), /Changed/);
    await lib.tool(owner, "remove_item", { name: "marquee" });
    assert.doesNotMatch(await lib.tool(owner, "find", { query: "marquee" }), /- marquee/);
    await lib.tool(owner, "restore_version", { name: "marquee", version: 1 });
    assert.match(await lib.tool(owner, "find", { query: "marquee" }), /- marquee/);
  });

  test("an invitation works once", async () => {
    const { text } = await lib.owner.post("/people", { name: "Ona", role: "viewer" });
    const secret = text.match(/\/join#([\w-]+)/)![1];
    assert.equal((await lib.visitor().post("/join", { secret })).to, "/connect");
    assert.notEqual((await lib.visitor().post("/join", { secret })).to, "/connect");
  });

  test("refuses forms from other sites", async () => {
    const { status } = await lib.owner.post("/item/button/remove", {}, { origin: "https://evil.test" });
    assert.equal(status, 403);
    assert.match(await lib.tool(owner, "get_item", { names: ["button"] }), /export const Button/);
  });

  test("signing in only leads to pages on this site", async () => {
    for (const next of ["https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)"]) assert.equal((await lib.visitor().post("/sign-in", { secret: PASSWORD, next })).to, "/");
    assert.equal((await lib.visitor().post("/sign-in", { secret: PASSWORD, next: "/item/button" })).to, "/item/button");
  });

  test("an agent connects by asking the person", async () => {
    const back = "https://agent.test/callback";
    const { person } = await lib.invite("Ada", "editor");
    const registered = await lib.visitor().send("/oauth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_name: "Test agent", redirect_uris: [back], token_endpoint_auth_method: "none" }),
    });
    const { client_id } = JSON.parse(registered.text);
    const connect = async (choice: Record<string, string>) => {
      const verifier = randomBytes(32).toString("base64url");
      const ask = `/authorize?${new URLSearchParams({ response_type: "code", client_id, redirect_uri: back, state: "s", scope: "read write", resource: `${HOME}/mcp`, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" })}`;
      // Signed out, the person signs in first and comes back.
      assert.match((await lib.visitor().get(ask)).to!, /^\/sign-in\?next=%2Fauthorize/);
      const page = await person.get(ask);
      assert.match(page.text, /Connect Test agent\?/);
      const { to } = await person.post(ask, { handle: page.text.match(/name="handle" value="([^"]+)"/)![1], ...choice });
      const answer = new URL(to!);
      assert.equal(answer.origin, "https://agent.test");
      const code = answer.searchParams.get("code");
      if (!code) return null;
      const token = await lib.visitor().post("/oauth/token", { grant_type: "authorization_code", code, client_id, redirect_uri: back, code_verifier: verifier, resource: `${HOME}/mcp` });
      return JSON.parse(token.text).access_token as string;
    };
    assert.equal(await connect({ decision: "deny" }), null);
    const save = { name: "from-agent", made_here: true, code: "export const A = () => <p />;" };
    const reader = await connect({ decision: "approve" });
    assert.match(await lib.tool(reader, "find", { query: "price" }), /price-card/);
    assert.match(await lib.tool(reader, "save_component", save), /^REFUSED/);
    const writer = await connect({ decision: "approve", scope: "write" });
    assert.match(await lib.tool(writer, "save_component", save), /from-agent/);
    const { id } = (await lib.db.prepare("SELECT id FROM people WHERE name = 'Ada'").first<{ id: string }>())!;
    await lib.owner.post(`/people/${id}/role`, { role: "viewer" });
    assert.match(await lib.tool(writer, "remove_item", { name: "from-agent" }), /^REFUSED/);
    await lib.owner.post(`/people/${id}/remove`);
    assert.equal((await lib.rpc("tools/list", {}, writer)).status, 401);
  });

  test("escapes what people write", async () => {
    await lib.tool(owner, "save_component", { name: "sneaky", title: `<img src=x onerror=alert(1)>`, made_here: true, code: "export const A = () => null; // </script><script>alert(1)</script>" });
    for (const path of ["/", "/item/sneaky"]) {
      const { text, headers } = await lib.owner.get(path);
      assert.doesNotMatch(text, /<img src=x|<script>alert/);
      assert.match(headers.get("content-security-policy")!, /default-src 'self'/);
    }
  });

  test("slows down password guessing", async () => {
    const guesser = lib.visitor();
    let last = 0;
    for (let i = 0; i < 12; i++) last = (await guesser.post("/sign-in", { secret: `wrong password ${i}` }, { "cf-connecting-ip": "192.0.2.1" })).status;
    assert.equal(last, 429);
  });
});

describe("a public library", () => {
  let lib: Lib;
  let owner: string;
  before(async () => {
    lib = await library();
    owner = await lib.setUp("public");
    await lib.tool(owner, "add_component", { from: ["@shifu/button", "https://odd.test/components/fancy-thing"] });
  });
  after(() => lib.close());

  test("anyone can look and build, and nobody can change it without signing in", async () => {
    const visitor = lib.visitor();
    assert.equal((await visitor.get("/item/button")).status, 200);
    assert.equal((await visitor.get("/r/button.json")).status, 200);
    assert.match(await lib.tool(null, "start_building", { task: "a page" }, "/open/mcp"), /164cf4/);
    const { result } = await lib.rpc("tools/list", {}, null, "/open/mcp");
    assert.ok(!result!.tools!.some((t) => /add|save|remove|restore|decide/.test(t.name)));
    for (const path of ["/people", "/settings", "/export.json", "/add", "/suggestions"]) assert.ok((await visitor.get(path)).status >= 400, path);
    await visitor.post("/item/button/remove");
    assert.equal((await visitor.get("/item/button")).status, 200);
    assert.equal((await lib.rpc("tools/list", {}, null)).status, 401);
  });

  test("hides components it may not be allowed to share, until an editor says so", async () => {
    const visitor = lib.visitor();
    const hidden = async () => {
      assert.equal((await visitor.get("/item/fancy")).status, 404);
      assert.equal((await visitor.get("/r/fancy.json")).status, 404);
      assert.equal((await visitor.get("/api/preview/fancy")).status, 404);
      assert.doesNotMatch((await visitor.get("/")).text, /fancy/i);
      assert.doesNotMatch((await visitor.get("/r/registry.json")).text, /fancy/i);
      assert.doesNotMatch(await lib.tool(null, "find", { query: "fancy" }, "/open/mcp"), /- fancy/);
      assert.match(await lib.tool(owner, "find", { query: "fancy" }), /- fancy/);
    };
    await hidden();
    await visitor.post("/item/fancy/share", { license: "MIT" });
    await hidden();
    await lib.owner.post("/item/fancy/share", { license: "MIT" });
    assert.equal((await visitor.get("/r/fancy.json")).status, 200);
  });
});
