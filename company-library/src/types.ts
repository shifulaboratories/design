import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";

export type Env = {
  DB: D1Database;
  OAUTH_KV: KVNamespace;
  ASSETS?: Fetcher;
  OWNER_PASSWORD?: string;
  OAUTH_PROVIDER: OAuthHelpers;
};

export type Kind = "component" | "style" | "skill" | "guide";
export const KINDS: Kind[] = ["component", "style", "skill", "guide"];

export type File = { path: string; type: string; content: string };

export type ComponentData = {
  type: string;
  files: File[];
  /** npm packages. */
  npm: string[];
  /** Other components in the library that this one imports. */
  uses: string[];
  /** When an agent should pick it. */
  when?: string;
  /** A file that shows it in use. Also what the preview draws. */
  example?: string;
  cssVars?: CssVars;
  css?: Css;
};
export type CssVars = { theme?: Record<string, string>; light?: Record<string, string>; dark?: Record<string, string> };
export type Css = { [rule: string]: string | Css };
export type StyleData = { cssVars: CssVars; css?: Css; fonts?: string[]; rules?: string };
export type SkillData = { content: string; files?: { path: string; content: string }[]; when?: string };
/** `always` guides are read before every build. */
export type GuideData = { content: string; always?: boolean };
export type Data = { component: ComponentData; style: StyleData; skill: SkillData; guide: GuideData };

export type Meta<K extends Kind = Kind> = {
  name: string;
  kind: K;
  title: string;
  description: string;
  tags: string[];
  source: string | null;
  license: string | null;
  shareable: boolean;
  version: number;
  updatedAt: number;
  updatedBy: string;
  /** Lifted out of `data` so lists don't have to load it. */
  when?: string;
  always?: boolean;
  /** Code that components share, like a hook. Kept out of the way: it has nothing to show. */
  helper?: boolean;
};
export type Item<K extends Kind = Kind> = K extends Kind ? Meta<K> & { data: Data[K] } : never;
/** What a caller hands over to be saved. */
export type Draft<K extends Kind = Kind> = K extends Kind
  ? { name: string; kind: K; title: string; description: string; tags: string[]; data: Data[K]; source: string | null; license: string | null; shareable: boolean }
  : never;

export type Role = "owner" | "editor" | "member" | "viewer";
export type Person = { id: string; name: string; role: Role };

const RANK: Record<Role, number> = { viewer: 0, member: 1, editor: 2, owner: 3 };
export const can = {
  suggest: (p: Person | null) => !!p && RANK[p.role] >= RANK.member,
  edit: (p: Person | null) => !!p && RANK[p.role] >= RANK.editor,
  manage: (p: Person | null) => p?.role === "owner",
};
export const ROLES: { role: Role; can: string }[] = [
  { role: "viewer", can: "Look around and build with it." },
  { role: "member", can: "Also suggest changes, which wait for an editor." },
  { role: "editor", can: "Also add, change and remove things straight away." },
  { role: "owner", can: "Also manage people and settings." },
];

export type Settings = {
  name: string;
  /** Used in the MCP server's name and in @slug/component. */
  slug: string;
  visibility: "private" | "public";
  /** The style agents use unless they are told otherwise. */
  style: string | null;
};

/** An error whose message is meant for the person or agent who asked. */
export class Refusal extends Error {
  constructor(
    message: string,
    readonly status: 400 | 401 | 403 | 404 | 409 | 429 = 400,
  ) {
    super(message);
  }
}

export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
export const titled = (slug: string) => slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
