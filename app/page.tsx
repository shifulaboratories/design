import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { Command } from "@/components/site/copy-button";
import { HoverLink as Link } from "@/components/site/hover-link";
import { Opening } from "@/components/site/home/scenes";
import { Studio } from "@/components/site/home/studio";
import { Themes } from "@/components/site/home/themes";
import { PageSchema } from "@/components/site/page-schema";
import { installCommand } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";
import { services, WORK_WITH_US_URL } from "@/lib/showcase";
import { registry } from "@/registry";

export const metadata: Metadata = pageMetadata("/");

const animated = registry.filter((entry) => entry.category === "motion");

/** The wall shows the ones that look best as a still picture. */
const wall = [
  "silk-gradient", "holographic-card", "isometric-city", "day-to-night", "voice-orb", "helix-gallery",
  "contour-map", "product-spinner", "liquid-glass", "logo-3d", "portal-hero", "dither-wave",
  "xray-hero", "cube-switcher", "liquid-blob", "film-strip", "bar-chart-3d", "water-caustics",
].flatMap((name) => animated.find((entry) => entry.name === name) ?? []).map(({ name, title }) => ({ name, title }));

/** Each service, next to an example of it from this library. */
const work = [
  { ...services.web, title: "Websites", image: "/thumbs/examples/agency-site.webp", href: "/examples/agency-site" },
  { ...services.crm, title: "CRMs", image: "/thumbs/examples/crm.webp", href: "/examples/crm" },
  { ...services.ops, title: "Automations", image: "/thumbs/examples/ops-dashboard.webp", href: "/examples/ops-dashboard" },
];

export default function Home() {
  return (
    <>
      <PageSchema path="/" />

      <Opening
        title="Your site shouldn’t sit still"
        description={`${animated.length} free React components that move, bend, splash and spin.`}
        line="Copy. Paste. Done."
        detail="Every one is plain code that you keep. This keyboard too, so type on it."
        inside="Now open it up"
        dock="Put it in your site"
        glass={"Then break\nsomething"}
        wall={wall}
        keyboardLink={
          <Link href="/components/keyboard-3d" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
            Get this keyboard
          </Link>
        }
        chipLink={
          <Link href="/components/exploded-chip" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
            Get this chip
          </Link>
        }
        wallLink={
          <Link href="/components" className={buttonVariants({ size: "lg", className: "text-sm" })}>
            See all {registry.length} components
          </Link>
        }
      >
        <Link href="/components?category=motion" className={buttonVariants({ size: "lg", className: "text-sm" })}>
          Browse components
        </Link>
        <a href="#built-by-shifu" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
          What Shifu builds
        </a>
      </Opening>

      <Themes title="Make it look like you">
        <div className="flex w-full max-w-2xl flex-col items-center gap-3 text-center text-sm text-muted">
          <Command value={installCommand(["recipe-dashboard-overview"])} className="w-full text-left" />
          <p>
            One command puts this dashboard in your project.{" "}
            <Link href="/docs" className="text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              Claude Code or Cursor can run it for you.
            </Link>
          </p>
        </div>
      </Themes>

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
