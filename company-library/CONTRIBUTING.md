# Contributing

## Run it

You need Node 22 or newer.

```bash
npm install
echo 'OWNER_PASSWORD=a long enough password' > .dev.vars
npm run dev
```

Open the address it prints and sign in with that password. Everything stays on your computer. To connect an agent to it:

```bash
claude mcp add --transport http library http://localhost:8787/mcp
```

Before you send a pull request:

```bash
npm run typecheck && npm test
```

The tests run the real library in Cloudflare's local runtime, with other sites replaced by the pages in `tests/helpers.ts`, so they need no network or account.

## Write an extension

An extension is one file in `src/extensions/`, added to the list in `src/extensions/index.ts`. It can hold any of these (`src/extend.ts` has the details):

| Part         | Adds                                                              |
| ------------ | ----------------------------------------------------------------- |
| `sites`      | A component site's short name and its licence                     |
| `tools`      | Tools for agents                                                  |
| `check`      | Findings in `check_code`, the review agents run on what they write |
| `beforeSave` | A rule for everything that is saved: change it, or refuse it      |
| `routes`     | Pages and addresses under `/x/<name>/`, behind the library's sign-in |

This one gives agents a tool that counts what the library holds:

```ts
import { z } from "zod";
import { defineTool, type Extension } from "../extend";

export const counts: Extension = {
  name: "counts",
  tools: [
    defineTool({
      name: "count_items",
      title: "Count items",
      description: "How many items of each kind the library holds.",
      input: z.object({}),
      access: "read",
      async run(_, { library }) {
        const all = await library.list();
        return ["component", "style", "skill", "guide"].map((kind) => `${kind}: ${all.filter((i) => i.kind === kind).length}`).join("\n");
      },
    }),
  ],
};
```

`src/extensions/sites.ts` and `src/extensions/accessibility.ts` ship with the library and work the same way.

Extensions run with the library's full access, so read one before you switch it on.

## Find your way around

| File                  | Holds                                                       |
| --------------------- | ----------------------------------------------------------- |
| `src/index.ts`        | Where requests come in, and sign-in for agents              |
| `src/mcp.ts`          | The agent's tools                                           |
| `src/web.tsx`, `src/pages.tsx` | The website and the shadcn registry                |
| `src/store.ts`        | The database: items, history, suggestions                   |
| `src/auth.ts`         | People, invitations, sessions and access keys               |
| `src/fetch-remote.ts` | Turning links and commands into components                  |
| `src/shape.ts`        | Tidying what came in, so everything shares one set of names |
| `public/frame.js`     | Drawing live previews, sealed off from the library          |

## Rules worth knowing

- What a person may do is decided in `src/store.ts` and `src/auth.ts`, on every request. Never rely on a page hiding a button.
- Visitors to a public library must never see an item that isn't cleared for sharing. Reads go through `Library`, which takes care of it.
- Mark a licence as shareable only after reading it.
- Change the database by adding a file to `migrations/`. Never edit one that has been released.
- Cloudflare's free plan allows about 50 requests to other sites and 50 database queries each time the library is called.
- Write for people who don't code. Say what happened and what to do next.
