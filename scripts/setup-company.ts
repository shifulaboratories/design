/**
 * Turns a fresh copy of this repo into a company's own library. Run it once, in the copy.
 *
 *   npm run setup:company -- --name "Acme Design" --company Acme --url https://design.acme.com
 *
 *   --public          open to everyone (the default is private)
 *   --email, --repo   contact address and repo link for the footer
 *   --theme soft      the theme the site and previews start in
 *
 * It rewrites company/settings.ts, the home page, wrangler.jsonc and README.md, empties the company's
 * lists, and takes Shifu's name and logo out of the sample content. It keeps LICENSE, which the MIT
 * licence requires. Everything it changes is a normal file, so check the diff and edit from there.
 */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { settings as current } from "../company/settings";
import { libraryThemes } from "../lib/themes";

const ROOT = join(__dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const write = (p: string, text: string) => writeFileSync(join(ROOT, p), text);
const die = (msg: string): never => {
  console.error(msg);
  process.exit(1);
};

const text = { type: "string" } as const;
const { values: v } = parseArgs({
  options: { name: text, company: text, url: text, email: text, repo: text, theme: { ...text, default: "soft" }, public: { type: "boolean" }, force: { type: "boolean" } },
});
if (!v.name || !v.company || !v.url)
  die('Usage: npm run setup:company -- --name "Acme Design" --company Acme --url https://design.acme.com [--public] [--email] [--repo] [--theme soft]');
if (current.slug !== "shifu-design" && !v.force) die(`This copy is already set up as ${current.name}. Edit company/settings.ts, or pass --force to start over.`);

const name = v.name!.trim();
const company = v.company!.trim();
const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
if (!slug) die("--name needs at least one letter or number from a to z.");
let address: URL;
try {
  address = new URL(v.url!);
} catch {
  address = die(`--url should be a full address, like https://design.acme.com, not "${v.url}".`);
}
const url = address.origin;
// Shifu's own look stays behind.
const featured = ["soft", "porcelain", "cobalt"];
if (!featured.includes(v.theme!)) die(`--theme should be one of ${featured.join(", ")}. You can add your own later in company/themes.ts.`);
if (!libraryThemes.some((t) => t.slug === v.theme)) die(`Unknown theme "${v.theme}".`);

const isPublic = !!v.public;
const description = `The React components ${company} builds with. Pick one, install it with one command, or ask your coding agent to.`;
// A plain ring with a dot. Replace it with the company's logo.
const logo = { path: "M50 0a50 50 0 1 0 0 100a50 50 0 1 0 0-100zM50 18a32 32 0 1 1 0 64a32 32 0 1 1 0-64zM50 36a14 14 0 1 0 0 28a14 14 0 1 0 0-28z", viewBox: "0 0 100 100" };
const q = (s: string) => JSON.stringify(s);

write(
  "company/settings.ts",
  `/**
 * Who this library belongs to. Everything you change to make it yours is in this folder:
 *
 *   settings.ts    name, address, logo, themes, and which components are on
 *   registry.ts    your own components (npm run new:component -- <name> --company)
 *   themes.ts      your own themes
 *   fonts.ts       fonts your themes need
 *   home/          the home page
 *
 * lib/settings.ts explains every option. docs/company-library.md covers hosting and sign-in.
 */
import type { Settings } from "../lib/settings";

export const settings: Settings = {
  name: ${q(name)},
  shortName: ${q(name)},
  slug: ${q(slug)},
  url: ${q(url)},
  // "private" changes wording and install commands. The sign-in itself is set up on your host.
  visibility: ${q(isPublic ? "public" : "private")},
  owner: { name: ${q(company)} },${v.email ? `\n  contactEmail: ${q(v.email)},` : ""}${v.repo ? `\n  repoUrl: ${q(v.repo)},` : ""}
  // A placeholder. Paste the path of your own logo, drawn as one shape.
  logo: {
    word: ${q(name)},
    path: ${q(logo.path)},
    viewBox: ${q(logo.viewBox)},
  },
  footer: ${q(`© ${new Date().getFullYear()} ${company}`)},
  description: ${q(description)},
  home: {
    title: ${q(`${company} React components`.slice(0, 60))},
    description: ${q(`{components} React components and {themes} themes for ${company}, ready to install by hand or with a coding agent.`)},
    eyebrow: "Design library",
  },
  themes: {
    site: ${q(v.theme!)},
    default: ${q(v.theme!)},
    featured: ${JSON.stringify(featured).replaceAll(",", ", ")},
    off: ["shifu"],
  },
  // Offer a few to start with, or delete this to offer all of them:
  // components: { only: ["button", "card", "input"] },
${
  isPublic
    ? ""
    : `  // What installs and agents send to get past Cloudflare Access. Each person sets the two values in their environment.
  accessHeaders: {
    "CF-Access-Client-Id": "\${CF_ACCESS_CLIENT_ID}",
    "CF-Access-Client-Secret": "\${CF_ACCESS_CLIENT_SECRET}",
  },
`
}};
`,
);

// The home page: drop Shifu's, start from the plain one.
for (const f of readdirSync(join(ROOT, "company/home"))) rmSync(join(ROOT, "company/home", f));
// Shifu's trial home pages, when there are any.
for (const dir of ["app/test", "app/test2", "components/site/home-build", "components/site/factory"]) rmSync(join(ROOT, dir), { recursive: true, force: true });
write("company/home/index.tsx", read("templates/company/home.tsx.tmpl"));

// Hosting: this company's Worker name and address, and no storage id, so Cloudflare makes a new one.
write(
  "wrangler.jsonc",
  read("wrangler.jsonc")
    .replace(/\/\/ .* on Cloudflare Workers \(free plan\)/, `// ${address.host} on Cloudflare Workers`)
    .replace(/"name": "[^"]*"/, `"name": ${q(slug)}`)
    .replace(/("binding": "KIT"), "id": "[^"]*"/, "$1")
    .replace(/"pattern": "[^"]*"/, `"pattern": ${q(address.host)}`),
);

write(
  "README.md",
  read("templates/company/README.md.tmpl").replaceAll("__NAME__", name).replaceAll("__DESCRIPTION__", description).replaceAll("__URL__", url),
);
write("package.json", read("package.json").replace(/"name": "[^"]*"/, `"name": ${q(slug)}`));

// Sample content: Shifu's logo and name.
const mark = "M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z";
const redrawn: string[] = [];
for (const dir of ["components/ui", "registry/demos"])
  for (const f of readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".tsx"))) {
    const before = read(`${dir}/${f}`);
    // Function replacements, so a "$" in the company's name is taken literally.
    const after = before
      .replaceAll(mark, () => logo.path)
      .replace(/Shifu Labs?/g, () => company.replace(/["\\<>{}]/g, ""))
      .replace(/SHIFU 400/g, "STUDIO 400")
      .replace(/Shifu logo/g, "Logo")
      .replace(/Shifu/g, () => company.replace(/["\\<>{}]/g, ""));
    if (after === before) continue;
    write(`${dir}/${f}`, after);
    // Only comments change in some of them, and those look the same.
    const code = (s: string) => s.replace(/\/\*\*[\s\S]*?\*\//g, "");
    if (code(after) !== code(before)) redrawn.push(f.replace(".tsx", ""));
  }
if (existsSync(join(ROOT, "NOTICE.md"))) rmSync(join(ROOT, "NOTICE.md"));

console.log(`${name} is set up, ${isPublic ? "public" : "private"}, for ${url}.

Next:
  1. Put your logo in company/settings.ts.
  2. npm run dev, and look around.
  3. Redraw the gallery pictures and previews that showed Shifu's logo or name. With a build running:
     npm run thumbs -- ${redrawn.join(" ")}
     npm run clips -- ${redrawn.join(" ")}
  4. ${isPublic ? "Deploy" : "Deploy, and set up sign-in BEFORE you share the address. Until then anyone who has it can read everything"}: docs/company-library.md`);
