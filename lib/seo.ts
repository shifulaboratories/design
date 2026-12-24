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
import { examples } from "@/lib/examples";
import { resourceCount } from "@/lib/resources";
import { themes } from "@/lib/themes";
import { CONTACT_EMAIL, SERVICES } from "@/lib/site";

export const SITE_URL = "https://design.shifulab.com";
export const SITE_NAME = "Shifu Design Library";
export const REPO_URL = "https://github.com/shifulaboratories/shifu-design";
export const ORG = { name: "Shifu Labs", url: "https://shifulab.com" } as const;

export type SeoKind = "page" | "component" | "example";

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
const themeName = (slug?: string) => themes.find((t) => t.slug === slug)?.name;

const staticPages: SeoPage[] = [
  {
    path: "/",
    title: "Free animated and 3D React components",
    description: `${themes.length} themes and ${roundDown(registry.length)} copy-paste React components for Next.js and Tailwind v4, from dashboards to 3D scenes and shaders. Open source, free, and wired for AI agents over MCP.`,
    eyebrow: "Open source · MIT",
    kind: "page",
    priority: 1,
    card: { title: "Free React components, 3D and motion included." },
  },
  { path: "/components", title: "Components", description: `All ${registry.length} components in the Shifu Design Library, live in any theme: primitives, dashboards, CRM, AI agent UI, automation, biz ops and marketing sections.`, eyebrow: `${registry.length} components`, kind: "page", priority: 0.9 },
  { path: "/examples", title: "Examples", description: "Whole pages and screens built only from library components: a CRM, a client portal, an ops dashboard, an agency site and more. Each installs with one command.", eyebrow: "Examples", kind: "page", priority: 0.9 },
  { path: "/docs", title: "Docs", description: "Set up the Shifu Design Library in a Next.js and Tailwind v4 project: install a theme, add components with the shadcn CLI and connect your agent.", eyebrow: "Docs", kind: "page", priority: 0.8 },
  { path: "/resources", title: "Design resources", description: `${resourceCount} design guides and essays worth reading, from Apple, Google, Vercel, Stripe, Linear and others, with a short note on why each one matters.`, eyebrow: "Resources", kind: "page", priority: 0.7 },
  { path: "/library", title: "Design Library for your business", description: "An open-source design library for your business, in your own GitHub repository. Agents add components from any site and build pages in your style. Free, private or public, nothing to host.", eyebrow: "Open source · MIT", kind: "page", priority: 0.9, card: { title: "Your business’s own design library.", text: "In your own GitHub. Agents add to it and build from it." } },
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
    ...examples.map((x): SeoPage => ({
      path: `/examples/${x.slug}`,
      title: `${x.title} example`,
      description: x.description,
      eyebrow: `Example · ${themeName(x.theme) ?? x.theme}`,
      kind: "example",
      theme: x.theme,
      priority: 0.8,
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
      type: "website",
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
    case "example":
      return { ...base, ...code };
    default:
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
