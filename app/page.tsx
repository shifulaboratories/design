import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { BuiltByShifu } from "@/components/site/built-by-shifu";
import { HoverLink as Link } from "@/components/site/hover-link";
import { LibraryWall, Opening } from "@/components/site/home/scenes";
import { PageSchema } from "@/components/site/page-schema";
import { pageMetadata } from "@/lib/seo";
import { registry } from "@/registry";

export const metadata: Metadata = pageMetadata("/");

const animated = registry.filter((entry) => entry.category === "motion");

/** The wall shows the ones that look best as a still picture. */
const wall = [
  "silk-gradient", "holographic-card", "isometric-city", "day-to-night", "voice-orb", "helix-gallery",
  "contour-map", "product-spinner", "liquid-glass", "logo-3d", "portal-hero", "dither-wave",
  "xray-hero", "cube-switcher", "liquid-blob", "film-strip", "bar-chart-3d", "water-caustics",
].flatMap((name) => animated.find((entry) => entry.name === name) ?? []).map(({ name, title }) => ({ name, title }));

export default function Home() {
  return (
    <>
      <PageSchema path="/" />

      <Opening title="Make your site move" description={`${animated.length} free 3D and animated React components to copy and paste.`}>
        <Link href="/components?category=motion" className={buttonVariants({ size: "lg", className: "text-sm" })}>
          Browse components
        </Link>
        <Link href="/components/keyboard-3d" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
          Get this keyboard
        </Link>
      </Opening>

      <section className="relative flex flex-col items-center gap-6 pt-20 text-center md:pt-28">
        <h2 className="display px-5 text-[clamp(2.5rem,7vw,5.5rem)]! text-balance">Throw the library around</h2>
        <Link href="/components" className={buttonVariants({ size: "lg", className: "relative z-10 text-sm" })}>
          See all {registry.length}
        </Link>
        <LibraryWall items={wall} className="-mt-10 w-full text-left" />
      </section>

      <BuiltByShifu />
    </>
  );
}
