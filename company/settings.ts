/**
 * Who this library belongs to. Everything a company changes to make it theirs is in this folder:
 *
 *   settings.ts    name, address, logo, themes, and which components are on
 *   registry.ts    your own components (npm run new:component -- <name> --company)
 *   themes.ts      your own themes
 *   fonts.ts       fonts your themes need
 *   home/          the home page
 *
 * Starting a copy? Run `npm run setup:company` and read docs/company-library.md.
 */
import type { Settings } from "../lib/settings";

export const settings: Settings = {
  name: "Shifu Design Library",
  shortName: "Shifu Design",
  slug: "shifu-design",
  url: "https://design.shifulab.com",
  visibility: "public",
  owner: { name: "Shifu Labs", url: "https://shifulab.com" },
  contactEmail: "william@bywilliaml.com",
  repoUrl: "https://github.com/shifulaboratories/design",
  logo: {
    word: "SHIFU",
    suffix: "Design Library",
    path: "M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z",
    viewBox: "0 0 100 100",
  },
  footer: "Free and open source. © 2026 Shifu Labs",
  description: "Open-source themes and copy-paste React components from Shifu Labs. Pick a theme, copy a part, ship the site.",
  home: {
    title: "Free animated and 3D React components",
    description:
      "{themes} themes and {components} copy-paste React components for Next.js and Tailwind v4, from dashboards to 3D scenes and shaders. Open source, free, and wired for AI agents over MCP.",
    eyebrow: "Open source · MIT",
    cardTitle: "Free React components, 3D and motion included.",
  },
  services: [
    { title: "Website implementation", blurb: "A fast, on-brand site that captures leads and is easy for your team to change." },
    { title: "CRM buildout", blurb: "One place for every lead, client and deal, set up around how you actually sell." },
    { title: "Biz ops automation", blurb: "Tools that take the repeat work out of approvals, scheduling, billing and reporting." },
  ],
  themes: {
    site: "shifu",
    default: "soft",
    featured: ["soft", "porcelain", "cobalt", "shifu"],
  },
};
