import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { Command } from "@/components/site/copy-button";
import { HoverLink as Link } from "@/components/site/hover-link";
import { Shapeshifter } from "@/components/site/home/shapeshifter";
import { Studio } from "@/components/site/home/studio";
import { PageSchema } from "@/components/site/page-schema";
import { installCommand } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";
import { services, WORK_WITH_US_URL } from "@/lib/showcase";
import { registry } from "@/registry";

export const metadata: Metadata = pageMetadata("/");

const animated = registry.filter((entry) => entry.category === "motion");

/** Each service, next to an example of it from this library. */
const work = [
  { ...services.web, title: "Websites", image: "/thumbs/examples/agency-site.webp", href: "/examples/agency-site" },
  { ...services.crm, title: "CRMs", image: "/thumbs/examples/crm.webp", href: "/examples/crm" },
  { ...services.ops, title: "Automations", image: "/thumbs/examples/ops-dashboard.webp", href: "/examples/ops-dashboard" },
];

const get = (name: string, label: string) => (
  <Link href={`/components/${name}`} className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
    {label}
  </Link>
);

export default function Home() {
  return (
    <>
      <PageSchema path="/" />

      <Shapeshifter
        title="Your site shouldn’t sit still"
        description={`${animated.length} free React components that move, bend, splash and spin.`}
        keyboard={{ title: "It’s a keyboard", text: "A real one, so type on it. Every component here is plain code you copy, paste and keep.", link: get("keyboard-3d", "Get this keyboard") }}
        chip={{ title: "Now it’s a chip", text: "Keep scrolling and it opens up. This is what’s inside every component.", link: get("exploded-chip", "Get this chip") }}
        chart={{ title: "Now it’s a chart", text: "Give it your numbers, then turn it around.", link: get("bar-chart-3d", "Get this chart") }}
        looks={[
          {
            theme: "shifu",
            title: "Now it’s your site",
            text: "Same liquid, more parts. Everything on this page comes from the library.",
            image: "/art/lattice.webp",
            action: <Link href="/components" className={buttonVariants({ size: "lg", className: "text-sm" })}>See all {registry.length} components</Link>,
          },
          {
            theme: "cobalt",
            title: "In your colours",
            text: "Pick a theme and every part follows. One command puts a page like this in your project.",
            image: "/art/ring.webp",
            action: <Command value={installCommand(["recipe-landing-page"])} className="w-[min(24rem,88vw)] text-left" />,
          },
          {
            theme: "editorial",
            title: "In your style",
            text: "Claude Code or Cursor can put it together for you. Your business can have a library of its own, too.",
            image: "/art/orbs.webp",
            action: (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link href="/library" className={buttonVariants({ size: "lg", className: "text-sm" })}>Get one for your business</Link>
                <Link href="/docs" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>Read how</Link>
              </div>
            ),
          },
        ]}
      >
        <Link href="/components?category=motion" className={buttonVariants({ size: "lg", className: "text-sm" })}>
          Browse components
        </Link>
        <a href="#built-by-shifu" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
          What Shifu builds
        </a>
      </Shapeshifter>

      <Studio
        title="Or have us build it"
        description="We’re Shifu Labs, the studio that made all this. Our client work uses the same parts."
        work={work}
        action="Tell us what you need"
        href={WORK_WITH_US_URL}
      />
    </>
  );
}
