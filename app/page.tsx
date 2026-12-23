import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { BlackHole } from "@/components/ui/black-hole";
import { buttonVariants } from "@/components/ui/button";
import { BuiltByShifu } from "@/components/site/built-by-shifu";
import { HoverLink as Link } from "@/components/site/hover-link";
import { ChipScene, ClothScene, GlassScene, InkScene, KeyboardScene, LibraryWall, MetalScene } from "@/components/site/home/scenes";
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

/** What you are looking at, what to do with it, and where its code is. */
function Caption({ name, hint }: { name: string; hint: string }) {
  const title = registry.find((entry) => entry.name === name)?.title ?? name;
  return (
    <div className="flex items-baseline justify-between gap-6 text-sm">
      <p>
        {title} <span className="text-muted">{hint}</span>
      </p>
      <Link
        href={`/components/${name}`}
        aria-label={`Get the code for ${title}`}
        className="group flex shrink-0 items-center gap-1.5 font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        Get the code
        <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
      </Link>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <PageSchema path="/" />

      {/* Runs up behind the site header, so the first screen is all scene. */}
      <BlackHole center={[0.5, 0.4]} distance={0.86} className="-mt-14 min-h-svh place-items-end rounded-none pb-10 md:pb-14 *:data-shader-text:m-0 *:data-shader-text:w-full">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 md:flex-row md:items-end md:justify-between">
          <h1 className="display max-w-4xl text-[clamp(2.75rem,7vw,6rem)]! text-balance">React components with a pull</h1>
          <div className="flex max-w-xs flex-col items-start gap-5">
            <p>{animated.length} free 3D, shader and scroll effects to copy and paste. Drag the black hole.</p>
            <Link href="/components?category=motion" className={buttonVariants({ size: "lg", className: "text-sm" })}>
              Browse components
            </Link>
          </div>
        </div>
      </BlackHole>

      <InkScene>
        <div className="mx-auto max-w-7xl">
          <Caption name="fluid-cursor" hint="Stir it. Click to drop more ink." />
        </div>
      </InkScene>

      <section aria-label="Components to play with" className="mx-auto flex max-w-7xl flex-col gap-28 px-5 py-28 md:gap-40 md:py-40">
        <div>
          <KeyboardScene />
          <Caption name="keyboard-3d" hint="Click it, then use your own." />
        </div>
        <div className="grid gap-x-6 gap-y-28 md:grid-cols-2">
          <div>
            <MetalScene />
            <Caption name="liquid-metal" hint="Bring your own logo." />
          </div>
          <div>
            <ClothScene />
            <Caption name="cloth-image" hint="Grab it and pull." />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <GlassScene />
          <Caption name="shattered-glass" hint="Click to break it." />
        </div>
      </section>

      <ChipScene />
      <div className="mx-auto max-w-7xl px-5 pt-4">
        <Caption name="exploded-chip" hint="Rename the layers to tell your own story." />
      </div>

      <section className="pt-28 md:pt-40">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-5 pb-12 md:flex-row md:items-end md:justify-between">
          <h2 className="display max-w-3xl text-5xl">Throw the library around</h2>
          <Link href="/components" className={buttonVariants({ size: "lg", variant: "outline", className: "text-sm" })}>
            See all {registry.length}
          </Link>
        </div>
        <LibraryWall items={wall} />
      </section>

      <BuiltByShifu />
    </>
  );
}
