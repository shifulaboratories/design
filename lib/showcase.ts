/**
 * Example sites on /showcase. Each one is a full page made only from
 * components/ui parts, so it doubles as proof that the library composes.
 * `components` lists the registry names used, in reading order.
 */

export type Service = "crm" | "ops" | "web";

export type ShowcaseExample = {
  slug: string;
  title: string;
  /** What kind of site it is, e.g. "CRM". */
  kind: string;
  /** The fictional business the example is dressed as. */
  brand: string;
  description: string;
  /** Theme it was designed in. Every example works in every theme. */
  theme: string;
  /** The Shifu service this example stands in for. */
  service: Service;
  /** Slug of the installable starter kit (/templates/<slug>) this example matches, if any. */
  kit?: string;
  components: string[];
};

export const services: Record<Service, { title: string; summary: string }> = {
  web: {
    title: "Website implementation",
    summary: "Marketing sites and product pages that load fast, read clearly and are easy for your team to edit.",
  },
  crm: {
    title: "CRM buildouts",
    summary: "Pipelines, contact records and follow-up rules set up around how your team actually sells.",
  },
  ops: {
    title: "Biz ops automation",
    summary: "Internal tools and automations that take the copy-paste and chasing out of everyday workflows.",
  },
};

export const showcase: ShowcaseExample[] = [
  {
    slug: "crm",
    title: "Sales CRM",
    kind: "CRM",
    brand: "Northwind Supply",
    description:
      "A deal pipeline with stage totals, a contact list, the day's follow-ups and an activity log. The view a sales lead opens first thing on Monday.",
    theme: "cobalt",
    service: "crm",
    kit: "crm",
    components: ["navbar", "metric-tile", "pipeline-board", "entity-list", "task-queue", "activity-feed", "badge"],
  },
  {
    slug: "ops-dashboard",
    title: "Ops dashboard",
    kind: "Ops dashboard",
    brand: "Fieldline Services",
    description:
      "Automation runs, a review queue for the steps that need a person, a week of results and a log of every job. Built for the team that keeps the back office moving.",
    theme: "porcelain",
    service: "ops",
    kit: "ops-dashboard",
    components: ["navbar", "stat-card", "task-rows", "approval-card", "week-timeline", "data-table", "badge", "activity-feed"],
  },
  {
    slug: "landing-page",
    title: "Landing page",
    kind: "Landing page",
    brand: "Harbor & Pine",
    description:
      "A complete marketing page for a service business: hero with a product preview, proof, features, a before-and-after table, how it works, quotes, questions and a closing call to action.",
    theme: "soft",
    service: "web",
    components: [
      "floating-nav",
      "split-hero",
      "assurance-chips",
      "logo-cloud",
      "bento-features",
      "compare-table",
      "steps",
      "testimonial-wall",
      "faq",
      "cta-banner",
      "site-footer",
    ],
  },
];

export function getExample(slug: string) {
  return showcase.find((e) => e.slug === slug);
}

/**
 * "Built by Shifu" case studies. These are placeholder slots until real,
 * client-approved write-ups exist: keep `placeholder: true` until then and
 * never invent a client name or result.
 */
export type CaseStudy = {
  service: Service;
  title: string;
  summary: string;
  /** Link to the write-up once it exists. */
  href?: string;
  /** A short result line, e.g. "Quote to close in 6 days". Only from a real engagement. */
  result?: string;
  placeholder: boolean;
};

export const caseStudies: CaseStudy[] = [
  {
    service: "web",
    title: "Case study coming soon",
    summary: "A website rebuild, from content plan to launch, and what changed in the numbers after.",
    placeholder: true,
  },
  {
    service: "crm",
    title: "Case study coming soon",
    summary: "A CRM set up from scratch: pipeline stages, records, imports and the follow-up rules around them.",
    placeholder: true,
  },
  {
    service: "ops",
    title: "Case study coming soon",
    summary: "An internal tool that replaced a weekly manual process, and the hours it gave back.",
    placeholder: true,
  },
];

/** Where "Work with Shifu" links go: the same mailto as every other contact button. */
export { CONSULT_URL as WORK_WITH_US_URL } from "@/lib/site";
