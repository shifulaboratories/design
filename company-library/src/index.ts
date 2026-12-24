import { OAuthProvider } from "@cloudflare/workers-oauth-provider";
import { web } from "./web";
import { KEY_PREFIX, personById, personByKey } from "./auth";
import { Fetcher } from "./fetch-remote";
import { mcpHandler } from "./mcp";
import { getSettings, Library } from "./store";
import type { Env, Person } from "./types";

type Props = { person: string };

async function serveMcp(request: Request, env: Env, person: Person | null, mayWrite: boolean): Promise<Response> {
  const settings = await getSettings(env.DB);
  if (!settings) return new Response("This library isn't set up yet. Open it in a browser first.", { status: 503 });
  return mcpHandler({
    library: new Library(env.DB, settings, person),
    fetcher: new Fetcher((url, init) => fetch(url, init), env.OAUTH_KV),
    origin: new URL(request.url).origin,
    mayWrite,
  }).fetch(request);
}

const denied = () => new Response("This access has been turned off.", { status: 401 });

/** The sign-in part of the MCP server is bound to the address it is reached at, which is only known here. */
const providers = new Map<string, OAuthProvider<Env>>();
function provider(origin: string) {
  let p = providers.get(origin);
  if (!p) {
    p = new OAuthProvider<Env>({
      apiRoute: "/mcp",
      apiHandler: {
        async fetch(request: Request, env: Env, ctx: ExecutionContext & { props?: Props; auth?: { scope?: string[] } }) {
          // Looked up every time, so a changed role or a removed person counts straight away.
          const person = ctx.props ? await personById(env, ctx.props.person) : null;
          return person ? serveMcp(request, env, person, !!ctx.auth?.scope?.includes("write")) : denied();
        },
      } as never,
      defaultHandler: { fetch: (request: Request, env: Env, ctx: ExecutionContext) => web.fetch(request, env, ctx) } as never,
      authorizeEndpoint: "/authorize",
      tokenEndpoint: "/oauth/token",
      clientRegistrationEndpoint: "/oauth/register",
      clientIdMetadataDocumentEnabled: true,
      scopesSupported: ["read", "write"],
      resourceMetadata: { resource: `${origin}/mcp`, authorization_servers: [origin] },
      refreshTokenIdleTTL: 90 * 86_400,
      allowPrivateUseRedirectUris: true,
    });
    providers.set(origin, p);
  }
  return p;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      const key = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
      if (key?.startsWith(KEY_PREFIX)) {
        const person = await personByKey(env, key);
        return person ? serveMcp(request, env, person, true) : denied();
      }
    }
    // Reading a public library needs no sign-in.
    if (url.pathname === "/open/mcp") {
      if (request.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST" } });
      if ((await getSettings(env.DB))?.visibility !== "public") return new Response("This library is private. Connect to /mcp and sign in.", { status: 404 });
      const answer = await serveMcp(request, env, null, false);
      const res = new Response(answer.body, answer);
      res.headers.set("access-control-allow-origin", "*");
      return res;
    }
    return provider(url.origin).fetch(request, env, ctx);
  },
};
