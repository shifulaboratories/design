# Shifu Design Library

Open-source themes and copy-paste React components from [Shifu Labs](https://shifulab.com).
Lives at **[design.shifulab.com](https://design.shifulab.com)**.

> Pick a theme. Copy a part. Ship the site.

## What's in it

- **Themes** (`lib/themes.ts`): token sets that restyle every component. Soft (the rounded, clean default), Soft Night, Porcelain and Porcelain Night (crisp, ring-lit, made for AI products), Cobalt (white cards in grey trays and one cobalt, for dashboards and the pages that sell them), Console (dense and dark, for ops tools), Ledger Pro (tabular numbers and hairline rules, for finance), Editorial (big serif type, for agency sites), Glass (frosted surfaces on a gradient, for SaaS landing pages), Field (48px targets, for mobile-first service businesses), Shifu (the shifulab.com look), Paper, Ledger and Signal.
- **Components** (`components/ui/`): single-file React components in six groups: basics and forms, app screens, data, CRM and automation, AI, and website sections.
- **Starter kits** (`registry/templates/`, listed in `registry/templates.ts`): whole pages built only from library components, each in one theme: a CRM (Cobalt), a client portal (Porcelain), an internal ops dashboard (Signal) and an agency site (Ledger). One command installs the theme, the components and the page:

  ```bash
  npx shadcn@latest add https://design.shifulab.com/r/template-crm.json
  ```

- **Registry** (`public/r/*.json`, generated): every theme and component is a [shadcn registry](https://ui.shadcn.com/docs/registry) item, so you can install by URL.

```bash
npx shadcn@latest add https://design.shifulab.com/r/theme-soft.json
npx shadcn@latest add https://design.shifulab.com/r/hero.json
```

- **CLI** (`packages/cli`, npm package `shifu-design`): the same registry without shadcn. `init` sets a theme, `add` pulls components, recipes and starter kits with their dependencies, `theme` swaps themes, `mcp` connects the MCP server to Claude Code, Cursor or VS Code. See [packages/cli/README.md](packages/cli/README.md).

```bash
npx shifu-design init --theme soft
npx shifu-design add pricing template-crm
npx shifu-design mcp
```

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript, Shiki for code highlighting. Components themselves only need React, Tailwind v4, `clsx` and `tailwind-merge` (some use `lucide-react`).

## Develop

```bash
npm install
npm run dev        # builds the registry, then starts next dev
npm run build      # builds the registry, then next build
npm test           # kit, MCP and theme contrast tests
npm run a11y       # axe + keyboard focus check on every page, every component in every theme (needs a running build; set A11Y_URL)
```

`npm run registry` runs `scripts/build-registry.ts`, which writes `public/r/` and `registry/__generated__/` (both git-ignored).

## Add a component

Every component is written so an agent (or a person) can paste one file and go: one file, imports limited to React, `lucide-react` and `cn`, a JSDoc header with a purpose line, a "Use when" line and a minimal usage example, data-driven props with defaults, and only theme token utilities for colour, shape and type. Give its registry entry `tags`, a one-sentence `useWhen`, and `theme` if it was designed in a particular theme; the agent manifest and MCP server read those.

1. Run `npm run new:component -- <name> --category app` to scaffold the component, its demo and its registry entry.
2. Build it in `components/ui/<name>.tsx`. Use only token utilities (`bg-surface`, `text-muted`, `rounded-ui`, `label`, `display`…) for colour, shape and type.
3. Replace the TODOs: the JSDoc header, `tags` and a one-sentence `useWhen` so agents can find it.
4. Check it in the four themes on its page, then run `npm run check:components`. With a build running, `npm run thumbs -- <name>` draws its gallery images and `npm run clips -- <name>` films its moving previews; commit both.
5. Hold the house standard: every interactive element gets a hover state and `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`; animations get `motion-reduce:` fallbacks; components that show data take `loading`, `error` and an empty message. `npm run a11y` must pass.

CI runs lint, types, the component format check, unit tests, the build and visual snapshot tests on every PR. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Run your own

A company can copy this repo, put its own brand on it, choose the components, add its own and keep it private. See [docs/company-library.md](docs/company-library.md).

## Add a starter kit

1. Write the page in `registry/templates/<slug>.tsx`. Import only from `@/components/ui/*`, `lucide-react` and `@/lib/utils`, with sample data inline and a JSDoc header like the others.
2. Add an entry to `registry/templates.ts` (theme, route, the components it imports, sections, `useWhen`) and to `registry/templates/index.ts`.
3. `npm test` checks the components list matches the imports.

## Add a theme

Add an entry to `themes` in `lib/themes.ts`. It appears in Docs and in the registry. The gallery and component pages offer the four in `featuredThemes`; adding one there needs `npm run thumbs` and `npm run clips`. `tests/contrast.test.ts` checks its colours meet WCAG AA, including tone and accent text on their own tinted chips.

## Your kit and the MCP server

People heart components in the gallery and find them under the Saved filter. That kit lives in `localStorage` and needs no account (`components/site/kit.tsx`).

Under Saved they can create an **agent key**. The key syncs the kit to the server (`/api/kit`) and lets an MCP client read it. The MCP endpoint is `/api/mcp` (Streamable HTTP, stateless, `lib/mcp.ts`). It works without a key; with `Authorization: Bearer <key>` (or `?key=`) results are ranked by the person's favourites and notes (`lib/kit.ts`).

```bash
claude mcp add --transport http shifu-design https://design.shifulab.com/api/mcp --header "Authorization: Bearer sdk_…"
```

Tools: `get_my_kit`, `get_starter_kit`, `search_components`, `plan_page`, `get_component`, `get_theme`, `favorite_component`. An agent-facing index is also built to `/r/manifest.json`.

Storage: on Cloudflare, kits live in the `KIT` Workers KV namespace bound in `wrangler.jsonc`. On other hosts, set `KV_REST_API_URL` and `KV_REST_API_TOKEN` (Upstash Redis or Vercel KV). With neither, kits are kept in memory, which is fine for local dev but lost on restart. Keys are stored only as SHA-256 hashes.

`npm test` covers ranking and the MCP tools.

## Deploy

design.shifulab.com runs on Cloudflare Workers (free plan) through the [OpenNext adapter](https://opennext.js.org/cloudflare). `wrangler.jsonc` holds the Worker name, the `KIT` KV binding and the custom domain; `open-next.config.ts` serves every prerendered page from static assets.

```bash
npm run preview   # build for Workers and run it locally in workerd
npm run deploy    # build and deploy (needs `wrangler login` or CLOUDFLARE_API_TOKEN)
```

Production deploys come from Cloudflare Workers Builds, connected to this repo: every push to `main` builds with `npx opennextjs-cloudflare build` and deploys with `npx opennextjs-cloudflare deploy`, on Cloudflare's build minutes rather than GitHub Actions. The free Workers plan caps the compressed Worker at 3 MB; keep big generated data (like highlighted sources) out of server imports.

An update never breaks a page someone has open. Each Cloudflare build keeps the scripts and styles of the versions replaced in the last seven days (`scripts/keep-old-files.ts`), and a page whose files aren't at its Cloudflare location yet keeps asking for them (`lib/missing-files.ts`).

Any Node host works too (`npm run build && npm start`), with Upstash for kit storage.

## License

MIT. Use the code for anything. The Shifu name and logo aren't part of that: see [NOTICE.md](NOTICE.md).
