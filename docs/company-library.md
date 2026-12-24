# Run your own company library

Make a copy of this repo, put your brand on it and host it yourself. Your team and their coding agents then pick, install and add components from your library. You can keep it private.

## Set it up

1. Make a **new repo from a copy** of this one, not a fork. A fork of a public repo can't be made private.
2. In the copy, run:

   ```bash
   npm install
   npm run setup:company -- --name "Acme Design" --company Acme --url https://design.acme.com
   ```

   It's private unless you add `--public`. This fills in `company/settings.ts`, gives you a plain home page, and takes Shifu's name and logo out.
3. Put your logo in `company/settings.ts` and run `npm run dev`.

Keep the `LICENSE` file. The MIT licence asks for that, and nothing on the site shows it.

## What is yours

Everything you change lives in `company/`. Leave the rest alone where you can, so newer versions of the shared code are easy to bring in.

| File | What it holds |
| --- | --- |
| `settings.ts` | Name, address, logo, themes, and which components are on |
| `registry.ts`, `components/`, `demos/` | Your own components |
| `themes.ts`, `fonts.ts` | Your own themes and their fonts |
| `home/` | The home page |

## Choose components

List the ones you want in `company/settings.ts`, or list the ones you don't:

```ts
components: { only: ["button", "card", "input", "dialog"] },
components: { off: ["black-hole", "keyboard-3d"] },
```

Turning one off removes it from the site, the installs and what agents can see. Example pages that use it go too. If something else needs it, the build stops and tells you what.

## Add a component

Ask your agent, or run:

```bash
npm run new:component -- deal-card --company
```

Fill in the file it makes, then run `npm run check:components`. With a build running, `npm run thumbs -- deal-card` draws its gallery pictures and `npm run clips -- deal-card` films its moving previews (this one needs ffmpeg). Open a pull request, and it goes live when it merges.

## Host it on Cloudflare

Connect the repo to Cloudflare Workers Builds, with `npx opennextjs-cloudflare build` to build and `npx opennextjs-cloudflare deploy` to deploy. The address in `wrangler.jsonc` must be on your Cloudflare account.

## Keep it private

There are two locks. You need both.

1. **The code:** make the GitHub repo private.
2. **The site:** in Cloudflare, put the Worker's address behind [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/), and allow your email domain or named people. Cover the `workers.dev` address too, or turn it off.

`visibility: "private"` in the settings is **not a lock**. It hides the site from search engines and makes installs work behind the sign-in. Turn on Access before you share the address, then open the site in a private window to check it asks you to sign in.

Installs and agents can't fill in a sign-in page. Make a [service token](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) in Cloudflare, add a Service Auth rule for it, and give people the two values to set as `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET`. Your library's Docs page shows the rest.
