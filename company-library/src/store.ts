/** Reads and changes the library. Every change goes through here, so roles and history can't be skipped. */
import { extensions } from "./extensions";
import { can, Refusal, type Draft, type Item, type Kind, type Meta, type Person, type Settings } from "./types";

type Row = {
  name: string;
  kind: Kind;
  title: string;
  description: string;
  tags: string;
  data?: string;
  source: string | null;
  license: string | null;
  shareable: number;
  version: number;
  updated_at: number;
  updated_by: string;
  when_to_use?: string | null;
  always?: number | null;
  item_type?: string | null;
};
export type Version = { version: number; action: string; at: number; by: string };
export type Suggestion = { id: number; action: "save" | "remove"; names: string[]; drafts: Draft[]; note: string; by: string; at: number };
/** What happened to a change: it is live, or it waits for an editor. */
export type Outcome = "done" | "suggested";

const LIST = `name, kind, title, description, tags, source, license, shareable, version, updated_at, updated_by,
  data ->> '$.when' AS when_to_use, data ->> '$.always' AS always, data ->> '$.type' AS item_type`;
/** D1 refuses anything over 2 MB in one go. */
const CHUNK = 1_200_000;
const ITEM_MAX = 600_000;

const toMeta = (r: Row): Meta => ({
  name: r.name,
  kind: r.kind,
  title: r.title,
  description: r.description,
  tags: JSON.parse(r.tags),
  source: r.source,
  license: r.license,
  shareable: !!r.shareable,
  version: r.version,
  updatedAt: r.updated_at,
  updatedBy: r.updated_by,
  when: r.when_to_use ?? undefined,
  always: !!r.always,
  helper: r.kind === "component" && /^registry:(lib|hook)$/.test(r.item_type ?? ""),
});
const toItem = (r: Row) => ({ ...toMeta(r), data: JSON.parse(r.data!) }) as Item;

export async function getSettings(db: D1Database): Promise<Settings | null> {
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const s = Object.fromEntries(results.map((r) => [r.key, r.value]));
  return s.name ? { name: s.name, slug: s.slug, visibility: s.visibility === "public" ? "public" : "private", style: s.style ?? null } : null;
}

export async function saveSettings(db: D1Database, person: Person, s: Partial<Settings>) {
  if (!can.manage(person)) throw new Refusal("Only an owner can change the settings.", 403);
  const rows = Object.entries(s).filter(([, v]) => v !== undefined);
  if (!rows.length) return;
  await db.batch(rows.map(([k, v]) => (v === null ? db.prepare("DELETE FROM settings WHERE key = ?").bind(k) : db.prepare("INSERT INTO settings VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET value = ?2").bind(k, v))));
}

export class Library {
  constructor(
    readonly db: D1Database,
    readonly settings: Settings,
    /** Null for a visitor to a public library, who only sees what may be shared. */
    readonly person: Person | null,
  ) {}

  /** Added to every read. */
  private get seen() {
    return this.person ? "removed = 0" : "removed = 0 AND shareable = 1";
  }

  async list(kind?: Kind): Promise<Meta[]> {
    const { results } = await this.db
      .prepare(`SELECT ${LIST} FROM items WHERE ${this.seen}${kind ? " AND kind = ?" : ""} ORDER BY title COLLATE NOCASE`)
      .bind(...(kind ? [kind] : []))
      .all<Row>();
    return results.map(toMeta);
  }

  async getMany(names: string[]): Promise<Item[]> {
    if (!names.length) return [];
    const { results } = await this.db
      .prepare(`SELECT ${LIST}, data FROM items WHERE ${this.seen} AND name IN (SELECT value FROM json_each(?))`)
      .bind(JSON.stringify(names))
      .all<Row>();
    const found = new Map(results.map((r) => [r.name, toItem(r)]));
    return names.flatMap((n) => found.get(n) ?? []);
  }

  async get<K extends Kind>(name: string, kind?: K): Promise<Item<K>> {
    const [item] = await this.getMany([name]);
    if (!item || (kind && item.kind !== kind)) throw new Refusal(`There is no ${kind ?? "item"} called "${name}" in this library.`, 404);
    return item as Item<K>;
  }

  /** The code of the ones that are here, by name. */
  async code(names: string[]): Promise<Map<string, string>> {
    return new Map((await this.getMany(names)).map((i) => [i.name, i.kind === "component" ? i.data.files.map((f) => f.content).join("\n") : ""]));
  }

  /** The items and everything they are built from, dependencies first. */
  async withParts(names: string[]): Promise<Item<"component">[]> {
    const got = new Map<string, Item<"component">>();
    for (let next = names; next.length; ) {
      const items = (await this.getMany(next)).filter((i): i is Item<"component"> => i.kind === "component");
      for (const i of items) got.set(i.name, i);
      next = [...new Set(items.flatMap((i) => i.data.uses))].filter((n) => !got.has(n));
      if (!items.length) break;
    }
    const order: Item<"component">[] = [];
    const seen = new Set<string>();
    const visit = (n: string) => {
      const item = got.get(n);
      if (!item || seen.has(n)) return;
      seen.add(n);
      item.data.uses.forEach(visit);
      order.push(item);
    };
    names.forEach(visit);
    return order;
  }

  /** The style agents build in, unless they ask for another. */
  async style(name?: string): Promise<Item<"style"> | null> {
    const wanted = name ?? this.settings.style;
    if (wanted) {
      const [s] = await this.getMany([wanted]);
      if (s?.kind === "style") return s;
      if (name) throw new Refusal(`There is no style called "${name}".`, 404);
    }
    const [first] = await this.list("style");
    return first ? ((await this.getMany([first.name]))[0] as Item<"style">) : null;
  }

  async usedBy(name: string): Promise<string[]> {
    const { results } = await this.db
      .prepare(`SELECT name FROM items WHERE ${this.seen} AND kind = 'component' AND EXISTS (SELECT 1 FROM json_each(data, '$.uses') WHERE value = ?) ORDER BY name`)
      .bind(name)
      .all<{ name: string }>();
    return results.map((r) => r.name);
  }

  /* ---------- Changes ---------- */

  /** Saves the drafts, or puts them forward if this person can only suggest. */
  async save(drafts: Draft[], action: string, note = ""): Promise<Outcome> {
    for (const { beforeSave } of extensions) if (beforeSave) drafts = await beforeSave(drafts);
    if (!drafts.length) return "done";
    if (!can.suggest(this.person)) throw new Refusal("You can look around and build with this library, but not change it. Ask an owner for the member role.", 403);
    for (const d of drafts) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.name)) throw new Refusal(`"${d.name}" isn't a usable name. Use lowercase words joined by dashes.`);
      const size = JSON.stringify(d).length;
      if (size > ITEM_MAX) throw new Refusal(`${d.name} is too big (${Math.round(size / 1000)} KB). The limit is ${ITEM_MAX / 1000} KB.`);
    }
    if (!can.edit(this.person)) {
      await this.suggest("save", drafts, drafts.map((d) => d.name), note);
      return "suggested";
    }
    await this.write(drafts, action, this.person!.name);
    return "done";
  }

  private async write(drafts: Draft[], action: string, by: string) {
    const now = Date.now();
    for (const chunk of chunks(drafts)) {
      const json = JSON.stringify(chunk);
      await this.db.batch([
        this.db
          .prepare(
            `INSERT INTO items (name, kind, title, description, tags, data, source, license, shareable, updated_at, updated_by)
             SELECT value ->> 'name', value ->> 'kind', value ->> 'title', value ->> 'description', value -> 'tags', value -> 'data',
                    value ->> 'source', value ->> 'license', value ->> 'shareable', ?2, ?3
             FROM json_each(?1) WHERE true
             ON CONFLICT (name) DO UPDATE SET kind = excluded.kind, title = excluded.title, description = excluded.description, tags = excluded.tags,
               data = excluded.data, source = excluded.source, license = excluded.license, shareable = excluded.shareable,
               updated_at = excluded.updated_at, updated_by = excluded.updated_by, removed = 0, version = items.version + 1`,
          )
          .bind(json, now, by),
        this.record("SELECT value ->> 'name' FROM json_each(?1)").bind(json, action, now, by),
      ]);
    }
  }

  /** Copies the items as they are now into the history. */
  private record(which: string) {
    return this.db.prepare(
      `INSERT INTO versions (name, version, action, snapshot, at, by)
       SELECT name, version, ?2, json_object('name', name, 'kind', kind, 'title', title, 'description', description, 'tags', json(tags), 'data', json(data),
              'source', source, 'license', license, 'shareable', json(iif(shareable, 'true', 'false'))), ?3, ?4
       FROM items WHERE name IN (${which})`,
    );
  }

  async remove(name: string, { evenIfUsed = false, note = "" } = {}): Promise<Outcome> {
    if (!can.suggest(this.person)) throw new Refusal("You can't change this library. Ask an owner for the member role.", 403);
    await this.get(name);
    const users = await this.usedBy(name);
    if (users.length && !evenIfUsed) throw new Refusal(`${name} is part of ${users.join(", ")}. Remove or change those first.`, 409);
    if (!can.edit(this.person)) {
      await this.suggest("remove", [], [name], note);
      return "suggested";
    }
    await this.erase([name], this.person!.name);
    return "done";
  }

  private async erase(names: string[], by: string) {
    const now = Date.now();
    const json = JSON.stringify(names);
    await this.db.batch([
      this.db.prepare("UPDATE items SET removed = 1, version = version + 1, updated_at = ?2, updated_by = ?3 WHERE removed = 0 AND name IN (SELECT value FROM json_each(?1))").bind(json, now, by),
      this.record("SELECT value FROM json_each(?1)").bind(json, "Removed", now, by),
    ]);
  }

  async history(name: string): Promise<Version[]> {
    if (!this.person) return [];
    const { results } = await this.db.prepare("SELECT version, action, at, by FROM versions WHERE name = ? ORDER BY version DESC LIMIT 50").bind(name).all<Version>();
    return results;
  }

  /** Brings back an earlier state, as a new version. Works on removed items too. */
  async restore(name: string, version: number): Promise<Outcome> {
    if (!this.person) throw new Refusal("Sign in first.", 401);
    const row = await this.db.prepare("SELECT snapshot, action FROM versions WHERE name = ? AND version = ?").bind(name, version).first<{ snapshot: string; action: string }>();
    if (!row) throw new Refusal(`${name} has no version ${version}.`, 404);
    return this.save([JSON.parse(row.snapshot) as Draft], `Went back to version ${version}`);
  }

  async removed(): Promise<{ name: string; title: string; kind: Kind; version: number; at: number; by: string }[]> {
    if (!this.person) return [];
    const { results } = await this.db
      .prepare("SELECT name, title, kind, version, updated_at AS at, updated_by AS by FROM items WHERE removed = 1 ORDER BY updated_at DESC LIMIT 50")
      .all<{ name: string; title: string; kind: Kind; version: number; at: number; by: string }>();
    return results;
  }

  /** Someone read the licence and says this may be given to people outside the company, or takes that back. */
  async setShareable(name: string, shareable: boolean, license?: string) {
    if (!can.edit(this.person)) throw new Refusal("Only editors and owners can decide what may be shared.", 403);
    const { version, updatedAt, updatedBy, when, always, helper, ...draft } = await this.get(name);
    await this.write([{ ...draft, shareable, license: license?.trim().slice(0, 120) || draft.license } as Draft], shareable ? "Cleared to share" : "Kept inside the company", this.person!.name);
  }

  /* ---------- Suggestions ---------- */

  private async suggest(action: "save" | "remove", drafts: Draft[], names: string[], note: string) {
    const payload = JSON.stringify(drafts);
    if (payload.length > CHUNK) throw new Refusal("That's too much for one suggestion. Send fewer items at a time.");
    await this.db
      .prepare("INSERT INTO suggestions (action, names, payload, note, by, at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(action, JSON.stringify(names), payload, note.slice(0, 1000), this.person!.name, Date.now())
      .run();
  }

  async suggestions(): Promise<Suggestion[]> {
    if (!this.person) return [];
    const { results } = await this.db
      .prepare("SELECT id, action, names, payload, note, by, at FROM suggestions WHERE status = 'waiting' ORDER BY id LIMIT 25")
      .all<{ id: number; action: "save" | "remove"; names: string; payload: string; note: string; by: string; at: number }>();
    return results.map(({ names, payload, ...r }) => ({ ...r, names: JSON.parse(names), drafts: JSON.parse(payload) }));
  }

  async waiting(): Promise<number> {
    if (!can.edit(this.person)) return 0;
    return (await this.db.prepare("SELECT count(*) AS n FROM suggestions WHERE status = 'waiting'").first<{ n: number }>())!.n;
  }

  async decide(id: number, accept: boolean) {
    if (!can.edit(this.person)) throw new Refusal("Only editors and owners can decide on suggestions.", 403);
    // Claim it first, so two editors can't both accept it.
    const row = await this.db
      .prepare("UPDATE suggestions SET status = ?, decided_by = ? WHERE id = ? AND status = 'waiting' RETURNING action, names, payload, by")
      .bind(accept ? "accepted" : "declined", this.person!.name, id)
      .first<{ action: "save" | "remove"; names: string; payload: string; by: string }>();
    if (!row) throw new Refusal("That suggestion has already been decided.", 409);
    const names = JSON.parse(row.names) as string[];
    if (accept) {
      const by = `${row.by}, accepted by ${this.person!.name}`;
      try {
        if (row.action === "remove") await this.erase(names, by);
        else await this.write(JSON.parse(row.payload), "Suggested", by);
      } catch (e) {
        await this.db.prepare("UPDATE suggestions SET status = 'waiting', decided_by = NULL WHERE id = ?").bind(id).run();
        throw e;
      }
    }
    return { action: row.action, names };
  }

  /* ---------- Finding things ---------- */

  async search(query: string, kind?: Kind) {
    return rank((await this.list(kind)).filter((i) => !i.helper), query);
  }
}

function chunks(drafts: Draft[]): Draft[][] {
  const out: Draft[][] = [[]];
  let size = 0;
  for (const d of drafts) {
    const n = JSON.stringify(d).length * 1.1;
    if (size + n > CHUNK && out.at(-1)!.length) {
      out.push([]);
      size = 0;
    }
    out.at(-1)!.push(d);
    size += n;
  }
  return out;
}

const SMALL = new Set("a an and are as at be build by component components create do find for from i in is it make me my need of on one or our page please section some something that the this to ui use want we with".split(" "));
const words = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
/** Good enough to match "tables" to "table" and "pricing" to "price". */
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|es|s|e)$/, "") : w);

/** Best matches first. Names count most, then tags, then the rest; the more of the query it covers the better. */
export function rank<T extends Pick<Meta, "name" | "title" | "description" | "tags" | "when">>(items: T[], query: string): T[] {
  const all = words(query);
  const terms = [...new Set((all.some((w) => !SMALL.has(w)) ? all.filter((w) => !SMALL.has(w)) : all).map(stem))];
  if (!terms.length) return items;
  return items
    .map((item) => {
      const name = words(`${item.name} ${item.title}`).map(stem);
      const tags = words(item.tags.join(" ")).map(stem);
      const rest = words(`${item.description} ${item.when ?? ""}`).map(stem);
      let score = 0;
      for (const t of terms) {
        const starts = (w: string) => t.length > 2 && w.startsWith(t);
        score += name.includes(t) ? 10 : name.some(starts) ? 6 : tags.includes(t) ? 5 : tags.some(starts) ? 3 : rest.includes(t) ? 2 : rest.some(starts) ? 1 : 0;
      }
      if (item.name === query.trim().toLowerCase()) score += 50;
      return { item, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item);
}
