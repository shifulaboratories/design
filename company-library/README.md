# Company library

Your company's own design library: private or public, with your components, styles, design skills and guides. Your agents add to it and build from it over MCP. It runs on your own Cloudflare account, and the free plan is enough to start.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/shifulaboratories/company-library)

## Set it up

1. Press the button. Cloudflare copies this project to a repository in your GitHub account, makes the database and puts the library online.
2. When it asks for `OWNER_PASSWORD`, choose at least 12 characters and save them in your password manager.
3. Open the address Cloudflare gives you and sign in. Name the library, choose who can see it and pick a style to start from.
4. Open **Connect** and add the library to Claude, ChatGPT, Cursor, Codex or any other agent that speaks MCP.

## Use it

Copy a link, an install command or the code from a component site, and tell your agent:

> Add this one to our library: https://magicui.design/docs/components/marquee

> Make it match our style.

> Build our pricing page.

The agent fetches the component with everything it is built from. When it builds a page it reads your style, rules and skills first, then uses your components.

Links work for sites that publish a [shadcn registry](https://ui.shadcn.com/docs/directory), which most do. For the rest, paste the code. You can also add components on the website, including starter sets or all of [Shifu](https://design.shifulab.com).

## Who can do what

| Role   | Can                                                      |
| ------ | -------------------------------------------------------- |
| Viewer | Look around and build with it                            |
| Member | Also suggest changes, which wait for an editor           |
| Editor | Also add, change and remove things, and decide on suggestions |
| Owner  | Also manage people and settings                          |

An agent can do what the person who connected it can do, or less if they choose so when connecting. Every change is kept in the item's history and can be undone.

## Private or public

A private library shows nothing without signing in: not its pages, its MCP server or its install files. In a public one, anyone can look and build at `/open/mcp`, and only people you invite can change it.

Each copied component keeps its source and licence. A public library hides components whose licence isn't known, or doesn't allow sharing, until an editor has read it and says it may be shared.

## Good to know

- Live previews run each component in a sealed frame that can't reach the library. They load npm packages from esm.sh and Tailwind from jsDelivr, so those two services see which packages a component uses, but not its code.
- An owner can download everything as one file under **Settings**.
- To use your own address, add a domain to the Worker in Cloudflare. Agents then need connecting again at the new address.
- If you forget the owner's password, set a new `OWNER_PASSWORD` in the Worker's settings.
- Your copy doesn't update by itself. To get a newer version, copy this project over yours, keep your `wrangler.jsonc` and your own extensions, and push. The database updates itself when it deploys.

## Build on it

It is a small app: one Cloudflare Worker, a D1 database and no build step. Extensions add component sites, agent tools, code checks and pages without touching the rest. [CONTRIBUTING.md](CONTRIBUTING.md) shows how, and how to run it on your computer.

## Licence

MIT. Components you add keep the licences they came with.
