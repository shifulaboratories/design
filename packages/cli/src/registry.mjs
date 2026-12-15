/**
 * Reads the Shifu Design registry. A registry is either a URL
 * (https://design.shifulab.com, the default) or a local folder holding the
 * same files (a checkout's public/r), which is what the tests use.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const DEFAULT_REGISTRY = "https://design.shifulab.com";

/** Normalises a registry setting to the place its JSON files live. */
export function registryBase(registry = DEFAULT_REGISTRY) {
  const trimmed = registry.replace(/\/+$/, "");
  if (/^https?:\/\//.test(trimmed)) return trimmed.endsWith("/r") ? trimmed : `${trimmed}/r`;
  return trimmed;
}

/** The registry item name a URL or name points at: ".../r/button.json" → "button". */
export function itemName(ref) {
  const m = /([^/]+?)(?:\.json)?$/.exec(ref);
  return m ? m[1] : ref;
}

export function createRegistry(registry) {
  const base = registryBase(registry);
  const remote = /^https?:\/\//.test(base);
  const cache = new Map();

  async function getJson(file) {
    if (cache.has(file)) return cache.get(file);
    const promise = (async () => {
      if (!remote) {
        try {
          return JSON.parse(await readFile(join(base, file), "utf8"));
        } catch (err) {
          if (err.code === "ENOENT") return null;
          throw err;
        }
      }
      const res = await fetch(`${base}/${file}`, { headers: { accept: "application/json" } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Registry request failed: ${res.status} ${res.statusText} (${base}/${file})`);
      return res.json();
    })();
    cache.set(file, promise);
    return promise;
  }

  return {
    base,
    /** The agent manifest: themes, components, recipes and templates without source. */
    async manifest() {
      const m = await getJson("manifest.json");
      if (!m) throw new Error(`No manifest.json at ${base}. Is the registry setting right?`);
      return m;
    },
    /** One registry item, or null when it does not exist. */
    item(name) {
      return getJson(`${itemName(name)}.json`);
    },
  };
}

/**
 * Finds the item a user typed. Accepts a component name ("pricing"), a full
 * item name ("recipe-crm-home", "template-crm", "theme-soft") or a recipe or
 * template slug when no component has that name.
 */
export async function lookup(reg, input) {
  const name = itemName(input);
  const direct = await reg.item(name);
  if (direct) return direct;
  for (const prefix of ["template-", "recipe-", "theme-"]) {
    const item = await reg.item(prefix + name);
    if (item) return item;
  }
  return null;
}

/**
 * Walks registryDependencies depth first so that every item comes after the
 * items it needs. Themes are left out: the caller applies them to CSS.
 */
export async function resolveTree(reg, roots) {
  const ordered = [];
  const seen = new Set();
  async function visit(item, trail) {
    if (seen.has(item.name)) return;
    seen.add(item.name);
    for (const dep of item.registryDependencies ?? []) {
      const depName = itemName(dep);
      if (trail.includes(depName)) continue;
      const child = await reg.item(depName);
      if (!child) throw new Error(`"${item.name}" needs "${depName}", which the registry does not have.`);
      await visit(child, [...trail, depName]);
    }
    ordered.push(item);
  }
  for (const root of roots) await visit(root, [root.name]);
  return ordered;
}

/** Close matches for a name that was not found, for the error message. */
export function suggest(manifest, input, limit = 3) {
  const names = [
    ...manifest.components.map((c) => c.name),
    ...manifest.recipes.map((r) => `recipe-${r.slug}`),
    ...manifest.templates.map((t) => `template-${t.slug}`),
  ];
  const q = input.toLowerCase();
  const scored = names
    .map((n) => [n, n.includes(q) || q.includes(n) ? 0 : distance(n, q)])
    .sort((a, b) => a[1] - b[1]);
  return scored.filter(([, d]) => d <= Math.max(2, q.length / 3)).slice(0, limit).map(([n]) => n);
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}
