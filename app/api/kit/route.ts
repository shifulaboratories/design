import { createKey, keyFromRequest, readKit, revokeKey, writeKit } from "@/lib/kit-server";

/**
 * Agent keys and kit sync.
 *  POST   { kit }            → { key, kit }   create a key holding this kit
 *  GET    Bearer key         → { kit }        read the synced kit
 *  PUT    Bearer key, { kit } → { kit }       save if newer, returns the winning copy
 *  DELETE Bearer key         → 204            revoke the key and its kit
 */

const MAX_BODY = 64 * 1024;

async function body(req: Request): Promise<{ kit?: unknown } | null> {
  const text = await req.text();
  if (text.length > MAX_BODY) return null;
  try {
    return JSON.parse(text || "{}");
  } catch {
    return null;
  }
}

const error = (status: number, message: string) => Response.json({ error: message }, { status });

export async function POST(req: Request) {
  const data = await body(req);
  if (!data) return error(400, "Send JSON under 64 KB.");
  const { key, kit } = await createKey(data.kit);
  return Response.json({ key, kit }, { status: 201 });
}

export async function GET(req: Request) {
  const key = keyFromRequest(req);
  if (!key) return error(401, "Missing or malformed agent key.");
  const kit = await readKit(key);
  return kit ? Response.json({ kit }) : error(404, "No kit for this key. It may have been revoked.");
}

export async function PUT(req: Request) {
  const key = keyFromRequest(req);
  if (!key) return error(401, "Missing or malformed agent key.");
  const data = await body(req);
  if (!data) return error(400, "Send JSON under 64 KB.");
  const kit = await writeKit(key, data.kit);
  return kit ? Response.json({ kit }) : error(404, "No kit for this key. It may have been revoked.");
}

export async function DELETE(req: Request) {
  const key = keyFromRequest(req);
  if (!key) return error(401, "Missing or malformed agent key.");
  await revokeKey(key);
  return new Response(null, { status: 204 });
}
