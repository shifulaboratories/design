/** Who is asking: the owner's password, invitation links, browser sessions and access keys. */
import type { Env, Person, Role } from "./types";
import { can, Refusal } from "./types";

const DAY = 86_400_000;
const SESSION_DAYS = 90;
const INVITE_DAYS = 7;
export const COOKIE = "__Host-library";
export const KEY_PREFIX = "lib_";
export const OWNER_ID = "owner";
const PASSWORD_MIN = 12;

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const random = (bytes = 32) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const passwordReady = (env: Env) => (env.OWNER_PASSWORD ?? "").length >= PASSWORD_MIN;

/** Changes when the owner's password does, which signs the owner out everywhere. */
async function ownerMark(env: Env) {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.OWNER_PASSWORD ?? ""), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode("library session"))).slice(0, 24);
}

type KeyKind = "session" | "invite" | "key";
async function issue(env: Env, person: string, kind: KeyKind, days: number | null, label = "") {
  const secret = (kind === "key" ? KEY_PREFIX : "") + random();
  await env.DB.prepare("INSERT INTO keys (hash, id, person, kind, label, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(await sha256(secret), random(9), person, kind, label.slice(0, 60), Date.now(), days ? Date.now() + days * DAY : null)
    .run();
  return secret;
}

async function holder(env: Env, secret: string, kind: KeyKind): Promise<Person | null> {
  const row = await env.DB.prepare(
    `SELECT p.id, p.name, p.role, k.label FROM keys k JOIN people p ON p.id = k.person
     WHERE k.hash = ? AND k.kind = ? AND (k.expires_at IS NULL OR k.expires_at > ?)`,
  )
    .bind(await sha256(secret), kind, Date.now())
    .first<Person & { label: string }>();
  if (!row) return null;
  if (kind === "session" && row.id === OWNER_ID && row.label !== (await ownerMark(env))) return null;
  return { id: row.id, name: row.name, role: row.role };
}

export const personById = (env: Env, id: string) => env.DB.prepare("SELECT id, name, role FROM people WHERE id = ?").bind(id).first<Person>();

/** An access key sent by a tool, as `Authorization: Bearer lib_…`. */
export const personByKey = (env: Env, key: string) => holder(env, key, "key");

export async function personBySession(env: Env, request: Request): Promise<Person | null> {
  const token = request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`))?.[1];
  return token ? holder(env, token, "session") : null;
}

const cookie = (value: string, seconds: number) => `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
export const startSession = async (env: Env, person: string) =>
  cookie(await issue(env, person, "session", SESSION_DAYS, person === OWNER_ID ? await ownerMark(env) : ""), (SESSION_DAYS * DAY) / 1000);

export async function endSession(env: Env, request: Request) {
  const token = request.headers.get("cookie")?.match(new RegExp(`${COOKIE}=([\\w-]+)`))?.[1];
  if (token) await env.DB.prepare("DELETE FROM keys WHERE hash = ?").bind(await sha256(token)).run();
  return cookie("", 0);
}

/** Signs in with the owner's password or an access key. */
export async function signIn(env: Env, secret: string, address: string): Promise<string> {
  const since = Date.now() - 15 * 60_000;
  const { n } = (await env.DB.prepare("SELECT count(*) AS n FROM sign_in_failures WHERE address = ? AND at > ?").bind(address, since).first<{ n: number }>())!;
  if (n >= 10) throw new Refusal("Too many tries. Wait 15 minutes and try again.", 429);
  if (secret.startsWith(KEY_PREFIX)) {
    const person = await personByKey(env, secret);
    if (person) return startSession(env, person.id);
  } else if (passwordReady(env) && (await sha256(secret)) === (await sha256(env.OWNER_PASSWORD!))) {
    // Comparing hashes keeps the time it takes from saying how close a guess was.
    await env.DB.prepare("INSERT INTO people (id, name, role, created_at) VALUES (?, 'Owner', 'owner', ?) ON CONFLICT (id) DO NOTHING").bind(OWNER_ID, Date.now()).run();
    return startSession(env, OWNER_ID);
  }
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sign_in_failures VALUES (?, ?)").bind(address, Date.now()),
    env.DB.prepare("DELETE FROM sign_in_failures WHERE at < ?").bind(since),
  ]);
  throw new Refusal("That isn't the owner's password or an access key.", 401);
}

/* ---------- People ---------- */

const manage = (by: Person | null) => {
  if (!can.manage(by)) throw new Refusal("Only an owner can manage people.", 403);
};
const isRole = (r: string): r is Role => ["owner", "editor", "member", "viewer"].includes(r);

export async function invite(env: Env, by: Person | null, name: string, role: string) {
  manage(by);
  if (!name.trim()) throw new Refusal("Give the person a name.");
  if (!isRole(role)) throw new Refusal("Choose a role.");
  const id = random(9);
  await env.DB.prepare("INSERT INTO people VALUES (?, ?, ?, ?)").bind(id, name.trim().slice(0, 80), role, Date.now()).run();
  return { id, secret: await issue(env, id, "invite", INVITE_DAYS) };
}

export async function inviteAgain(env: Env, by: Person | null, id: string) {
  manage(by);
  if (id === OWNER_ID) throw new Refusal("This person signs in with the owner's password.");
  if (!(await personById(env, id))) throw new Refusal("That person isn't here any more.", 404);
  await env.DB.prepare("DELETE FROM keys WHERE person = ? AND kind = 'invite'").bind(id).run();
  return issue(env, id, "invite", INVITE_DAYS);
}

/** Each invitation works once. */
export async function accept(env: Env, secret: string): Promise<string> {
  const used = await env.DB.prepare("DELETE FROM keys WHERE hash = ? AND kind = 'invite' AND expires_at > ? RETURNING person").bind(await sha256(secret), Date.now()).first<{ person: string }>();
  if (!used) throw new Refusal("This invitation has been used or is too old. Ask for a new link.", 401);
  return startSession(env, used.person);
}

export async function setRole(env: Env, by: Person | null, id: string, role: string) {
  manage(by);
  if (!isRole(role)) throw new Refusal("Choose a role.");
  if (id === OWNER_ID) throw new Refusal("Whoever has the owner's password is always an owner.");
  await env.DB.prepare("UPDATE people SET role = ? WHERE id = ?").bind(role, id).run();
}

export async function removePerson(env: Env, by: Person | null, id: string) {
  manage(by);
  if (id === OWNER_ID) throw new Refusal("The owner's password always works. Change it in Cloudflare instead.");
  await env.DB.batch([env.DB.prepare("DELETE FROM keys WHERE person = ?").bind(id), env.DB.prepare("DELETE FROM people WHERE id = ?").bind(id)]);
}

export type PersonRow = Person & { joined: number };
export async function people(env: Env, by: Person | null): Promise<PersonRow[]> {
  manage(by);
  const { results } = await env.DB.prepare("SELECT id, name, role, EXISTS (SELECT 1 FROM keys WHERE person = people.id AND kind <> 'invite') AS joined FROM people ORDER BY created_at").all<PersonRow>();
  return results;
}

export type KeyRow = { id: string; label: string; created_at: number };
export const makeKey = (env: Env, person: Person, label: string) => issue(env, person.id, "key", null, label.trim() || "Access key");
export const dropKey = (env: Env, person: Person, id: string) => env.DB.prepare("DELETE FROM keys WHERE id = ? AND person = ? AND kind = 'key'").bind(id, person.id).run();
export const keysOf = async (env: Env, person: Person) =>
  (await env.DB.prepare("SELECT id, label, created_at FROM keys WHERE person = ? AND kind = 'key' ORDER BY created_at DESC").bind(person.id).all<KeyRow>()).results;
