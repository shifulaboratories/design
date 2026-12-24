# Contributing

Thanks for helping. Every component here is written so that a person or an agent can paste one file into any React + Tailwind v4 project and have it work. The rules below keep it that way, and CI enforces most of them.

## Setup

```bash
npm install
npm run dev
```

## Add a component

```bash
npm run new:component -- deal-card --category app --theme cobalt
```

This writes `components/ui/deal-card.tsx` and `registry/demos/deal-card.tsx` from `templates/component/`, registers the demo and adds a registry entry full of `TODO`s. CI fails until the TODOs are gone.

### The format

1. **One file.** `components/ui/<name>.tsx`, kebab-case, exporting `<PascalName>` (`deal-card` → `DealCard`). Extra exports (types, sub-parts, a `…ClassName()` helper) are fine.
2. **Imports.** Only `react`, `lucide-react`, `@/lib/utils` (for `cn`), the shared helpers in `registry/libs.ts` and other `@/components/ui/*` files. List those other files in the entry's `registryDependencies`, and `lucide-react` in `dependencies`.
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
8. **Responsive to its box, not the window.** See below.

### Responsive components

People drop these into sidebars, grid columns and full pages, so a component adapts to the space it is given.

- **Container queries.** Put `@container` on the root and use `@md:`, `@2xl:` and so on inside. `sm:` and `md:` are not allowed (`npm test` checks). An element can't query itself, so the `@container` goes one level above what changes.
- **Break where the content breaks.** Pick the width at which the layout stops fitting, not a device size. For a row of equal cards you often need no breakpoint: `grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]`.
- **Fluid type and spacing.** Use the tokens in `lib/fluid.ts` for headings, section padding and large gaps: `text-(length:--type-title)`, `py-(--space-section)`, `p-(--space-panel)`. Body text stays 14 to 16px.
- **Expect long text.** Give flex children `min-w-0`, let rows wrap, keep badges and dates on one line with `whitespace-nowrap`, and put wide tables in a scroller.

Then look for bugs with a build running:

```bash
npm run responsive -- deal-card --shots   # one component, with pictures in .visual/responsive
npm run responsive                        # everything
```

It loads each demo in boxes from 280px to 1440px, on 320px and 390px phones, with menus open, with text at 150% and with text 40% longer. It reports text that is cut off, overlapping, squeezed, tiny or outside its box, badges split over two lines, sideways scrolling and tap targets that are too small. The top of `scripts/responsive.ts` lists every rule and how to mark something as deliberate.

### Tags and moving previews

Start `tags` with the filter tags from `lib/tags.ts`: one or two for what it is, one or two for how it moves (required in the `motion` category) and up to three for its look. Then add the words people would search for.

Gallery cards show a still image, then a few silent seconds of the component in use. Draw and commit both against a running build:

```bash
npm run build && npm start &
npm run thumbs -- <name>
npm run clips -- <name>     # needs ffmpeg
```

A clip follows the tags: `scroll` scrolls the demo, `drag` drags across it, `cursor` and `hover` glide a pointer over it. If that misses the best moment, script it in `registry/previews/<name>.json`:

```json
{ "seconds": 4, "steps": [
  { "at": 0.7, "click": "button:has-text(\"Next\")" },
  { "at": 1.5, "drag": [[0.3, 0.5], [0.7, 0.5]], "for": 1 },
  { "at": 3, "move": [0.5, 1.1], "for": 0.5 }
] }
```

Steps are `move`, `click` (with `for`, press and hold), `drag`, `type`, `press` and `scroll`. Times are in seconds. A target is a Playwright selector or a point given as fractions of the frame. `{ "still": true }` skips the clip for something that never moves.

### Motion components

Animated components go in the `motion` category. Scaffold them under their group's comment, so parallel branches don't conflict:

```bash
npm run new:component -- text-scramble --category motion --group "text and numbers"
```

- **Use `lib/motion.ts`** for reduced motion, in-view checks, frame loops, pointer, scroll and drag. Its loops stop off screen, when nothing moves and with reduced motion.
- **No animation or 3D packages.** CSS 3D transforms, canvas and plain WebGL only.
- **Design the still version.** With reduced motion everything must be readable and look finished. Thumbnails and visual tests use it too.
- **Write per-frame values to `style` or a canvas through a ref**, not to React state. Animate `transform` and `opacity`.
- **Everything works without a mouse.** Hover effects are extra; anything that reveals content needs a real button and keys.
- **Anything that moves by itself for over five seconds** needs a pause: a button, or stopping on hover and focus.
- **Scroll effects** use `useScrollScene`, which sets `--p` from 0 to 1. Size pinned parts with `var(--scroll-view,100svh)`. Their demos need their own scroll area with `[--scroll-view:600px]` and `data-thumb-scroll="0.4"`, the point where the thumbnail is drawn; copy `registry/demos/curtain-reveal.tsx`.
- **Thumbnails of things you click** can be drawn mid-effect: add `"poster": { "click": [0.4, 0.5], "after": 2 }` to `registry/previews/<name>.json`. The still is taken that many seconds after the click, with motion on.
- **Keyframes** go in `<style href="sd-<name>" precedence="default">` inside the component, with names starting `sd-`.
- A parent with `overflow: hidden`, `filter` or `opacity` below 1 flattens `transform-style: preserve-3d`. Clip on an inner layer instead.

Check it with:

```bash
npm run check:components
```

Components written before this rule (`scripts/component-format-baseline.json`) are exempt from the header check only. That list may only shrink: when you add a header to one, delete its name.

## Visual tests

CI screenshots the previews your PR can affect (see [What CI checks](#what-ci-checks)) in four themes (Soft, Soft Night, Cobalt, Shifu) on the PR's base branch and again on the PR, and fails if an existing component changed. New components pass on their first run.

If the change is intended (you restyled something on purpose), download the `visual-diff-report-<group>` artifact from the run, check the diffs in `report/index.html`, and add the **`visual-change`** label to the PR.

Run them locally:

```bash
npm run build && npm run visual:baseline   # record, on main
# make your change
npm run build && npm run visual            # compare
```

`VISUAL_THEMES=all` covers every theme; `VISUAL_THEMES=paper,ledger` picks some. `COMPONENTS=button,card` checks only those components. Screenshots land in `.visual/` (git-ignored).

### Smoke tests

`npm run build && npm run smoke` loads the key routes (tests/smoke/routes.spec.ts) and fails on a non-200 status, a console or page error, a failed same-origin request, or a page that scrolls sideways on a 375px phone. It also checks the header and footer links, the registry and RSS endpoints, and the 404 page. CI runs it on every ready PR. Add a route to `PAGES` when you add a page type.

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
npm run responsive
```

`COMPONENTS=button,card` in front of either of the last two checks only those components.

### What CI checks

CI runs the same, plus the visual snapshots, once you mark the PR ready for review. `scripts/affected.ts` follows imports to find the components your change can affect, and only those are opened in a browser, split over up to eight runners. A change to themes, global styles, packages or the checks themselves runs all of them. The site's own pages are always checked. `node scripts/affected.ts origin/main` lists what your branch would run.

Draft PRs and docs-only changes run nothing, a new push cancels the run before it, and pushes to main run only the quick checks. Add the `run-ci` label to run CI on a draft. Fill in the PR template's checklist.
