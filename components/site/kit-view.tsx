"use client";

import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { Eye, EyeOff, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Command, CopyButton } from "./copy-button";
import { FavoriteButton, useKit } from "./kit";

type Item = { name: string; title: string; description: string; category: string };
type ThemeItem = { slug: string; name: string; tagline: string };

const CLIENTS = ["Claude Code", "Cursor", "VS Code", "Other"] as const;

function snippet(client: (typeof CLIENTS)[number], url: string, key: string | null) {
  const auth = key ? `Bearer ${key}` : null;
  switch (client) {
    case "Claude Code":
      return `claude mcp add --transport http shifu-design ${url}${auth ? ` \\\n  --header "Authorization: ${auth}"` : ""}`;
    case "Cursor":
      return JSON.stringify(
        { mcpServers: { "shifu-design": { url, ...(auth ? { headers: { Authorization: auth } } : {}) } } },
        null,
        2,
      );
    case "VS Code":
      return JSON.stringify(
        { servers: { "shifu-design": { type: "http", url, ...(auth ? { headers: { Authorization: auth } } : {}) } } },
        null,
        2,
      );
    case "Other":
      return key ? `${url}?key=${key}` : url;
  }
}

const where: Record<(typeof CLIENTS)[number], string> = {
  "Claude Code": "Run in your project's terminal.",
  Cursor: "Add to .cursor/mcp.json in your project, or ~/.cursor/mcp.json for every project.",
  "VS Code": "Add to .vscode/mcp.json.",
  Other: "For clients that only take a URL. Prefer the header where you can: URLs end up in logs.",
};

function Section({ n, title, aside, children }: { n: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between border-b border-border pb-3">
        <h2 className="text-xl font-medium">
          <span className="label mr-3 text-accent">{n}</span>
          {title}
        </h2>
        {aside && <p className="label text-muted">{aside}</p>}
      </div>
      {children}
    </section>
  );
}

export function KitView({ components, themes }: { components: Item[]; themes: ThemeItem[] }) {
  const k = useKit();
  const [client, setClient] = React.useState<(typeof CLIENTS)[number]>("Claude Code");
  const [origin, setOrigin] = React.useState("https://design.shifulab.com");
  const [reveal, setReveal] = React.useState(false);
  const [restore, setRestore] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the origin once on the client
  React.useEffect(() => setOrigin(window.location.origin), []);

  const byName = new Map(components.map((c) => [c.name, c]));
  const favs = k.kit.favorites.map((n) => byName.get(n)).filter((c): c is Item => !!c);
  const noted = Object.keys(k.kit.notes).filter((n) => !k.kit.favorites.includes(n) && byName.has(n));
  const url = `${origin}/api/mcp`;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Reserve the page's height while the kit loads from storage, so the footer doesn't jump.
  if (!k.ready)
    return (
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-5 px-5 py-14" aria-busy="true">
        <span className="sr-only">Loading your kit…</span>
        <div className="h-8 w-48 animate-pulse bg-surface motion-reduce:animate-none" />
        <div className="h-40 animate-pulse bg-surface motion-reduce:animate-none" />
        <div className="h-40 animate-pulse bg-surface motion-reduce:animate-none" />
      </div>
    );

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-16 px-5 py-14">
      <Section n="01" title="Components" aside={`${favs.length} saved`}>
        {favs.length || noted.length ? (
          <ul className="grid gap-px border border-border bg-border md:grid-cols-2">
            {[...favs, ...noted.map((n) => byName.get(n)!)].map((c) => (
              <li key={c.name} className="flex items-start gap-4 bg-background p-4">
                <FavoriteButton name={c.name} label={c.title} />
                <div className="min-w-0 flex-1">
                  <Link href={`/components/${c.name}`} className="text-sm font-medium hover:text-accent">
                    {c.title}
                  </Link>
                  <p className="label mt-0.5 text-muted">{c.category}</p>
                  {k.kit.notes[c.name] ? (
                    <p className="mt-2 border-l-2 border-accent pl-3 text-sm text-muted">{k.kit.notes[c.name]}</p>
                  ) : (
                    <p className="mt-2 text-xs text-muted">{c.description}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border border-dashed border-border p-6 text-sm text-muted">
            Nothing saved yet. Tap the heart on any card in{" "}
            <Link href="/components" className="underline decoration-border underline-offset-4 hover:text-accent">
              Components
            </Link>
            , or leave a note on a component&apos;s page.
          </p>
        )}
      </Section>

      <Section n="02" title="Themes" aside={k.kit.themes[0] ? `Agents default to ${k.kit.themes[0]}` : "Agents default to soft"}>
        <div role="radiogroup" aria-label="Default theme for agents" className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {themes.map((t) => {
            const isDefault = k.kit.themes[0] === t.slug;
            return (
              <div key={t.slug} className="flex items-center gap-3 bg-background p-4">
                <FavoriteButton name={t.slug} kind="theme" label={`the ${t.name} theme`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted">{t.tagline}</p>
                </div>
                <button
                  type="button"
                  role="radio"
                  aria-checked={isDefault}
                  onClick={() => k.setDefaultTheme(t.slug)}
                  className={cn(
                    "label h-8 border px-3 transition-colors",
                    isDefault ? "border-accent text-accent" : "border-border text-muted hover:text-foreground",
                  )}
                >
                  {isDefault ? "Default" : "Make default"}
                </button>
              </div>
            );
          })}
        </div>
      </Section>

      <Section n="03" title="Connect an agent" aside={k.agentKey ? `Sync: ${k.sync}` : "Optional"}>
        <div className="grid gap-px border border-border bg-border lg:grid-cols-[1fr_1.4fr] [&>*]:min-w-0">
          <div className="flex flex-col gap-4 bg-background p-6">
            <p className="text-sm leading-relaxed text-muted">
              The MCP server lets Claude Code, Cursor or any MCP client search this library, plan pages and pull component source.
              It works without a key. With a key it reads your kit, so it reaches for your favourites, follows your notes and uses your
              default theme. Agents can also add favourites when you tell them you like something.
            </p>
            {k.agentKey ? (
              <>
                <p className="label text-muted">Your agent key</p>
                <div className="flex items-center gap-2 border border-border bg-surface py-1.5 pr-1.5 pl-4">
                  <code className="min-w-0 flex-1 truncate font-mono text-xs">
                    {reveal ? k.agentKey : `${k.agentKey.slice(0, 8)}${"•".repeat(20)}`}
                  </code>
                  <button
                    type="button"
                    onClick={() => setReveal((r) => !r)}
                    aria-label={reveal ? "Hide key" : "Show key"}
                    className="inline-flex size-8 items-center justify-center text-muted hover:text-foreground"
                  >
                    {reveal ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  </button>
                  <CopyButton value={k.agentKey} />
                </div>
                <p className="text-xs text-muted">
                  Treat it like a password. Paste it into another browser&apos;s kit page to sync there too.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => confirm("Revoke this key? Agents using it stop seeing your kit. Your kit stays in this browser.") && run(k.revokeAgentKey)}
                  className="label self-start text-muted underline decoration-border underline-offset-4 hover:text-danger"
                >
                  Revoke key
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(k.createAgentKey)}
                  className="label h-10 self-start bg-accent px-4 text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {busy ? "Creating…" : "Create agent key"}
                </button>
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (restore.trim()) run(() => k.restoreAgentKey(restore));
                  }}
                >
                  <label className="label text-muted" htmlFor="restore-key">
                    Have a key from another browser?
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="restore-key"
                      value={restore}
                      onChange={(e) => setRestore(e.target.value)}
                      placeholder="sdk_…"
                      className="h-10 min-w-0 flex-1 border border-border bg-transparent px-3 font-mono text-xs outline-none placeholder:text-muted focus:border-foreground"
                    />
                    <button type="submit" disabled={busy} className="label h-10 border border-border px-4 text-muted hover:border-foreground hover:text-foreground">
                      Sync
                    </button>
                  </div>
                </form>
              </>
            )}
            {error && <p className="text-sm text-danger">{error}</p>}
          </div>

          <div className="flex flex-col gap-4 bg-background p-6">
            <div className="flex flex-wrap gap-1">
              {CLIENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setClient(c)}
                  className={cn(
                    "label h-8 border px-3 transition-colors",
                    client === c ? "border-foreground text-foreground" : "border-border text-muted hover:text-foreground",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">{where[client]}</p>
            {client === "Claude Code" || client === "Other" ? (
              <Command value={snippet(client, url, reveal ? k.agentKey : k.agentKey ? "<your key>" : null)} />
            ) : (
              <div className="relative border border-border bg-surface">
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
                  {snippet(client, url, reveal ? k.agentKey : k.agentKey ? "<your key>" : null)}
                </pre>
                <CopyButton value={snippet(client, url, k.agentKey)} className="absolute top-2 right-2 bg-surface" />
              </div>
            )}
            {k.agentKey && (client === "Claude Code" || client === "Other") && (
              <div className="flex justify-end">
                <CopyButton value={snippet(client, url, k.agentKey)} label="Copy with key" />
              </div>
            )}
            <div className="border-t border-border pt-4">
              <p className="label text-muted">Then ask your agent</p>
              <p className="mt-2 text-sm">&ldquo;Build a landing page for my product with Shifu Design. Use my kit.&rdquo;</p>
              <p className="mt-3 text-xs text-muted">
                Tools: get_my_kit, search_components, plan_page, get_component, get_theme, favorite_component.
              </p>
            </div>
          </div>
        </div>
      </Section>

      {(favs.length > 0 || noted.length > 0 || k.kit.themes.length > 0) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => confirm("Clear every favourite and note in your kit?") && k.clearKit()}
            className="label inline-flex items-center gap-1.5 text-muted hover:text-danger"
          >
            <X className="size-3" /> Clear kit
          </button>
        </div>
      )}
    </div>
  );
}
