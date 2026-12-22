# shifu-design

Add components, themes and starter kits from the [Shifu Design Library](https://design.shifulab.com) to any React + Tailwind CSS v4 project, and connect the library's MCP server to your coding agent in one command.

No account, no dependencies, free and MIT licensed.

```bash
npx shifu-design init --theme soft     # theme in your stylesheet, cn() helper, shifu.json
npx shifu-design add pricing stat-card # components plus everything they import
npx shifu-design add template-crm      # a whole starter page at app/crm/page.tsx
npx shifu-design mcp                   # MCP server for Claude Code (and Cursor/VS Code if present)
```

## Commands

| Command | What it does |
| --- | --- |
| `init` | Writes `shifu.json`, puts the theme's tokens in your global stylesheet between `shifu-design theme` markers, adds `lib/utils.ts` and installs `clsx` + `tailwind-merge`. |
| `add <name...>` | Adds components (`button`), recipes (`recipe-<slug>`) or starter kits (`template-<slug>`, or just the slug). Follows each item's registry dependencies, rewrites the `@/` import alias if yours differs, installs missing npm packages with your package manager. Runs `init` first if needed. |
| `list [query]` | Every component by category, plus starter kits, recipes and themes. Filter by text or category: `list crm`, `list chart`. `--json` for scripts and agents. |
| `info <name>` | What an item is for, when to use it, its tags, the parts it uses and the files it writes. |
| `theme [name]` | No name: shows the current theme and the options. With a name: swaps the theme block in place. |
| `mcp` | Adds the `shifu-design` MCP server (`https://design.shifulab.com/api/mcp`) to `.mcp.json` (Claude Code), and `.cursor/mcp.json` / `.vscode/mcp.json` when those folders exist. Pick clients with `--client cursor,vscode,windsurf` or `--client all`. Other servers in those files are kept. |

### Options

- `--theme <name>`: theme for `init` and `add`.
- `--overwrite`: replace files that exist with different content. Without it, your edited files are left alone and listed as skipped.
- `--dry-run`: show what would change without writing.
- `--no-install`: print the package install command instead of running it.
- `--key` (for `mcp`): send your [agent key](https://design.shifulab.com/components?category=saved) so the MCP server ranks results by your favourites. The config refers to `$SHIFU_DESIGN_KEY`, so the key itself never lands in a committed file.
- `--registry <url|dir>`: another registry, for example a local build's `public/r` folder.
- `--cwd <dir>`: run in another directory.

## shifu.json

```json
{
  "theme": "soft",
  "css": "app/globals.css",
  "root": ".",
  "alias": "@/"
}
```

`root` is where registry paths (`components/ui/…`, `lib/…`, `app/…`) are placed: `src` for a `src/` layout. `alias` is your TypeScript path alias for that root. `init` detects all of this, including `components.json` from shadcn.

## Works with shadcn too

Every item is a standard shadcn registry item, so `npx shadcn@latest add https://design.shifulab.com/r/<name>.json` keeps working. This CLI exists for projects that don't use shadcn, and adds themes as swappable blocks, starter kits and MCP setup.

## Develop

The CLI is plain Node (18.17+) with no dependencies. From the repo root:

```bash
npm run registry                                              # build public/r
node packages/cli/bin/shifu-design.mjs list --registry public/r
npx tsx --test tests/cli.test.ts                              # runs in npm test
```

## Release

```bash
cd packages/cli
npm version patch      # or minor
npm publish --access public
```
