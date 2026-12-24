/** The library's website and its shadcn registry. */
import { AuthorizationError, CimdFetchError } from "@cloudflare/workers-oauth-provider";
import { Hono, type Context } from "hono";
import type { Child } from "hono/jsx";
import * as auth from "./auth";
import { extensions } from "./extensions";
import { Fetcher, parseRefs } from "./fetch-remote";
import * as P from "./pages";
import { previewOf, registryItem, utilsItem } from "./serve";
import { GUIDANCE } from "./starters";
import { getSettings, Library, saveSettings } from "./store";
import { can, Refusal, slugify, type Env, type Item, type Kind, type Person, type Settings } from "./types";

type Said = NonNullable<P.View["said"]>;
type App = { Bindings: Env; Variables: { settings: Settings | null; person: Person | null; library: Library; origin: string } };
type C = Context<App>;

const SAID = "__Host-said";
export const web = new Hono<App>();

const wantsJson = (c: C) => c.req.path.startsWith("/r/") || c.req.path.startsWith("/api/") || c.req.path.endsWith(".json");

web.use(async (c, next) => {
  c.set("origin", new URL(c.req.url).origin);
  // Forms may only be sent from this site.
  if (c.req.method === "POST" && c.req.header("origin") !== c.get("origin")) throw new Refusal("That form came from another site.", 403);
  await next();
  c.header("x-content-type-options", "nosniff");
  c.header("referrer-policy", "same-origin");
  if (c.res.headers.get("content-type")?.startsWith("text/html")) {
    if (!c.res.headers.has("content-security-policy"))
      // form-action is left out: browsers also apply it to where a form redirects, which is the agent's own address.
      c.header("content-security-policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
    c.header("cache-control", "no-store");
  }
});

web.use(async (c, next) => {
  const key = c.req.header("authorization")?.match(/^Bearer\s+(lib_\S+)$/i)?.[1];
  const [settings, person] = await Promise.all([getSettings(c.env.DB), key ? auth.personByKey(c.env, key) : auth.personBySession(c.env, c.req.raw)]);
  c.set("settings", settings);
  c.set("person", person);
  const path = c.req.path;
  if (["/sign-in", "/join"].includes(path)) return next();
  if (!settings) {
    if (!can.manage(person)) return c.redirect("/sign-in");
    if (path !== "/setup") return c.redirect("/setup");
    return next();
  }
  c.set("library", new Library(c.env.DB, settings, person));
  if (!person && (settings.visibility === "private" || path === "/authorize")) {
    if (wantsJson(c)) return c.json({ error: "This library is private. Send an access key as Authorization: Bearer <key>." }, 401);
    const url = new URL(c.req.url);
    return c.redirect(`/sign-in?next=${encodeURIComponent(url.pathname + url.search)}`);
  }
  await next();
});

/* ---------- Drawing pages ---------- */

const PLAIN = /^#[0-9a-f]{3,8}$|^(rgb|hsl|oklch)a?\([\d\s.,%/-]+\)$/i;

async function view(c: C, said?: Said): Promise<P.View> {
  const settings = c.get("settings");
  const library = settings && (c.get("library") ?? new Library(c.env.DB, settings, c.get("person")));
  const [style, waiting] = library && (c.get("person") || settings!.visibility === "public") ? await Promise.all([library.style().catch(() => null), library.waiting()]) : [null, 0];
  const light = style?.data.cssVars.light ?? {};
  const [fill, text] = [light.primary?.trim(), light["primary-foreground"]?.trim()];
  const saved = c.req.header("cookie")?.match(new RegExp(`${SAID}=([^;]+)`))?.[1];
  if (!said && saved) {
    try {
      said = JSON.parse(decodeURIComponent(saved)) as Said;
    } catch {}
    c.header("set-cookie", `${SAID}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax`, { append: true });
  }
  return {
    settings,
    person: c.get("person"),
    origin: c.get("origin"),
    path: c.req.path,
    brand: fill && text && PLAIN.test(fill) && PLAIN.test(text) ? { fill, text } : undefined,
    waiting,
    said,
  };
}
const draw = async (c: C, page: (v: P.View) => Child, said?: Said) => c.html(page(await view(c, said)) as string);

/** Goes to a page and says something at the top of it, once. */
function then(c: C, to: string, said?: Said) {
  if (said) c.header("set-cookie", `${SAID}=${encodeURIComponent(JSON.stringify(said))}; Path=/; Max-Age=60; Secure; HttpOnly; SameSite=Lax`, { append: true });
  return c.redirect(to, 303);
}
/** Only a path on this site. */
const local = (to: string) => (/^\/(?![/\\])[^\s\\]*$/.test(to) ? to : "/");
const field = async (c: C, name: string) => {
  const v = (await c.req.parseBody())[name];
  return typeof v === "string" ? v.trim() : "";
};
const fetcher = (c: C) => new Fetcher((url, init) => fetch(url, init), c.env.OAUTH_KV);
const outcomeText = (o: "done" | "suggested", done: string) => (o === "done" ? done : "Sent to an editor to decide.");

web.onError(async (e, c) => {
  const known = e instanceof Refusal;
  if (!known) console.error(e);
  const text = known ? e.message : "Something went wrong. Try again.";
  const status = known ? e.status : 500;
  if (wantsJson(c)) return c.json({ error: text }, status);
  // Forms go back to where they were sent from, with the reason on top.
  const from = c.req.header("referer");
  if (c.req.method === "POST" && known && from && new URL(from).origin === new URL(c.req.url).origin) {
    const url = new URL(from);
    return then(c, local(url.pathname + url.search), { text, bad: true });
  }
  c.status(status);
  return draw(c, (v) => <P.Problem view={v} title={status === 404 ? "Not found" : "That didn't work"} text={text} />);
});
web.notFound((c) => {
  throw new Refusal("There is nothing at this address.", 404);
});

/* ---------- Looking around ---------- */

web.get("/", async (c) => {
  const items = (await c.get("library").list("component")).filter((i) => !i.helper);
  return draw(c, (v) => <P.Components view={v} items={items} />);
});
for (const [path, kind] of [
  ["/styles", "style"],
  ["/skills", "skill"],
  ["/guides", "guide"],
] as [string, Exclude<Kind, "component">][])
  web.get(path, async (c) => {
    const items = await c.get("library").list(kind);
    const styles = kind === "style" ? ((await c.get("library").getMany(items.map((i) => i.name))) as Item<"style">[]) : [];
    return draw(c, (v) => <P.Listing view={v} kind={kind} items={items} styles={styles} />);
  });

web.get("/item/:name", async (c) => {
  const library = c.get("library");
  const name = c.req.param("name");
  const [item, usedBy, history] = await Promise.all([library.get(name), library.usedBy(name), library.history(name)]);
  return draw(c, (v) => <P.ItemPage view={v} item={item} usedBy={usedBy} history={history} />);
});

web.get("/api/preview/:name", async (c) => c.json(await previewOf(c.get("library"), c.req.param("name"), c.req.query("style"))));

for (const { name, routes } of extensions) if (routes) web.route(`/x/${name}`, routes);

/* ---------- shadcn registry ---------- */

web.get("/r/:file", async (c) => {
  const name = c.req.param("file").replace(/\.json$/, "");
  const library = c.get("library");
  const settings = c.get("settings")!;
  if (settings.visibility === "public") c.header("access-control-allow-origin", "*");
  if (name === "registry") {
    const items = (await library.list()).filter((i) => i.kind === "component" || i.kind === "style");
    return c.json({
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: settings.slug,
      homepage: c.get("origin"),
      items: items.map((i) => ({ name: i.name, type: i.kind === "style" ? "registry:theme" : "registry:ui", title: i.title, description: i.description })),
    });
  }
  const [item] = await library.getMany([name]);
  if (!item && name === "utils") return c.json(utilsItem);
  const out = item && registryItem(item, settings, c.get("origin"));
  if (!out) throw new Refusal(`There is no "${name}" to install from this library.`, 404);
  return c.json(out);
});

web.get("/export.json", async (c) => {
  if (!can.manage(c.get("person"))) throw new Refusal("Only an owner can download the library.", 403);
  const library = c.get("library");
  const items = await library.getMany((await library.list()).map((i) => i.name));
  c.header("content-disposition", `attachment; filename="${c.get("settings")!.slug}.json"`);
  return c.json({ settings: c.get("settings"), items });
});

/* ---------- Changing the library ---------- */

const editorsOnly = (c: C) => {
  if (!can.suggest(c.get("person"))) throw new Refusal("You can look around, but not change this library.", 403);
};

async function add(c: C, refs: string[]) {
  editorsOnly(c);
  const library = c.get("library");
  if (!refs.length) throw new Refusal("Send a link, an install command, or a name like @shifu/button.");
  if (refs.length > 10) throw new Refusal("Add up to 10 at a time.");
  const found = await fetcher(c).components(refs, (names) => library.code(names));
  const outcome = await library.save(found.drafts, "Added");
  return { ...found, outcome };
}

web.get("/add", async (c) => {
  editorsOnly(c);
  const removed = await c.get("library").removed();
  return draw(c, (v) => <P.Add view={v} removed={removed} />);
});
web.post("/add", async (c) => {
  const { drafts, reused, notes, outcome } = await add(c, parseRefs(await field(c, "from")));
  const text = [
    drafts.length ? outcomeText(outcome, `Added ${drafts.map((d) => d.title).join(", ")}.`) : "Nothing new to add.",
    reused.length ? `Already here: ${reused.join(", ")}.` : "",
    ...notes,
  ]
    .filter(Boolean)
    .join(" ");
  return then(c, drafts.length === 1 && outcome === "done" ? `/item/${drafts[0].name}` : drafts.length && outcome === "done" ? "/" : "/add", { text: text.slice(0, 1500) });
});
/** The starter sets, a few at a time. */
web.post("/api/add", async (c) => {
  const { from } = await c.req.json<{ from?: unknown }>();
  const refs = Array.isArray(from) ? from.filter((f): f is string => typeof f === "string") : [];
  const { drafts, notes, outcome } = await add(c, refs.flatMap(parseRefs));
  return c.json({ added: drafts.length, notes, outcome });
});
web.get("/api/shifu", async (c) => {
  editorsOnly(c);
  const have = new Set((await c.get("library").list("component")).map((i) => i.name));
  const all = await fetcher(c).browse("@shifu");
  return c.json(all.filter((i) => !/^@shifu\/(theme|template|recipe)-/.test(i.ref) && !have.has(i.ref.slice(7))).map((i) => i.ref));
});

web.post("/item/:name/remove", async (c) => {
  const outcome = await c.get("library").remove(c.req.param("name"));
  return then(c, "/", { text: outcomeText(outcome, `Removed ${c.req.param("name")}. You can bring it back from the Add page.`) });
});
web.post("/item/:name/restore", async (c) => {
  const name = c.req.param("name");
  const outcome = await c.get("library").restore(name, Number(await field(c, "version")));
  return then(c, outcome === "done" ? `/item/${name}` : "/", { text: outcomeText(outcome, "It's back as it was.") });
});
web.post("/item/:name/share", async (c) => {
  await c.get("library").setShareable(c.req.param("name"), true, await field(c, "license"));
  return then(c, `/item/${c.req.param("name")}`, { text: "It may now be shared." });
});
web.post("/item/:name/unshare", async (c) => {
  await c.get("library").setShareable(c.req.param("name"), false);
  return then(c, `/item/${c.req.param("name")}`, { text: "It stays inside the company." });
});

web.get("/suggestions", async (c) => {
  const library = c.get("library");
  if (!c.get("person")) throw new Refusal("Sign in to see suggestions.", 401);
  const items = await library.suggestions();
  const current = await library.getMany([...new Set(items.flatMap((s) => s.names))]);
  return draw(c, (v) => <P.Suggestions view={v} items={items} current={current} />);
});
web.post("/suggestions/:id", async (c) => {
  const accept = (await field(c, "decision")) === "accept";
  const { names } = await c.get("library").decide(Number(c.req.param("id")), accept);
  return then(c, "/suggestions", { text: `${accept ? "Accepted" : "Declined"}: ${names.join(", ")}.` });
});

/* ---------- Settings ---------- */

web.get("/setup", (c) => (c.get("settings") ? c.redirect("/") : draw(c, (v) => <P.Setup view={v} />)));
web.post("/setup", async (c) => {
  if (c.get("settings")) return c.redirect("/");
  const person = c.get("person")!;
  const form = await c.req.parseBody<{ name: string; owner: string; visibility: string; style: string }>();
  const settings = named(form.name, form.visibility);
  const owner = { ...person, name: form.owner?.trim().slice(0, 80) || "Owner" };
  await c.env.DB.prepare("UPDATE people SET name = ? WHERE id = ?").bind(owner.name, owner.id).run();
  const library = new Library(c.env.DB, settings, owner);
  let said: Said = { text: "Your library is ready. Connect your agent, or start with a set of components." };
  const drafts = [...GUIDANCE];
  if (/^[a-z]+$/.test(form.style ?? "")) {
    try {
      drafts.push(...(await fetcher(c).components([`@shifu/theme-${form.style}`], async () => new Map())).drafts);
      settings.style = form.style;
    } catch (e) {
      if (!(e instanceof Refusal)) throw e;
      said = { text: `Your library is ready, but the style couldn't be fetched: ${e.message}`, bad: true };
    }
  }
  await library.save(drafts, "Came with the library");
  // Last, because having settings is what marks the library as set up.
  await saveSettings(c.env.DB, owner, settings);
  return then(c, "/add", said);
});

function named(name = "", visibility = ""): Settings {
  const clean = name.trim().slice(0, 60);
  const slug = slugify(clean);
  if (!slug) throw new Refusal("Give the library a name with at least one letter from a to z.");
  return { name: clean, slug, visibility: visibility === "public" ? "public" : "private", style: null };
}

web.get("/settings", async (c) => {
  if (!can.manage(c.get("person"))) throw new Refusal("Only an owner can see the settings.", 403);
  const styles = await c.get("library").list("style");
  return draw(c, (v) => <P.SettingsPage view={v} styles={styles} />);
});
web.post("/settings", async (c) => {
  const form = await c.req.parseBody<{ name: string; visibility: string; style: string }>();
  const { name, visibility } = named(form.name, form.visibility);
  // The slug stays, because projects and agents already use it.
  await saveSettings(c.env.DB, c.get("person")!, { name, visibility, style: form.style || null });
  return then(c, "/settings", { text: "Saved." });
});
web.post("/settings/style", async (c) => {
  const style = await c.get("library").get(await field(c, "name"), "style");
  await saveSettings(c.env.DB, c.get("person")!, { style: style.name });
  return then(c, `/item/${style.name}`, { text: `Agents now build in ${style.title}.` });
});

/* ---------- People, keys and agents ---------- */

web.get("/connect", async (c) => {
  const person = c.get("person");
  const keys = person ? await auth.keysOf(c.env, person) : [];
  return draw(c, (v) => <P.Connect view={v} keys={keys} />);
});
web.post("/keys", async (c) => {
  const person = c.get("person");
  if (!person) throw new Refusal("Sign in first.", 401);
  const key = await auth.makeKey(c.env, person, await field(c, "label"));
  const keys = await auth.keysOf(c.env, person);
  // Shown straight away and never stored, so it isn't put in a cookie either.
  return draw(c, (v) => <P.Connect view={{ ...v, path: "/connect" }} keys={keys} />, { text: "Copy this key now. It won't be shown again.", secret: { label: "Access key", value: key } });
});
web.post("/keys/:id/remove", async (c) => {
  const person = c.get("person");
  if (!person) throw new Refusal("Sign in first.", 401);
  await auth.dropKey(c.env, person, c.req.param("id"));
  return then(c, "/connect", { text: "That key no longer works." });
});

const showPeople = async (c: C, said?: Said) => {
  const people = await auth.people(c.env, c.get("person"));
  return draw(c, (v) => <P.People view={{ ...v, path: "/people" }} people={people} />, said);
};
const invitation = (c: C, name: string, secret: string): Said => ({
  text: `Send this link to ${name}. It works once, within 7 days.`,
  secret: { label: "Invitation link", value: `${c.get("origin")}/join#${secret}` },
});
web.get("/people", (c) => showPeople(c));
web.post("/people", async (c) => {
  const name = await field(c, "name");
  const { secret } = await auth.invite(c.env, c.get("person"), name, await field(c, "role"));
  return showPeople(c, invitation(c, name, secret));
});
web.post("/people/:id/invite", async (c) => {
  const secret = await auth.inviteAgain(c.env, c.get("person"), c.req.param("id"));
  return showPeople(c, invitation(c, (await auth.personById(c.env, c.req.param("id")))!.name, secret));
});
web.post("/people/:id/role", async (c) => {
  await auth.setRole(c.env, c.get("person"), c.req.param("id"), await field(c, "role"));
  return then(c, "/people", { text: "Changed." });
});
web.post("/people/:id/remove", async (c) => {
  await auth.removePerson(c.env, c.get("person"), c.req.param("id"));
  return then(c, "/people", { text: "Removed. Their sign-in, keys and agents no longer work." });
});

web.get("/sign-in", (c) => {
  const next = local(c.req.query("next") ?? "/");
  return c.get("person") ? c.redirect(next) : draw(c, (v) => <P.SignIn view={v} next={next} ready={auth.passwordReady(c.env)} />);
});
web.post("/sign-in", async (c) => {
  c.header("set-cookie", await auth.signIn(c.env, await field(c, "secret"), c.req.header("cf-connecting-ip") ?? "unknown"), { append: true });
  return then(c, local((await field(c, "next")) || "/"));
});
web.post("/sign-out", async (c) => {
  c.header("set-cookie", await auth.endSession(c.env, c.req.raw), { append: true });
  return then(c, "/sign-in");
});
web.get("/join", (c) => draw(c, (v) => <P.Join view={v} />));
web.post("/join", async (c) => {
  c.header("set-cookie", await auth.accept(c.env, await field(c, "secret")), { append: true });
  return then(c, "/connect", { text: "You're in. Connect your agent to start." });
});

/** An agent asks to connect. The person decides here, signed in. */
web.on(["GET", "POST"], "/authorize", async (c) => {
  const oauth = c.env.OAUTH_PROVIDER;
  const person = c.get("person")!;
  try {
    if (c.req.method === "GET") {
      const request = await oauth.parseAuthRequest(c.req.raw);
      const details = await oauth.describeConsent(request);
      const consent = await oauth.beginConsent(request);
      consent.headers.forEach((value, name) => c.header(name, value, { append: name === "set-cookie" }));
      return draw(c, (v) => <P.Consent view={v} details={details} handle={consent.handle} />);
    }
    const form = await c.req.parseBody();
    const handle = String(form.handle);
    if (form.decision !== "approve") return new Response(null, { status: 302, headers: (await oauth.denyConsent(c.req.raw, handle)).headers });
    const scope = form.scope === "write" && can.suggest(person) ? ["read", "write"] : ["read"];
    const { request, headers } = await oauth.approveConsent(c.req.raw, handle, { scope });
    const { redirectTo } = await oauth.completeAuthorization({ request, userId: person.id, metadata: {}, scope, props: { person: person.id } });
    headers.set("location", redirectTo);
    return new Response(null, { status: 302, headers });
  } catch (e) {
    if (e instanceof AuthorizationError && e.redirectTo) return c.redirect(e.redirectTo, 302);
    if (e instanceof AuthorizationError) throw new Refusal(`${e.description} Start again from your agent.`);
    if (e instanceof CimdFetchError) throw new Refusal("This app couldn't be verified. Try again in a minute.");
    throw e;
  }
});
