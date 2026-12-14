/**
 * Server-side storage for synced kits, keyed by a hash of the agent key.
 *
 * On Cloudflare it uses the `KIT` Workers KV binding (wrangler.jsonc). Elsewhere
 * it uses Redis over REST (Upstash or Vercel KV) when KV_REST_API_URL and
 * KV_REST_API_TOKEN are set, and an in-memory map otherwise (fine for local
 * dev, lost on restart). Keys are never stored in plain text.
 *
 * This is the seam for a paid tier later: `createKey` and `touchKey` are the
 * only places that would need to check a plan or count usage.
 */
import { createHash, randomBytes } from "node:crypto";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { emptyKit, sanitizeKit, type Kit } from "./kit";

export type StoredKit = Kit & { createdAt: number; lastUsedAt?: number; calls?: number };

const KEY_PREFIX = "sdk_";
const memory = new Map<string, string>();

const REST_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

type KVStore = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
};

/** The Workers KV namespace bound as `KIT`, when running on Cloudflare. */
function kv(): KVStore | null {
  try {
    return ((getCloudflareContext().env as Record<string, unknown>).KIT as KVStore | undefined) ?? null;
  } catch {
    return null;
  }
}

async function redis(command: (string | number)[]): Promise<unknown> {
  const res = await fetch(REST_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`kit store: ${res.status}`);
  return ((await res.json()) as { result: unknown }).result;
}

async function get(id: string): Promise<string | null> {
  const store = kv();
  if (store) return store.get(id);
  if (!REST_URL || !REST_TOKEN) return memory.get(id) ?? null;
  return (await redis(["GET", id])) as string | null;
}

async function set(id: string, value: string): Promise<void> {
  const store = kv();
  if (store) return store.put(id, value);
  if (!REST_URL || !REST_TOKEN) {
    memory.set(id, value);
    return;
  }
  await redis(["SET", id, value]);
}

async function del(id: string): Promise<void> {
  const store = kv();
  if (store) return store.delete(id);
  if (!REST_URL || !REST_TOKEN) {
    memory.delete(id);
    return;
  }
  await redis(["DEL", id]);
}

const idFor = (key: string) => `kit:${createHash("sha256").update(key).digest("hex")}`;

export const isKey = (key: unknown): key is string =>
  typeof key === "string" && key.startsWith(KEY_PREFIX) && /^[A-Za-z0-9_-]{20,80}$/.test(key);

/** Reads the agent key from `Authorization: Bearer …`, or `?key=` for clients that only take a URL. */
export function keyFromRequest(req: Request): string | null {
  const auth = req.headers.get("authorization");
  const bearer = auth?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const key = bearer ?? new URL(req.url).searchParams.get("key");
  return isKey(key) ? key : null;
}

export async function createKey(kit: unknown): Promise<{ key: string; kit: StoredKit }> {
  const key = KEY_PREFIX + randomBytes(24).toString("base64url");
  const stored: StoredKit = { ...sanitizeKit(kit), createdAt: Date.now() };
  await set(idFor(key), JSON.stringify(stored));
  return { key, kit: stored };
}

export async function readKit(key: string): Promise<StoredKit | null> {
  const raw = await get(idFor(key));
  if (!raw) return null;
  try {
    return { ...emptyKit(), ...(JSON.parse(raw) as StoredKit) };
  } catch {
    return null;
  }
}

/** Saves a kit if it is newer than the stored one. Returns whichever copy wins. */
export async function writeKit(key: string, kit: unknown): Promise<StoredKit | null> {
  const current = await readKit(key);
  if (!current) return null;
  const next = sanitizeKit(kit);
  if (next.updatedAt < current.updatedAt) return current;
  const stored: StoredKit = { ...current, ...next };
  await set(idFor(key), JSON.stringify(stored));
  return stored;
}

/** Records one agent call. Usage counts are what a paid tier would meter. */
export async function touchKey(key: string, kit: StoredKit): Promise<void> {
  await set(idFor(key), JSON.stringify({ ...kit, lastUsedAt: Date.now(), calls: (kit.calls ?? 0) + 1 }));
}

export async function revokeKey(key: string): Promise<void> {
  await del(idFor(key));
}
