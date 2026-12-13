"use client";

import * as React from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { emptyKit, NOTE_MAX, sanitizeKit, type Kit } from "@/lib/kit";

/**
 * Local-first kit: favourites, favourite themes and notes live in localStorage
 * and work with no account. With an agent key they also sync to /api/kit, so
 * an MCP-connected agent sees them and other devices can restore them.
 */

const KIT_KEY = "sd-kit-v1";
const AGENT_KEY = "sd-agent-key-v1";

type KitCtx = {
  kit: Kit;
  ready: boolean;
  isFavorite: (name: string) => boolean;
  toggleFavorite: (name: string) => void;
  isFavoriteTheme: (slug: string) => boolean;
  toggleFavoriteTheme: (slug: string) => void;
  /** Moves a favourite theme to the front, making it the agent's default. */
  setDefaultTheme: (slug: string) => void;
  setNote: (name: string, note: string) => void;
  agentKey: string | null;
  sync: "off" | "syncing" | "synced" | "error";
  createAgentKey: () => Promise<string>;
  restoreAgentKey: (key: string) => Promise<void>;
  revokeAgentKey: () => Promise<void>;
  clearKit: () => void;
};

const KitContext = React.createContext<KitCtx | null>(null);

export function useKit() {
  const ctx = React.useContext(KitContext);
  if (!ctx) throw new Error("useKit must be used inside <KitProvider>");
  return ctx;
}

function readLocal(): Kit {
  try {
    return sanitizeKit(JSON.parse(window.localStorage.getItem(KIT_KEY) ?? "null"));
  } catch {
    return emptyKit();
  }
}

/** Union of two kits: favourites from both (newer first), notes from the newer one winning conflicts. */
function merge(a: Kit, b: Kit): Kit {
  const [newer, older] = a.updatedAt >= b.updatedAt ? [a, b] : [b, a];
  return {
    favorites: [...new Set([...newer.favorites, ...older.favorites])],
    themes: [...new Set([...newer.themes, ...older.themes])],
    notes: { ...older.notes, ...newer.notes },
    updatedAt: Date.now(),
  };
}

async function api(method: string, key: string | null, kit?: Kit) {
  const res = await fetch("/api/kit", {
    method,
    headers: { "Content-Type": "application/json", ...(key ? { Authorization: `Bearer ${key}` } : {}) },
    body: kit ? JSON.stringify({ kit }) : undefined,
  });
  if (!res.ok && res.status !== 204) throw new Error((await res.json().catch(() => ({}))).error ?? `HTTP ${res.status}`);
  return res.status === 204 ? null : ((await res.json()) as { key?: string; kit: Kit });
}

export function KitProvider({ children }: { children: React.ReactNode }) {
  const [kit, setKit] = React.useState<Kit>(emptyKit);
  const [ready, setReady] = React.useState(false);
  const [agentKey, setAgentKey] = React.useState<string | null>(null);
  const [sync, setSync] = React.useState<KitCtx["sync"]>("off");
  const dirty = React.useRef(false);

  // Hydrate once, and follow changes made in other tabs.
  React.useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- hydrate from storage once */
    setKit(readLocal());
    const key = window.localStorage.getItem(AGENT_KEY);
    setAgentKey(key);
    setSync(key ? "synced" : "off");
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    const onStorage = (e: StorageEvent) => {
      if (e.key === KIT_KEY) setKit(readLocal());
      if (e.key === AGENT_KEY) setAgentKey(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = React.useCallback((fn: (k: Kit) => Kit) => {
    setKit((prev) => {
      const next = { ...fn(prev), updatedAt: Date.now() };
      window.localStorage.setItem(KIT_KEY, JSON.stringify(next));
      dirty.current = true;
      return next;
    });
  }, []);

  // Push local changes to the server, debounced.
  React.useEffect(() => {
    if (!agentKey || !dirty.current) return;
    const t = window.setTimeout(async () => {
      dirty.current = false;
      setSync("syncing");
      try {
        await api("PUT", agentKey, kit);
        setSync("synced");
      } catch {
        setSync("error");
      }
    }, 600);
    return () => window.clearTimeout(t);
  }, [kit, agentKey]);

  // On load with a key, pick up changes an agent (or another device) made.
  React.useEffect(() => {
    if (!ready || !agentKey) return;
    let cancelled = false;
    api("GET", agentKey)
      .then((res) => {
        if (cancelled || !res) return;
        const remote = sanitizeKit(res.kit);
        setKit((local) => {
          if (remote.updatedAt <= local.updatedAt) return local;
          window.localStorage.setItem(KIT_KEY, JSON.stringify(remote));
          return remote;
        });
      })
      .catch(() => !cancelled && setSync("error"));
    return () => {
      cancelled = true;
    };
  }, [ready, agentKey]);

  const value = React.useMemo<KitCtx>(() => {
    const saveKey = (key: string | null) => {
      if (key) window.localStorage.setItem(AGENT_KEY, key);
      else window.localStorage.removeItem(AGENT_KEY);
      setAgentKey(key);
      setSync(key ? "synced" : "off");
    };
    return {
      kit,
      ready,
      isFavorite: (n) => kit.favorites.includes(n),
      toggleFavorite: (n) =>
        update((k) => ({ ...k, favorites: k.favorites.includes(n) ? k.favorites.filter((x) => x !== n) : [n, ...k.favorites] })),
      isFavoriteTheme: (s) => kit.themes.includes(s),
      toggleFavoriteTheme: (s) =>
        update((k) => ({ ...k, themes: k.themes.includes(s) ? k.themes.filter((x) => x !== s) : [...k.themes, s] })),
      setDefaultTheme: (s) => update((k) => ({ ...k, themes: [s, ...k.themes.filter((x) => x !== s)] })),
      setNote: (n, note) =>
        update((k) => {
          const notes = { ...k.notes };
          if (note.trim()) notes[n] = note.slice(0, NOTE_MAX);
          else delete notes[n];
          return { ...k, notes };
        }),
      agentKey,
      sync,
      createAgentKey: async () => {
        const res = await api("POST", null, kit);
        saveKey(res!.key!);
        return res!.key!;
      },
      restoreAgentKey: async (key) => {
        const res = await api("GET", key.trim());
        const merged = merge(kit, sanitizeKit(res!.kit));
        window.localStorage.setItem(KIT_KEY, JSON.stringify(merged));
        setKit(merged);
        await api("PUT", key.trim(), merged);
        saveKey(key.trim());
      },
      revokeAgentKey: async () => {
        if (agentKey) await api("DELETE", agentKey).catch(() => null);
        saveKey(null);
      },
      clearKit: () => update(() => emptyKit()),
    };
  }, [kit, ready, agentKey, sync, update]);

  return <KitContext.Provider value={value}>{children}</KitContext.Provider>;
}

/** Heart toggle for a component or theme. Sits above card links, so it stops the click there. */
export function FavoriteButton({
  name,
  kind = "component",
  label,
  className,
}: {
  name: string;
  kind?: "component" | "theme";
  label?: string;
  className?: string;
}) {
  const { isFavorite, toggleFavorite, isFavoriteTheme, toggleFavoriteTheme, ready } = useKit();
  const on = ready && (kind === "theme" ? isFavoriteTheme(name) : isFavorite(name));
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${label ?? name} from your kit` : `Add ${label ?? name} to your kit`}
      title={on ? "In your kit" : "Add to your kit"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (kind === "theme") toggleFavoriteTheme(name);
        else toggleFavorite(name);
      }}
      className={cn(
        "relative z-10 inline-flex size-8 shrink-0 items-center justify-center border border-border bg-background transition-colors hover:border-foreground",
        on ? "text-accent" : "text-muted hover:text-foreground",
        className,
      )}
    >
      <Heart className={cn("size-4", on && "fill-current")} />
    </button>
  );
}
