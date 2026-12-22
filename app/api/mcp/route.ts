import { handleRpc } from "@/lib/mcp";
import type { Kit } from "@/lib/kit";
import { keyFromRequest, readKit, touchKey, writeKit } from "@/lib/kit-server";

/**
 * MCP endpoint (Streamable HTTP, stateless, JSON responses).
 * Connect with: https://design.shifulab.com/api/mcp
 * Personalise with `Authorization: Bearer <agent key>` or `?key=<agent key>`.
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
};

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }

  const key = keyFromRequest(req);
  const hasKeyAttempt = req.headers.has("authorization") || new URL(req.url).searchParams.has("key");
  const kit = key ? await readKit(key) : null;
  if (hasKeyAttempt && !kit) {
    return json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Unknown or revoked agent key. Create a new one at /components?category=saved, or connect without a key." } },
      401,
    );
  }

  const ctx = {
    kit,
    save: key && kit ? async (next: Kit) => void (await writeKit(key, next)) : undefined,
  };
  const messages = Array.isArray(body) ? body : [body];
  const responses = (await Promise.all(messages.map((m) => handleRpc(m, ctx)))).filter((r) => r !== null);

  if (key && kit && messages.some((m) => (m as { method?: string })?.method === "tools/call")) {
    const latest = (await readKit(key)) ?? kit;
    await touchKey(key, latest);
  }

  if (!responses.length) return new Response(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? responses : responses[0]);
}

/** No server-initiated stream in stateless mode. */
export function GET() {
  return new Response("This MCP server is stateless; POST JSON-RPC messages here.", { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } });
}

export function DELETE() {
  return new Response(null, { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
