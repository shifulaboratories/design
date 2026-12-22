"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { featuredThemes, getTheme } from "@/lib/themes";
import { Command, CopyButton } from "./copy-button";
import { useKit } from "./kit";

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

/** Connects a coding agent to the library over MCP, with an optional key that shares saved components. */
export function AgentConnect() {
  const k = useKit();
  const [client, setClient] = React.useState<(typeof CLIENTS)[number]>("Claude Code");
  const [origin, setOrigin] = React.useState("https://design.shifulab.com");
  const [reveal, setReveal] = React.useState(false);
  const [restore, setRestore] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the origin once on the client
  React.useEffect(() => setOrigin(window.location.origin), []);

  const url = `${origin}/api/mcp`;
  const agentTheme = getTheme(k.kit.themes[0]);
  const themeOptions = featuredThemes.includes(agentTheme) ? featuredThemes : [agentTheme, ...featuredThemes];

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

  return (
    <div className="grid gap-px border border-border bg-border lg:grid-cols-[1fr_1.4fr] [&>*]:min-w-0">
      <div className="flex flex-col gap-4 bg-background p-6">
        <p className="text-sm leading-relaxed text-muted">
          Claude Code, Cursor and other MCP clients can search this library and install from it. Add a key and they also pick your
          saved components and default theme first.
        </p>
        <label className="flex items-center justify-between gap-4 text-sm">
          Default theme
          <select
            value={agentTheme.slug}
            onChange={(e) => k.setDefaultTheme(e.target.value)}
            className="h-9 border border-border bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {themeOptions.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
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
              Treat it like a password. Paste it here in another browser to sync there too.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => confirm("Revoke this key? Agents using it stop seeing your saved components. They stay saved in this browser.") && run(k.revokeAgentKey)}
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
  );
}
