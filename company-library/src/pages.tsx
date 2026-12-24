/** Every page of the library's website. Plain HTML from the server; public/app.js adds previews and copying. */
import type { Child, FC } from "hono/jsx";
import { raw } from "hono/html";
import type { ConsentDescription } from "@cloudflare/workers-oauth-provider";
import type { KeyRow, PersonRow } from "./auth";
import { OWNER_ID } from "./auth";
import { installCommand, registryConfig } from "./serve";
import { fontsOf, toCss } from "./shape";
import { COMPONENT_SETS, STYLES } from "./starters";
import type { Suggestion, Version } from "./store";
import { can, ROLES, type Item, type Kind, type Meta, type Person, type Settings } from "./types";

export type View = {
  settings: Settings | null;
  person: Person | null;
  origin: string;
  path: string;
  /** The company's own button colour, when its style has a plain one. */
  brand?: { fill: string; text: string };
  waiting: number;
  said?: { text: string; bad?: boolean; secret?: { label: string; value: string } };
};

const KIND_WORDS: Record<Kind, { one: string; many: string; path: string }> = {
  component: { one: "Component", many: "Components", path: "/" },
  style: { one: "Style", many: "Styles", path: "/styles" },
  skill: { one: "Skill", many: "Skills", path: "/skills" },
  guide: { one: "Guide", many: "Guides", path: "/guides" },
};
const day = (at: number) => new Date(at).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });

/* ---------- Pieces ---------- */

const Copy: FC<{ text: string; label?: string; main?: boolean }> = ({ text, label = "Copy", main }) => (
  <button type="button" class={main ? "button main" : "button"} data-copy={text}>
    {label}
  </button>
);

const Code: FC<{ text: string; label?: string }> = ({ text, label }) => (
  <div class="code">
    <pre tabindex={0} aria-label={label}>
      <code>{text}</code>
    </pre>
    <Copy text={text} />
  </div>
);

const Act: FC<{ to: string; label: string; fields?: Record<string, string>; main?: boolean; ask?: string }> = ({ to, label, fields = {}, main, ask }) => (
  <form method="post" action={to} data-ask={ask}>
    {Object.entries(fields).map(([k, v]) => (
      <input type="hidden" name={k} value={v} />
    ))}
    <button class={main ? "button main" : "button"}>{label}</button>
  </form>
);

export const Page: FC<{ view: View; title: string; bare?: boolean; children?: Child }> = ({ view, title, bare, children }) => {
  const { settings, person, brand, said } = view;
  const name = settings?.name ?? "Design library";
  const nav = [
    ...Object.values(KIND_WORDS).map((k) => ({ href: k.path, label: k.many })),
    ...(can.edit(person) && view.waiting ? [{ href: "/suggestions", label: `Suggestions (${view.waiting})` }] : []),
  ];
  return (
    <>
      {raw("<!doctype html>")}
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title === name ? name : `${title} · ${name}`}</title>
          {settings?.visibility !== "public" && <meta name="robots" content="noindex" />}
          <link rel="stylesheet" href="/app.css" />
          {brand && <style>{raw(`:root{--brand:${brand.fill};--brand-text:${brand.text}}`)}</style>}
          <script src="/app.js" defer />
        </head>
        <body>
          <a class="skip" href="#main">
            Skip to content
          </a>
          {!bare && (
            <header>
              <a class="name" href="/">
                {name}
              </a>
              <nav aria-label="Library">
                {nav.map((n) => (
                  <a href={n.href} aria-current={view.path === n.href ? "page" : undefined}>
                    {n.label}
                  </a>
                ))}
              </nav>
              <div class="side">
                <a href="/connect" aria-current={view.path === "/connect" ? "page" : undefined}>
                  Connect
                </a>
                {can.manage(person) && (
                  <a href="/people" aria-current={view.path === "/people" ? "page" : undefined}>
                    People
                  </a>
                )}
                {can.manage(person) && (
                  <a href="/settings" aria-current={view.path === "/settings" ? "page" : undefined}>
                    Settings
                  </a>
                )}
                {!person && <a href="/sign-in">Sign in</a>}
                {can.suggest(person) && (
                  <a class="button main" href="/add">
                    Add
                  </a>
                )}
              </div>
            </header>
          )}
          <main id="main" class={bare ? "narrow" : undefined}>
            {said && (
              <div class={said.bad ? "said bad" : "said"} role="status">
                <p>{said.text}</p>
                {said.secret && <Code text={said.secret.value} label={said.secret.label} />}
              </div>
            )}
            {children}
          </main>
        </body>
      </html>
    </>
  );
};

/* ---------- Looking around ---------- */

/** A box app.js fills with the live component once it is on screen. */
const Preview: FC<{ name: string; title: string; big?: boolean }> = ({ name, title, big }) => <div class={big ? "preview big" : "preview"} data-preview={name} data-title={title} />;

export const Components: FC<{ view: View; items: Meta[] }> = ({ view, items }) => {
  const shown = items.filter((i) => !i.tags.includes("helper"));
  const counts = new Map<string, number>();
  for (const i of shown) for (const t of i.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const tags = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 14);
  return (
    <Page view={view} title="Components">
      <h1>Components</h1>
      {shown.length ? (
        <>
          <div class="filters">
            <input type="search" placeholder="Search" aria-label="Search components" data-filter />
            {tags.length > 1 && (
              <div class="tags" role="group" aria-label="Filter by tag">
                {tags.map(([t]) => (
                  <button type="button" aria-pressed="false" data-tag={t}>
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>
          <ul class="grid">
            {shown.map((i) => (
              <li data-words={`${i.name} ${i.title} ${i.description} ${i.tags.join(" ")}`.toLowerCase()} data-tags={i.tags.join("|")}>
                <Preview name={i.name} title={i.title} />
                <a class="title" href={`/item/${i.name}`}>
                  {i.title}
                </a>
              </li>
            ))}
          </ul>
          <p class="none" hidden>
            Nothing matches. Try another word.
          </p>
        </>
      ) : (
        <Nothing view={view} kind="component" />
      )}
    </Page>
  );
};

const Nothing: FC<{ view: View; kind: Kind }> = ({ view, kind }) => {
  const tell: Record<Kind, string> = {
    component: "Copy a link or an install command from any component site, then tell your agent “add this to our library”.",
    style: "Tell your agent your colours, fonts and corners, and ask it to save them as a style.",
    skill: "Ask your agent to save how you like a kind of design work done, or send it a skill from GitHub.",
    guide: "Ask your agent to save your brand voice, photo style or layout rules as a guide.",
  };
  return (
    <div class="nothing">
      <p>No {KIND_WORDS[kind].many.toLowerCase()} yet.</p>
      {can.suggest(view.person) && (
        <>
          <p>{tell[kind]}</p>
          <p class="row">
            <a class="button main" href="/connect">
              Connect your agent
            </a>
            <a class="button" href="/add">
              Add by hand
            </a>
          </p>
        </>
      )}
    </div>
  );
};

export const Listing: FC<{ view: View; kind: "style" | "skill" | "guide"; items: Meta[]; styles?: Item<"style">[] }> = ({ view, kind, items, styles = [] }) => (
  <Page view={view} title={KIND_WORDS[kind].many}>
    <h1>{KIND_WORDS[kind].many}</h1>
    {items.length ? (
      <ul class="rows">
        {items.map((i) => {
          const style = styles.find((s) => s.name === i.name);
          return (
            <li>
              <div>
                <a class="title" href={`/item/${i.name}`}>
                  {i.title}
                </a>
                <p>{i.description}</p>
                {kind === "style" && view.settings?.style === i.name && <p class="note">Agents build in this one.</p>}
                {i.always && <p class="note">Read before every build.</p>}
              </div>
              {style && <Swatches style={style} />}
            </li>
          );
        })}
      </ul>
    ) : (
      <Nothing view={view} kind={kind} />
    )}
  </Page>
);

const COLOUR = /^(#[0-9a-f]{3,8}|(?:rgb|hsl|oklch|oklab|lab|lch)a?\([\w\s.,%/-]+\))$/i;
const Swatches: FC<{ style: Item<"style">; named?: boolean }> = ({ style, named }) => {
  const all = Object.entries(style.data.cssVars.light ?? {}).filter(([, v]) => COLOUR.test(v.trim()));
  return (
    <ul class={named ? "swatches named" : "swatches"} aria-label={`Colours in ${style.title}`}>
      {all.slice(0, named ? 40 : 8).map(([k, v]) => (
        <li>
          <span style={`background:${v.trim()}`} />
          {named ? <code>{k}</code> : <span class="unseen">{k}</span>}
        </li>
      ))}
    </ul>
  );
};

export const ItemPage: FC<{ view: View; item: Item; usedBy: string[]; history: Version[] }> = ({ view, item, usedBy, history }) => {
  const { person, origin } = view;
  const settings = view.settings!;
  return (
    <Page view={view} title={item.title}>
      <div class="heading">
        <div>
          <h1>{item.title}</h1>
          {item.description && <p class="lead">{item.description}</p>}
        </div>
        {item.kind === "component" && <Copy main label="Copy code" text={item.data.files[0].content} />}
        {item.kind === "style" && can.manage(person) && settings.style !== item.name && <Act main to="/settings/style" label="Build in this style" fields={{ name: item.name }} />}
      </div>

      {(item.kind === "component" || item.kind === "style") && (
        <>
          {item.kind === "component" && !item.helper && (
            <div class="widths" role="group" aria-label="Preview width">
              <button type="button" aria-pressed="true" data-width="">
                Full width
              </button>
              <button type="button" aria-pressed="false" data-width="390">
                Phone
              </button>
            </div>
          )}
          {item.kind === "component" && !item.helper && <Preview big name={item.name} title={item.title} />}
          {item.kind === "style" && <Swatches named style={item} />}
        </>
      )}

      <div class="columns">
        <div class="stack">
          {item.kind === "component" && (
            <>
              {item.data.when && (
                <section>
                  <h2>When to use it</h2>
                  <p>{item.data.when}</p>
                </section>
              )}
              <section>
                <h2>Install</h2>
                <Code text={installCommand(settings, origin, [item.name])} label="Install command" />
                {settings.visibility === "private" && (
                  <p>
                    This library is private, so projects need <a href="/connect#projects">a one-time setup</a> first.
                  </p>
                )}
              </section>
              {item.data.files.map((f) => (
                <details>
                  <summary>{f.path}</summary>
                  <Code text={f.content} label={f.path} />
                </details>
              ))}
              {item.data.example && (
                <details>
                  <summary>Example</summary>
                  <Code text={item.data.example} label="Example" />
                </details>
              )}
            </>
          )}
          {item.kind === "style" && (
            <>
              {fontsOf(item.data).length > 0 && (
                <section>
                  <h2>Fonts</h2>
                  <p>{fontsOf(item.data).join(", ")}</p>
                </section>
              )}
              {item.data.rules && (
                <section>
                  <h2>How to use it</h2>
                  <div class="prose">{item.data.rules}</div>
                </section>
              )}
              <details>
                <summary>CSS</summary>
                <Code text={toCss(item.data.cssVars, item.data.css)} label="CSS" />
              </details>
            </>
          )}
          {(item.kind === "skill" || item.kind === "guide") && <div class="prose">{item.data.content}</div>}
          {item.kind === "skill" &&
            item.data.files?.map((f) => (
              <details>
                <summary>{f.path}</summary>
                <Code text={f.content} label={f.path} />
              </details>
            ))}
        </div>

        <aside class="stack">
          {item.source && (
            <section>
              <h2>Source</h2>
              <p>
                {/^https:\/\//.test(item.source) ? (
                  <a href={item.source} rel="noreferrer nofollow">
                    {new URL(item.source).host}
                  </a>
                ) : (
                  item.source
                )}
                <br />
                Licence: {item.license ?? "not known"}
              </p>
              {!item.shareable && person && (
                <p>
                  {settings.visibility === "public"
                    ? "Only your team can see this. Read its licence before you show it on the public library."
                    : "Read its licence before you use this in something you sell or publish."}
                </p>
              )}
              {can.edit(person) && !item.shareable && (
                <details>
                  <summary>I have read the licence</summary>
                  <form method="post" action={`/item/${item.name}/share`} class="form">
                    <label>
                      Licence
                      <input name="license" value={item.license ?? ""} placeholder="MIT" required maxlength={120} />
                    </label>
                    <button class="button">It may be shared</button>
                  </form>
                </details>
              )}
              {can.edit(person) && item.shareable && <Act to={`/item/${item.name}/unshare`} label="Keep inside the company" />}
            </section>
          )}
          {item.kind === "component" && item.data.uses.length > 0 && <Links title="Built from" names={item.data.uses} />}
          {usedBy.length > 0 && <Links title="Used in" names={usedBy} />}
          {history.length > 0 && (
            <section>
              <h2>History</h2>
              <ol class="history">
                {history.map((v, i) => (
                  <li>
                    <span>
                      {v.action} by {v.by}, {day(v.at)}
                    </span>
                    {i > 0 && v.action !== "Removed" && can.suggest(person) && <Act to={`/item/${item.name}/restore`} label="Go back to this" fields={{ version: String(v.version) }} />}
                  </li>
                ))}
              </ol>
            </section>
          )}
          {can.suggest(person) && (
            <Act
              to={`/item/${item.name}/remove`}
              label={can.edit(person) ? "Remove from the library" : "Suggest removing it"}
              ask={can.edit(person) ? `Remove ${item.title}? You can bring it back from the Add page.` : undefined}
            />
          )}
        </aside>
      </div>
    </Page>
  );
};

const Links: FC<{ title: string; names: string[] }> = ({ title, names }) => (
  <section>
    <h2>{title}</h2>
    <ul class="links">
      {names.map((n) => (
        <li>
          <a href={`/item/${n}`}>{n}</a>
        </li>
      ))}
    </ul>
  </section>
);

/* ---------- Changing ---------- */

export const Add: FC<{ view: View; removed: { name: string; title: string; version: number; at: number; by: string }[] }> = ({ view, removed }) => (
  <Page view={view} title="Add">
    <h1>Add to the library</h1>
    <div class="columns even">
      <section>
        <h2>From any component site</h2>
        <form method="post" action="/add" class="form">
          <label>
            Links, install commands or names, one on each line
            <textarea name="from" rows={5} required placeholder={"https://magicui.design/docs/components/marquee\nnpx shadcn@latest add button\n@shifu/liquid-metal"} />
          </label>
          <button class="button main">{can.edit(view.person) ? "Add" : "Suggest"}</button>
        </form>
        <p>
          Your agent can do this too, and can change a component to fit your style as it adds it. <a href="/connect">Connect your agent</a>
        </p>
      </section>
      <section>
        <h2>Starter sets</h2>
        <p>Free components from Shifu, to keep and change.</p>
        <Starter />
      </section>
    </div>
    {removed.length > 0 && (
      <section>
        <h2>Removed</h2>
        <ul class="rows">
          {removed.map((r) => (
            <li>
              <div>
                <strong>{r.title}</strong>
                <p>
                  Removed by {r.by}, {day(r.at)}
                </p>
              </div>
              <Act to={`/item/${r.name}/restore`} label="Bring back" fields={{ version: String(r.version - 1) }} />
            </li>
          ))}
        </ul>
      </section>
    )}
  </Page>
);

/** app.js adds these a few at a time, and shows how far it is. */
const Starter: FC = () => (
  <form class="form" data-starter>
    <fieldset>
      <legend class="unseen">Starter sets</legend>
      {COMPONENT_SETS.map((s) => (
        <label class="choice">
          <input type="checkbox" name="set" value={s.names.map((n) => `@shifu/${n}`).join(" ")} />
          <span>
            <strong>{s.title}</strong> {s.description}
          </span>
        </label>
      ))}
      <label class="choice">
        <input type="checkbox" name="set" value="everything" />
        <span>
          <strong>Everything</strong> All of Shifu, about 250 components, many of them animated or 3D.
        </span>
      </label>
    </fieldset>
    <button class="button">Add these</button>
    <p role="status" data-progress />
  </form>
);

export const Setup: FC<{ view: View }> = ({ view }) => (
  <Page view={view} title="Set up" bare>
    <h1>Set up your design library</h1>
    <form method="post" action="/setup" class="form" data-setup>
      <label>
        Name
        <input name="name" required maxlength={60} placeholder="Acme Design" autocomplete="organization" />
      </label>
      <label>
        Your name
        <input name="owner" required maxlength={80} autocomplete="name" />
      </label>
      <Visibility value="private" />
      <fieldset>
        <legend>Start from a style</legend>
        <p>Your agent can change its colours and fonts to yours later.</p>
        {STYLES.map((s, i) => (
          <label class="choice">
            <input type="radio" name="style" value={s.slug} checked={i === 0} />
            <span>
              <strong>{s.title}</strong> {s.description}
            </span>
          </label>
        ))}
        <label class="choice">
          <input type="radio" name="style" value="" />
          <span>
            <strong>None</strong> I'll add ours.
          </span>
        </label>
      </fieldset>
      <button class="button main">Create the library</button>
    </form>
  </Page>
);

const Visibility: FC<{ value: string }> = ({ value }) => (
  <fieldset>
    <legend>Who can see it</legend>
    <label class="choice">
      <input type="radio" name="visibility" value="private" checked={value === "private"} />
      <span>
        <strong>Private</strong> Only people you invite.
      </span>
    </label>
    <label class="choice">
      <input type="radio" name="visibility" value="public" checked={value === "public"} />
      <span>
        <strong>Public</strong> Anyone can look and copy. Only people you invite can change it. Components from other sites stay hidden until someone has read their licence.
      </span>
    </label>
  </fieldset>
);

export const SettingsPage: FC<{ view: View; styles: Meta[] }> = ({ view, styles }) => (
  <Page view={view} title="Settings">
    <h1>Settings</h1>
    <form method="post" action="/settings" class="form">
      <label>
        Name
        <input name="name" value={view.settings!.name} required maxlength={60} />
      </label>
      <Visibility value={view.settings!.visibility} />
      <label>
        Style agents build in
        <select name="style">
          {!styles.length && <option value="">No styles yet</option>}
          {styles.map((s) => (
            <option value={s.name} selected={s.name === view.settings!.style}>
              {s.title}
            </option>
          ))}
        </select>
      </label>
      <button class="button main">Save</button>
    </form>
    <section>
      <h2>Take a copy</h2>
      <p>One file with everything in the library, to keep or move elsewhere.</p>
      <p>
        <a class="button" href="/export.json" download>
          Download
        </a>
      </p>
    </section>
  </Page>
);

export const Suggestions: FC<{ view: View; items: Suggestion[]; current: Item[] }> = ({ view, items, current }) => (
  <Page view={view} title="Suggestions">
    <h1>Suggestions</h1>
    {items.length ? (
      <ul class="rows">
        {items.map((s) => (
          <li id={`s${s.id}`}>
            <div class="stack">
              <div>
                <strong>
                  {s.action === "remove" ? "Remove" : "Save"} {s.names.join(", ")}
                </strong>
                <p>
                  {s.by}, {day(s.at)}
                </p>
                {s.note && <p>“{s.note}”</p>}
              </div>
              {s.drafts.map((d) => {
                const before = current.find((c) => c.name === d.name);
                return (
                  <details>
                    <summary>
                      {d.title} ({before ? "a change" : "new"}
                      {d.source ? `, from ${d.source}, licence ${d.license ?? "not known"}` : ""})
                    </summary>
                    <Code text={plain(d)} label={`${d.title}, suggested`} />
                    {before && (
                      <details>
                        <summary>As it is now</summary>
                        <Code text={plain(before)} label={`${d.title}, now`} />
                      </details>
                    )}
                  </details>
                );
              })}
            </div>
            {can.edit(view.person) && (
              <div class="row">
                <Act main to={`/suggestions/${s.id}`} label="Accept" fields={{ decision: "accept" }} />
                <Act to={`/suggestions/${s.id}`} label="Decline" fields={{ decision: "decline" }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p>Nothing is waiting.</p>
    )}
  </Page>
);

/** An item as text to read through before accepting it. */
function plain(d: Pick<Item, "kind" | "data">): string {
  const { data } = d;
  if ("files" in data && !("content" in data)) return [...data.files, ...(data.example ? [{ path: "Example", content: data.example }] : [])].map((f) => `// ${f.path}\n${f.content}`).join("\n\n");
  if ("cssVars" in data) return [data.rules, toCss(data.cssVars, "css" in data ? data.css : undefined)].filter(Boolean).join("\n\n");
  if ("content" in data) return [data.content, ...("files" in data ? (data.files ?? []) : []).map((f) => `\n--- ${f.path}\n${f.content}`)].join("\n");
  return JSON.stringify(data, null, 2);
}

/* ---------- People and agents ---------- */

export const People: FC<{ view: View; people: PersonRow[] }> = ({ view, people }) => (
  <Page view={view} title="People">
    <h1>People</h1>
    <ul class="rows">
      {people.map((p) => (
        <li>
          <div>
            <strong>{p.name}</strong>
            {p.id === OWNER_ID ? <p>Signs in with the owner's password</p> : !p.joined && <p>Hasn't joined yet</p>}
          </div>
          <div class="row">
            {p.id === OWNER_ID ? (
              <span>Owner</span>
            ) : (
              <>
                <form method="post" action={`/people/${p.id}/role`} class="row">
                  <select name="role" aria-label={`Role of ${p.name}`}>
                    {ROLES.map((r) => (
                      <option value={r.role} selected={r.role === p.role}>
                        {r.role[0].toUpperCase() + r.role.slice(1)}
                      </option>
                    ))}
                  </select>
                  <button class="button">Change</button>
                </form>
                <Act to={`/people/${p.id}/invite`} label="New link" />
                <Act to={`/people/${p.id}/remove`} label="Remove" ask={`Remove ${p.name}? Their agents lose access straight away.`} />
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
    <section>
      <h2>Invite someone</h2>
      <form method="post" action="/people" class="form">
        <label>
          Name
          <input name="name" required maxlength={80} />
        </label>
        <fieldset>
          <legend>Role</legend>
          {ROLES.map((r) => (
            <label class="choice">
              <input type="radio" name="role" value={r.role} checked={r.role === "member"} />
              <span>
                <strong>{r.role[0].toUpperCase() + r.role.slice(1)}</strong> {r.can}
              </span>
            </label>
          ))}
        </fieldset>
        <button class="button main">Make an invitation link</button>
      </form>
    </section>
  </Page>
);

export const Connect: FC<{ view: View; keys: KeyRow[] }> = ({ view, keys }) => {
  const { origin, person } = view;
  const settings = view.settings!;
  const url = person ? `${origin}/mcp` : `${origin}/open/mcp`;
  const cursor = `cursor://anysphere.cursor-deeplink/mcp/install?name=${settings.slug}&config=${encodeURIComponent(btoa(JSON.stringify({ url })))}`;
  return (
    <Page view={view} title="Connect">
      <h1>Connect your agent</h1>
      <p class="lead">Then say what you want: “build our pricing page”, or paste a link and say “add this to our library”.</p>
      <div class="columns even">
        <section>
          <h2>Claude Code</h2>
          <Code text={`claude mcp add --transport http ${settings.slug} ${url}`} label="Command for Claude Code" />
          {person && <p>Then type /mcp to sign in.</p>}
        </section>
        <section>
          <h2>Claude, ChatGPT and others</h2>
          <Code text={url} label="Address of the library's MCP server" />
          <p>Add this address as a custom connector.{person && " It asks you to sign in here."}</p>
        </section>
        <section>
          <h2>Cursor</h2>
          <p>
            <a class="button" href={cursor}>
              Add to Cursor
            </a>
          </p>
        </section>
        <section>
          <h2>Codex</h2>
          <Code text={`codex mcp add ${settings.slug} --url ${url}`} label="Command for Codex" />
          {person && <Code text={`codex mcp login ${settings.slug}`} label="Sign in from Codex" />}
        </section>
      </div>
      {settings.visibility === "private" && (
        <section id="projects">
          <h2>Installing with the shadcn command</h2>
          <p>Your agent doesn't need this. For installing by hand, add this to the project's components.json, and set LIBRARY_KEY to an access key.</p>
          <Code text={registryConfig(settings, origin)} label="Settings for components.json" />
        </section>
      )}
      {person && (
        <section>
          <h2>Access keys</h2>
          <p>For tools that can't open a sign-in page. A key can do what you can do.</p>
          {keys.length > 0 && (
            <ul class="rows">
              {keys.map((k) => (
                <li>
                  <div>
                    <strong>{k.label}</strong>
                    <p>Made {day(k.created_at)}</p>
                  </div>
                  <Act to={`/keys/${k.id}/remove`} label="Turn off" />
                </li>
              ))}
            </ul>
          )}
          <form method="post" action="/keys" class="form">
            <label>
              What it's for
              <input name="label" required maxlength={60} placeholder="My laptop" />
            </label>
            <button class="button">Make a key</button>
          </form>
        </section>
      )}
      {person && (
        <section>
          <h2>You</h2>
          <p>
            Signed in as {person.name}, {person.role}.
          </p>
          <Act to="/sign-out" label="Sign out" />
        </section>
      )}
    </Page>
  );
};

export const SignIn: FC<{ view: View; next: string; ready: boolean }> = ({ view, next, ready }) => (
  <Page view={view} title="Sign in" bare>
    <h1>{view.settings?.name ?? "Design library"}</h1>
    {ready ? (
      <form method="post" action="/sign-in" class="form">
        <input type="hidden" name="next" value={next} />
        <label>
          Owner's password or your access key
          <input type="password" name="secret" required autocomplete="current-password" autofocus />
        </label>
        <button class="button main">Sign in</button>
        <p>No key? Ask an owner for an invitation link.</p>
      </form>
    ) : (
      <div class="stack">
        <p>One thing is missing: a password for the owner, with at least 12 characters.</p>
        <p>In Cloudflare, open this Worker, then Settings, then Variables and Secrets. Add a secret called OWNER_PASSWORD, and reload this page.</p>
      </div>
    )}
  </Page>
);

/** The invitation's secret is in the part of the link after #, which browsers don't send, so it stays out of logs. */
export const Join: FC<{ view: View }> = ({ view }) => (
  <Page view={view} title="Join" bare>
    <h1>Join {view.settings?.name ?? "the design library"}</h1>
    <form method="post" action="/join" class="form" data-join>
      <input type="hidden" name="secret" />
      <button class="button main">Join</button>
    </form>
  </Page>
);

export const Consent: FC<{ view: View; details: ConsentDescription; handle: string }> = ({ view, details, handle }) => (
  <Page view={view} title="Connect an agent" bare>
    <h1>Connect {details.clientName}?</h1>
    <p>
      It will be able to use {view.settings!.name} as {view.person!.name}.{" "}
      {details.clientDomain ? `Published by ${details.clientDomain}.` : "It named itself, so check that you started this."} Access goes to <strong>{details.redirectHost}</strong>.
    </p>
    {details.redirectIsLoopback && <p>That is an app on this computer. Continue only if you just started connecting it.</p>}
    <form method="post" class="form">
      <input type="hidden" name="handle" value={handle} />
      {can.suggest(view.person) && (
        <label class="choice">
          <input type="checkbox" name="scope" value="write" checked />
          <span>
            <strong>{can.edit(view.person) ? "Let it change the library" : "Let it suggest changes"}</strong> Without this it can only build with what's there.
          </span>
        </label>
      )}
      <div class="row">
        <button class="button main" name="decision" value="approve">
          Connect
        </button>
        <button class="button" name="decision" value="deny">
          Cancel
        </button>
      </div>
    </form>
  </Page>
);

export const Problem: FC<{ view: View; title: string; text: string }> = ({ view, title, text }) => (
  <Page view={view} title={title} bare={!view.settings}>
    <h1>{title}</h1>
    <p>{text}</p>
    <p>
      <a href="/">Go to the library</a>
    </p>
  </Page>
);
