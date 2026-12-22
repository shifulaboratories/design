/**
 * What Shifu does for clients, for the "Built by Shifu" section.
 */

export type Service = "crm" | "ops" | "web";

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

/** The example on /examples that stands in for each service. */
export const serviceExample: Record<Service, { slug: string; title: string }> = {
  web: { slug: "agency-site", title: "agency site" },
  crm: { slug: "crm", title: "CRM" },
  ops: { slug: "ops-dashboard", title: "ops dashboard" },
};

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
