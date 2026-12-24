/** What an extension can add to the library. See CONTRIBUTING.md, and src/extensions for ones that ship with it. */
import type { Hono } from "hono";
import type { z } from "zod";
import type { Finding } from "./check";
import type { McpContext } from "./mcp";
import type { Draft, Item } from "./types";

/** A component site. Any site with a shadcn registry works without this; it adds a short name and a licence. */
export type Site = {
  /** What people type before the slash: "@magicui". */
  name: string;
  /** Where its component files are, with {name} in place of the component's. */
  url: string;
  homepage: string;
  /** Only when a person has read the licence. */
  license?: string;
  /** Whether that licence lets a public library pass its components on. */
  shareable?: boolean;
};

export type Tool<S extends z.ZodObject = z.ZodObject> = {
  /** Lowercase with underscores. Must not be one the library already has. */
  name: string;
  title: string;
  /** Tells the agent when to call it and what it gets back. */
  description: string;
  input: S;
  /** "write" tools only exist for people and agents that may change the library. */
  access: "read" | "write";
  /** Answers in text. Throw a Refusal to tell the agent why it can't. */
  run: (input: z.infer<S>, ctx: McpContext) => Promise<string>;
};

export type Extension = {
  name: string;
  sites?: Site[];
  tools?: Tool[];
  /** Looks at code for check_code. `line` counts from 1. */
  check?: (code: string, style: Item<"style"> | null) => Finding[];
  /** Changes or refuses what is about to be saved, whoever is saving it. */
  beforeSave?: (drafts: Draft[]) => Draft[] | Promise<Draft[]>;
  /** Pages and addresses under /x/<name>/. They sit behind the library's own sign-in. */
  routes?: Hono<any>;
};

/** Checks a tool's types where it is written. */
export const defineTool = <S extends z.ZodObject>(tool: Tool<S>) => tool as unknown as Tool;
