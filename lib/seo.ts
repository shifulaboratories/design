/**
 * One list of every indexable page on the site, with its title, description and
 * social card. Pages, the sitemap, the generated OG images (scripts/build-og.tsx)
 * and the JSON-LD all read from here, so they can never drift apart.
 *
 * To add a page: add it to `staticPages` (or its data source for dynamic routes),
 * then call `pageMetadata(path)` and render `<PageSchema path={path} />` in it.
 * tests/seo.test.ts fails when an app route has no entry here.
 */
import type { Metadata } from "next";
import { categories, registry } from "@/registry/index";
import { templates } from "@/registry/templates";
import { recipes } from "@/registry/recipes/index";
import { showcase } from "@/lib/showcase";
import { playbooks } from "@/content/playbooks";
import { guides } from "@/content/guides";
import { changelog } from "@/content/changelog";
import { themes } from "@/lib/themes";
import { CONTACT_EMAIL, SERVICES } from "@/lib/site";

export const SITE_URL = "https://design.shifulab.com";
export const SITE_NAME = "Shifu Design Library";
export const REPO_URL = "https://github.com/shifulaboratories/design";
export const ORG = { name: "Shifu Labs", url: "https://shifulab.com" } as const;

export type SeoKind = "page" | "component" | "template" | "recipe" | "showcase" | "playbook" | "guide" | "tool";

export type SeoPage = {
  /** Path on the site, no trailing slash ("/" for home). */
  path: string;
  /** Short title; the layout adds " · Shifu Design Library". */
  title: string;
  /** Meta description: what's on the page, in one or two sentences. */
  description: string;
  /** Small label above the title on the social card. */
  eyebrow: string;
  kind: SeoKind;
  /** Theme the card's swatch strip is drawn in. Omit for the site's own look. */
  theme?: string;
  /** Sitemap priority, 0–1. */
  priority: number;
  /** ISO date the content last changed, when we know it. */
  updated?: string;
  /** Shorter title and text for the social card, when the meta ones carry SEO padding. */
  card?: { title?: string; text?: string };
};

const roundDown = (n: number) => `${Math.floor(n / 10) * 10}+`;
const latestChange = changelog.map((e) => e.date).sort().at(-1);
const themeName = (slug?: string) => themes.find((t) => t.slug === slug)?.name;

const staticPages: SeoPage[] = [
  {
    path: "/",
    title: "Free React + Tailwind themes and components",
    description: `${themes.length} themes and ${roundDown(registry.length)} copy-paste React components for Next.js and Tailwind v4. Open source, free, and wired for AI agents over MCP.`,
    eyebrow: "Open source · MIT",
    kind: "page",
    priority: 1,
    card: { title: "Free themes and components for React + Tailwind." },
    updated: latestChange,
  },
  { path: "/components", title: "Components", description: `All ${registry.length} components in the Shifu Design Library, live in any theme: primitives, dashboards, CRM, AI agent UI, automation, biz ops and marketing sections.`, eyebrow: `${registry.length} components`, kind: "page", priority: 0.9, updated: latestChange },
  { path: "/themes", title: "Themes", description: `${themes.length} token sets that restyle every component: colours, radius, shadow, fonts and labels. Copy the CSS or install a theme with one command.`, eyebrow: `${themes.length} themes`, kind: "page", priority: 0.9 },
  { path: "/templates", title: "Starter kits", description: "Whole pages built only from library components, each in one theme. Install a CRM, client portal, ops dashboard or agency site with a single command.", eyebrow: "Starter kits", kind: "page", priority: 0.9 },
  { path: "/showcase", title: "Showcase", description: "Full example sites, a CRM, an ops dashboard and a landing page, made only from library components. Switch themes on each one.", eyebrow: "Showcase", kind: "page", priority: 0.8 },
  { path: "/recipes", title: "Recipes", description: "Whole screens composed only from library parts. One command installs the screen and every component in it.", eyebrow: "Recipes", kind: "page", priority: 0.7 },
  { path: "/docs", title: "Docs", description: "Set up the Shifu Design Library in a Next.js and Tailwind v4 project: install a theme, add components with the shadcn CLI and connect your agent.", eyebrow: "Docs", kind: "page", priority: 0.8 },
  { path: "/resources", title: "Resources", description: "Playbooks, step-by-step guides, free tools and the changelog from Shifu Labs, for teams building websites, CRMs and ops tools.", eyebrow: "Resources", kind: "page", priority: 0.6 },
  { path: "/playbooks", title: "Playbooks", description: "How Shifu Labs would build a CRM, intake, booking or ops system for a real kind of business, step by step.", eyebrow: "Playbooks", kind: "page", priority: 0.7 },
  { path: "/guides", title: "Guides", description: "Step-by-step guides to building with the Shifu Design Library and your AI agent: MCP setup, dashboards from parts and custom themes.", eyebrow: "Guides", kind: "page", priority: 0.7 },
  { path: "/tools", title: "Free tools", description: "A workflow ROI calculator and a stack audit, free from Shifu Labs. Find out what to automate and what to fix first.", eyebrow: "Free tools", kind: "page", priority: 0.7 },
  { path: "/tools/roi-calculator", title: "Workflow ROI calculator", description: "Work out how many hours and how much money automating your team's repeat tasks would save, and how fast a build would pay back.", eyebrow: "Free tool", kind: "tool", priority: 0.7 },
  { path: "/tools/stack-audit", title: "Stack audit", description: "Ten questions on your website, CRM and operations. Get a score and the three things we'd fix first.", eyebrow: "Free tool", kind: "tool", priority: 0.7 },
  { path: "/changelog", title: "Changelog", description: "Everything new in the Shifu Design Library, week by week: new components, themes, guides and tools as they ship.", eyebrow: "Changelog", kind: "page", priority: 0.6, updated: latestChange },
];

function dynamicPages(): SeoPage[] {
  const category = (slug: string) => categories.find((c) => c.slug === slug)?.title ?? slug;
  return [
    ...registry.map((e): SeoPage => ({
      path: `/components/${e.name}`,
      title: `${e.title} React component`,
      description: `${e.description} Free, copy-paste React + Tailwind component${themeName(e.theme) ? `, designed in the ${themeName(e.theme)} theme` : ""}.`,
      eyebrow: `Component · ${category(e.category)}`,
      kind: "component",
      theme: e.theme,
      card: { title: e.title, text: e.description },
      priority: 0.8,
    })),
    ...templates.map((t): SeoPage => ({
      path: `/templates/${t.slug}`,
      title: `${t.title} starter kit`,
      description: t.description,
      eyebrow: `Starter kit · ${themeName(t.theme) ?? t.theme}`,
      kind: "template",
      theme: t.theme,
      priority: 0.8,
    })),
    ...recipes.map((r): SeoPage => ({
      path: `/recipes/${r.slug}`,
      title: `${r.title} recipe`,
      description: r.description,
      eyebrow: `Recipe · ${r.components.length} parts`,
      kind: "recipe",
      theme: r.theme,
      priority: 0.6,
    })),
    ...showcase.map((x): SeoPage => ({
      path: `/showcase/${x.slug}`,
      title: `${x.title} example`,
      description: x.description,
      eyebrow: `Showcase · ${x.kind}`,
      kind: "showcase",
      theme: x.theme,
      priority: 0.6,
    })),
    ...playbooks.map((p): SeoPage => ({
      path: `/playbooks/${p.slug}`,
      title: p.title,
      description: p.summary,
      eyebrow: `Playbook · ${p.business}`,
      kind: "playbook",
      priority: 0.6,
    })),
    ...guides.map((g): SeoPage => ({
      path: `/guides/${g.slug}`,
      title: g.title,
      description: g.summary,
      eyebrow: `Guide · ${g.minutes} min · ${g.level}`,
      kind: "guide",
      priority: 0.7,
    })),
  ];
}

let cache: Map<string, SeoPage> | undefined;

/** Every indexable page, in sitemap order. */
export function seoPages(): SeoPage[] {
  return [...pageMap().values()];
}

function pageMap() {
  cache ??= new Map([...staticPages, ...dynamicPages()].map((p) => [p.path, p]));
  return cache;
}

export function getSeoPage(path: string): SeoPage {
  const page = pageMap().get(path);
  if (!page) throw new Error(`No SEO entry for ${path}. Add it to lib/seo.ts.`);
  return page;
}

/** Where the generated social card for a path is served. */
export function ogImagePath(path: string) {
  return path === "/" ? "/og/home.png" : `/og${path}.png`;
}

export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Full metadata for a page: title, description, canonical URL, Open Graph and Twitter card. */
export function pageMetadata(path: string, extra: Metadata = {}): Metadata {
  const page = getSeoPage(path);
  const fullTitle = path === "/" ? `${SITE_NAME}: ${page.title}` : `${page.title} · ${SITE_NAME}`;
  const image = { url: ogImagePath(path), ...OG_SIZE, alt: `${page.title}, ${SITE_NAME}` };
  const article = page.kind === "playbook" || page.kind === "guide";
  return {
    title: path === "/" ? { absolute: fullTitle } : page.title,
    description: page.description,
    ...extra,
    alternates: { canonical: path, ...extra.alternates },
    openGraph: {
      title: fullTitle,
      description: page.description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_GB",
      type: article ? "article" : "website",
      images: [image],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: page.description, images: [image] },
  };
}

// ---------------------------------------------------------------------------
// JSON-LD

type Thing = Record<string, unknown>;
const abs = (path: string) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`);

const organization: Thing = {
  "@type": "Organization",
  "@id": `${ORG.url}/#org`,
  name: ORG.name,
  url: ORG.url,
  logo: `${SITE_URL}/og/logo.png`,
  email: CONTACT_EMAIL,
  sameAs: ["https://github.com/shifulaboratories"],
  makesOffer: Object.values(SERVICES).map((s) => ({
    "@type": "Offer",
    itemOffered: { "@type": "Service", name: s.title, description: s.blurb, provider: { "@id": `${ORG.url}/#org` } },
  })),
};

const website: Thing = {
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: "en",
  publisher: { "@id": `${ORG.url}/#org` },
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/components?q={search_term_string}` },
    "query-input": "required name=search_term_string",
  },
};

/** Breadcrumbs from the path's own segments, named by their SEO titles. */
function breadcrumbs(path: string): Thing | undefined {
  if (path === "/") return undefined;
  const parts = path.split("/").filter(Boolean);
  const trail = [{ name: "Home", path: "/" }];
  parts.forEach((_, i) => {
    const p = `/${parts.slice(0, i + 1).join("/")}`;
    const entry = pageMap().get(p);
    if (entry) trail.push({ name: entry.title, path: p });
  });
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: abs(t.path) })),
  };
}

function mainEntity(page: SeoPage): Thing {
  const base = {
    "@id": `${abs(page.path)}#main`,
    name: page.title,
    description: page.description,
    url: abs(page.path),
    image: `${SITE_URL}${ogImagePath(page.path)}`,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    publisher: { "@id": `${ORG.url}/#org` },
    inLanguage: "en",
  };
  const code = {
    "@type": "SoftwareSourceCode",
    codeRepository: REPO_URL,
    programmingLanguage: ["TypeScript", "React"],
    runtimePlatform: "Next.js, Tailwind CSS v4",
    license: "https://opensource.org/licenses/MIT",
    isAccessibleForFree: true,
  };
  switch (page.kind) {
    case "component":
    case "template":
    case "recipe":
      return { ...base, ...code };
    case "tool":
      return {
        ...base,
        "@type": "WebApplication",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any (web browser)",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      };
    case "guide": {
      const g = guides.find((x) => `/guides/${x.slug}` === page.path);
      return { ...base, "@type": "TechArticle", headline: page.title, author: { "@id": `${ORG.url}/#org` }, timeRequired: g ? `PT${g.minutes}M` : undefined, proficiencyLevel: g?.level };
    }
    case "playbook":
      return { ...base, "@type": "Article", headline: page.title, author: { "@id": `${ORG.url}/#org` }, about: page.eyebrow.replace("Playbook · ", "") };
    case "showcase":
      return { ...base, "@type": "CreativeWork", creator: { "@id": `${ORG.url}/#org` } };
    default:
      if (page.path === "/changelog") {
        return {
          ...base,
          "@type": "Blog",
          blogPost: changelog.slice(0, 20).map((e) => ({
            "@type": "BlogPosting",
            headline: e.title,
            description: e.body,
            datePublished: e.date,
            url: `${SITE_URL}/changelog#${changelogId(e)}`,
            author: { "@id": `${ORG.url}/#org` },
          })),
        };
      }
      if (page.path === "/components") {
        return {
          ...base,
          "@type": "CollectionPage",
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: registry.length,
            itemListElement: registry.map((e, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/components/${e.name}`), name: e.title })),
          },
        };
      }
      return { ...base, "@type": page.path === "/" ? "WebPage" : "CollectionPage" };
  }
}

/** The JSON-LD graph for a page: the page itself and its breadcrumbs, plus the site and org on home. */
export function jsonLdFor(path: string): Thing {
  const page = getSeoPage(path);
  const graph = [mainEntity(page), breadcrumbs(path), ...(path === "/" ? [website, organization] : [])].filter(Boolean);
  return { "@context": "https://schema.org", "@graph": graph };
}

/** Stable anchor id for a changelog entry, used on /changelog and in the RSS feed. */
export function changelogId(e: { date: string; title: string }) {
  return `${e.date}-${e.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`.slice(0, 80);
}
