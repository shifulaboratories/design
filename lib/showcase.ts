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

/** Where "Work with Shifu" links go: the same mailto as every other contact button. */
export { CONSULT_URL as WORK_WITH_US_URL } from "@/lib/site";
