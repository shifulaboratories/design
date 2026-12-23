import type { Metadata } from "next";
import { BuildHome } from "@/components/site/home-build/build-home";
import { WORK_WITH_US_URL } from "@/lib/showcase";
import { registry } from "@/registry";

/** An alternative home page, up for comparison with the live one. Not linked or indexed. */
export const metadata: Metadata = { title: "Site builds itself", robots: { index: false, follow: false } };

/** The ones that look best as a small still picture. */
const wall = [
  "silk-gradient", "isometric-city", "voice-orb",
  "liquid-glass", "day-to-night", "holographic-card",
  "cube-switcher", "liquid-blob", "water-caustics",
].flatMap((name) => registry.find((entry) => entry.name === name) ?? []).map(({ name, title }) => ({ name, title }));

export default function Test() {
  return (
    <BuildHome
      title="Watch a site build itself"
      description={`It’s made from ${registry.length} free React components. Scroll to put it together.`}
      script="Your big idea"
      hint="Type your own. It goes on the site."
      wall={wall}
      browse={`${registry.length} components`}
      action="We’ll build yours"
      pitch="We’re Shifu Labs, the studio that made all this. Our client work uses the same parts."
      services={[
        { title: "Websites", summary: "Fast, clear and easy to edit.", image: "/thumbs/examples/agency-site.webp", href: "/examples/agency-site" },
        { title: "CRMs", summary: "Set up around how you sell.", image: "/thumbs/examples/crm.webp", href: "/examples/crm" },
        { title: "Automations", summary: "No more copy-paste and chasing.", image: "/thumbs/examples/ops-dashboard.webp", href: "/examples/ops-dashboard" },
      ]}
      contact="Tell us what you need"
      contactHref={WORK_WITH_US_URL}
    />
  );
}
