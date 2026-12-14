# Shifu Design Library

Open-source themes and copy-paste React components from [Shifu Labs](https://shifulab.com).
Lives at **[design.shifulab.com](https://design.shifulab.com)**.

> Pick a theme. Copy a part. Ship the site.

## What's in it

- **Themes** (`lib/themes.ts`): token sets that restyle every component. Soft (the rounded, clean default), Soft Night, Shifu (the shifulab.com look), Paper, Ledger and Signal.
- **Components** (`components/ui/`): 25 single-file React components in three groups: primitives, product blocks and marketing sections.
- **Registry** (`public/r/*.json`, generated): every theme and component is a [shadcn registry](https://ui.shadcn.com/docs/registry) item, so you can install by URL.

```bash
npx shadcn@latest add https://design.shifulab.com/r/theme-soft.json
npx shadcn@latest add https://design.shifulab.com/r/hero.json
```

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript, Shiki for code highlighting. Components themselves only need React, Tailwind v4, `clsx` and `tailwind-merge` (some use `lucide-react`).

## Develop

```bash
npm install
npm run dev        # builds the registry, then starts next dev
npm run build      # builds the registry, then next build
```

`npm run registry` runs `scripts/build-registry.ts`, which writes `public/r/` and `registry/__generated__/` (both git-ignored).

## Add a component

1. Write it in `components/ui/<name>.tsx`. Use only token utilities (`bg-surface`, `text-muted`, `rounded-ui`, `label`, `display`…) for colour, shape and type.
2. Add a demo at `registry/demos/<name>.tsx` and register it in `registry/demos/index.ts`.
3. Add one line to `registry/index.ts`.
4. Check it in every theme with the picker in the header.

## Add a theme

Add an entry to `themes` in `lib/themes.ts`. It appears in the picker, on `/themes` and in the registry.

## Deploy

Any Node host works; Vercel is the simplest. Import the repo, keep the default build command (`npm run build`), then add `design.shifulab.com` as a domain and point a `CNAME` record for `design` at the target Vercel gives you.

## License

MIT. Use it for anything.
