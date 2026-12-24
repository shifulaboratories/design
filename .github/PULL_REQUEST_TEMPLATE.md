## What this adds or changes

<!-- One or two sentences. Name the components or themes touched. -->

## New or changed components

<!-- One line each: name, category, theme it was designed in (if any). Delete if none. -->

## Component format checklist

New components must pass `npm run check:components`, which CI runs. It checks most of this list; the rest is on you.

- [ ] Scaffolded with `npm run new:component -- <name>` (or follows the same layout)
- [ ] One file in `components/ui/<name>.tsx`, exporting `<PascalName>`
- [ ] Imports only `react`, `lucide-react`, `@/lib/utils` and other `components/ui` files (listed in `registryDependencies`)
- [ ] JSDoc header above the imports: a purpose line, `Use when:` and a `Usage:` example
- [ ] Registry entry has `tags`, a one-sentence `useWhen`, and `theme` if it was designed in one
- [ ] Data-driven props with sensible defaults; no copy hard-coded that a user would need to change
- [ ] Colour, shape and type use theme tokens only (`bg-surface`, `text-muted`, `rounded-ui`, `label`, `display`…)
- [ ] Demo in `registry/demos/<name>.tsx`, registered in `registry/demos/index.ts`
- [ ] Checked in every theme with the header picker, light and dark
- [ ] Sized by its container (`@container`, `@md:`, fluid tokens), and `npm run responsive -- <name>` is clean
- [ ] Keyboard and screen reader basics: real buttons and links, visible focus, labels on icon-only controls

## Visual snapshots

- [ ] CI's visual job is green, **or** the diffs are intended and this PR has the `visual-change` label

## Checks

`npm run lint`, `npm run typecheck`, `npm run check:components`, `npm test`, `npm run build`
