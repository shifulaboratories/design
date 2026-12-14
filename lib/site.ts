/**
 * Site-wide links for Shifu's consulting. The library is free; these point people
 * who want help building to Shifu Labs.
 */

/**
 * Shifu's main contact address. Every "get in touch" button on the site is a
 * plain mailto to this address (no booking tool, no form).
 * PLACEHOLDER: confirm the real address with William before launch.
 */
export const CONTACT_EMAIL = "hello@shifulab.com";

/** Where every "email Shifu" button goes. */
export const CONSULT_URL = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Project enquiry from design.shifulab.com")}`;

/** Shifu's three consulting lines. Case studies, the quiz and the calculator map onto these. */
export const SERVICES = {
  website: {
    title: "Website implementation",
    blurb: "A fast, on-brand site that captures leads and is easy for your team to change.",
  },
  crm: {
    title: "CRM buildout",
    blurb: "One place for every lead, client and deal, set up around how you actually sell.",
  },
  ops: {
    title: "Biz ops automation",
    blurb: "Tools that take the repeat work out of approvals, scheduling, billing and reporting.",
  },
} as const;

export type ServiceKey = keyof typeof SERVICES;
