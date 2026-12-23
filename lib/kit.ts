/**
 * A "kit" is one person's taste in this library: the components and themes
 * they favourite, and the notes they leave. It lives in localStorage first.
 * Syncing it to the server (with an agent key) lets an MCP-connected agent
 * read it and rank components the way that person would.
 */
import { registry, type RegistryEntry } from "@/registry";
import { movedTo } from "@/registry/moved";
import { themes } from "@/lib/themes";

export type Kit = {
  /** Component names, most recently favourited first. */
  favorites: string[];
  /** Theme slugs, most recently favourited first. The first one is the default for agents. */
  themes: string[];
  /** Free-text notes keyed by component name, e.g. "use the floating variant". */
  notes: Record<string, string>;
  /** Unix ms of the last change, used to pick the newer copy when syncing. */
  updatedAt: number;
};

export const emptyKit = (): Kit => ({ favorites: [], themes: [], notes: {}, updatedAt: 0 });

export const NOTE_MAX = 500;
const names = new Set(registry.map((e) => e.name));
const themeSlugs = new Set(themes.map((t) => t.slug));

/** Follows components that were folded into another one, so older kits keep their picks. */
const current = (name: string) => (names.has(name) ? name : (movedTo[name] ?? name));

/** Keeps only known components and themes and caps note length, so stored kits stay small and safe to echo. */
export function sanitizeKit(input: unknown): Kit {
  const raw = (input && typeof input === "object" ? input : {}) as Partial<Record<keyof Kit, unknown>>;
  const list = (v: unknown, allowed: Set<string>) =>
    Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && allowed.has(x)))] : [];
  const notes: Record<string, string> = {};
  if (raw.notes && typeof raw.notes === "object") {
    for (const [key, v] of Object.entries(raw.notes as Record<string, unknown>)) {
      const k = current(key);
      if (k !== key && notes[k]) continue;
      if (names.has(k) && typeof v === "string" && v.trim()) notes[k] = v.trim().slice(0, NOTE_MAX);
    }
  }
  return {
    favorites: list(Array.isArray(raw.favorites) ? raw.favorites.map((n) => (typeof n === "string" ? current(n) : n)) : [], names),
    themes: list(raw.themes, themeSlugs),
    notes,
    updatedAt: typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0,
  };
}

/* ---------- Ranking ---------- */

/** How much personal signals count against text relevance. Tuned so a favourite wins ties but never beats a clearly better match. */
export const WEIGHTS = { favorite: 4, note: 2, favoriteDependent: 1, themeMatch: 1.5 } as const;

const tokenize = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1);

function textScore(entry: RegistryEntry, words: string[], note?: string) {
  if (!words.length) return 0;
  const fields: [string, number][] = [
    [entry.name.replace(/-/g, " "), 3],
    [entry.title, 3],
    [(entry.tags ?? []).join(" "), 2.5],
    [entry.useWhen ?? "", 1.5],
    [entry.description, 1],
    [note ?? "", 1.5],
  ];
  let score = 0;
  for (const w of words) {
    for (const [text, weight] of fields) {
      const toks = tokenize(text);
      if (toks.includes(w)) score += weight;
      else if (toks.some((t) => t.startsWith(w) || (w.length > 3 && w.startsWith(t) && t.length > 3))) score += weight / 2;
    }
  }
  return score;
}

export type Ranked = {
  entry: RegistryEntry;
  score: number;
  relevance: number;
  favorite: boolean;
  note?: string;
  reasons: string[];
};

/**
 * Ranks components for a query, boosted by a person's kit.
 * With an empty query, returns everything ordered by personal preference.
 */
export function rankComponents(
  query: string,
  kit: Kit = emptyKit(),
  opts: { category?: string; theme?: string; limit?: number } = {},
): Ranked[] {
  const words = tokenize(query);
  const favs = new Set(kit.favorites);
  const theme = opts.theme ?? kit.themes[0];
  const out: Ranked[] = [];
  for (const entry of registry) {
    if (opts.category && entry.category !== opts.category) continue;
    // A component built for a different theme is only offered when nothing else fits.
    if (theme && entry.theme && entry.theme !== theme && !favs.has(entry.name)) continue;
    const note = kit.notes[entry.name];
    const relevance = textScore(entry, words, note);
    if (words.length && relevance === 0) continue;
    const reasons: string[] = [];
    let boost = 0;
    if (favs.has(entry.name)) {
      boost += WEIGHTS.favorite;
      reasons.push("favourited");
    }
    if (note) {
      boost += WEIGHTS.note;
      reasons.push("has your note");
    }
    if ((entry.registryDependencies ?? []).some((d) => favs.has(d))) {
      boost += WEIGHTS.favoriteDependent;
      reasons.push("built on a favourite");
    }
    if (theme && entry.theme === theme) {
      boost += WEIGHTS.themeMatch;
      reasons.push(`made for ${theme}`);
    }
    out.push({ entry, score: relevance + boost, relevance, favorite: favs.has(entry.name), note, reasons });
  }
  // Recency of favouriting breaks ties: the newest favourite first.
  const favRank = (n: string) => (favs.has(n) ? kit.favorites.indexOf(n) : Infinity);
  out.sort((a, b) => b.score - a.score || favRank(a.entry.name) - favRank(b.entry.name));
  return opts.limit ? out.slice(0, opts.limit) : out;
}
