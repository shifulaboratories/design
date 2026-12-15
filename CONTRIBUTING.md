# Contributing

Thanks for helping. Every component here is written so that a person or an agent can paste one file into any React + Tailwind v4 project and have it work. The rules below keep it that way, and CI enforces most of them.

## Setup

```bash
npm install
npm run dev
```

## Add a component

```bash
npm run new:component -- deal-card --category blocks --theme cobalt
```

This writes `components/ui/deal-card.tsx` and `registry/demos/deal-card.tsx` from `templates/component/`, registers the demo and adds a registry entry full of `TODO`s. CI fails until the TODOs are gone.

### The format

1. **One file.** `components/ui/<name>.tsx`, kebab-case, exporting `<PascalName>` (`deal-card` → `DealCard`). Extra exports (types, sub-parts, a `…ClassName()` helper) are fine.
2. **Imports.** Only `react`, `lucide-react`, `@/lib/utils` (for `cn`) and other `@/components/ui/*` files. List those other files in the entry's `registryDependencies`, and `lucide-react` in `dependencies`.
3. **JSDoc header** above the imports (after `"use client";` if it needs one):

   ~~~tsx
   /**
    * DealCard: one deal with its amount, stage, owner and days in stage.
    *
    * Use when: a CRM view needs a compact card for a single deal, on a board or in a list.
    *
    * Usage:
    * ```tsx
    * <DealCard name="Northwind renewal" amount="$48,000" stage="Proposal" owner="Ana Ruiz" days={6} />
    * ```
    */
   ~~~

4. **Registry entry** in `registry/index.ts`: `title`, `description`, `tags` (what it is and what it's for), a one-sentence `useWhen`, and `theme` if it was designed in a particular theme. The agent manifest (`/r/manifest.json`) and the MCP server read these.
5. **Data-driven props with defaults.** The demo should be the only place sample data lives.
6. **Theme tokens only** for colour, shape and type: `bg-background`, `bg-surface`, `bg-surface-2`, `text-foreground`, `text-muted`, `border-border`, `bg-primary`, `text-accent`, `text-success|warning|danger`, `rounded-ui|control|pill`, `shadow-ui`, `label`, `display`. Raw colours (hex, `bg-blue-500`) show up as warnings in the check; keep them for things like avatar palettes.
7. **Accessible by default.** Real `<button>` and `<a>` elements, visible focus, `aria-label` on icon-only controls.

Check it with:

```bash
npm run check:components
```

Components written before this rule (`scripts/component-format-baseline.json`) are exempt from the header check only. That list may only shrink: when you add a header to one, delete its name.

## Visual tests

CI screenshots every component preview in four themes (Soft, Soft Night, Cobalt, Shifu) on the PR's base branch and again on the PR, and fails if an existing component changed. New components pass on their first run.

If the change is intended (you restyled something on purpose), download the `visual-diff-report` artifact from the run, check the diffs in `report/index.html`, and add the **`visual-change`** label to the PR.

Run them locally:

```bash
npm run build && npm run visual:baseline   # record, on main
# make your change
npm run build && npm run visual            # compare
```

`VISUAL_THEMES=all` covers every theme; `VISUAL_THEMES=paper,ledger` picks some. Screenshots land in `.visual/` (git-ignored).

### Smoke tests

`npm run build && npm run smoke` loads the key routes (tests/smoke/routes.spec.ts) and fails on a non-200 status, a console or page error, a failed same-origin request, or a page that scrolls sideways on a 375px phone. It also checks the header and footer links, the registry and RSS endpoints, and the 404 page. CI runs it in the heavy job. Add a route to `PAGES` when you add a page type.

## Pages, SEO and social cards

Every indexable page has one entry in `lib/seo.ts` (title, description, card text). Components, starter kits, recipes, showcase examples, guides and playbooks get theirs from their data files automatically. A new page needs:

- an entry in `staticPages` in `lib/seo.ts`
- `export const metadata = pageMetadata("/your-path")` (or `generateMetadata` returning it)
- `<PageSchema path="/your-path" />` in the page, for JSON-LD

`npm test` fails if a route has no entry. The sitemap, `llms.txt` and the 1200×630 social cards (`npm run og`, drawn at build time into `public/og/`, so nothing image-related ships in the Worker) all read the same list.

## Before you open a PR

```bash
npm run lint && npm run typecheck && npm run check:components && npm test && npm run build
npm start & npm run a11y
```

CI runs the same, plus the visual snapshots and the accessibility check, once you mark the PR ready for review. To keep Actions minutes down, draft PRs and docs-only changes run nothing, a new push cancels the run before it, and pushes to main run only the quick checks. Add the `run-ci` label to run CI on a draft. Fill in the PR template's checklist.
