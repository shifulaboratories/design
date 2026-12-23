"use client";

/**
 * The live scenes on the home page, each one a component from the library. The page opens on the keyboard;
 * the chip and the wall load as they come near the screen.
 */
import * as React from "react";
import dynamic from "next/dynamic";
import { buttonVariants } from "@/components/ui/button";
import { Keyboard3d } from "@/components/ui/keyboard-3d";
import { HoverLink as Link } from "@/components/site/hover-link";
import { phase, useScrollProgress } from "@/lib/motion";
import { cn } from "@/lib/utils";

const ExplodedChip = dynamic(() => import("@/components/ui/exploded-chip").then((m) => m.ExplodedChip));
const InfiniteCanvas = dynamic(() => import("@/components/ui/infinite-canvas").then((m) => m.InfiniteCanvas));

/** Holds a scene's space until it is about a screen away, then loads and keeps it. */
function Stage({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    if (near || !ref.current) return;
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "900px 0px" });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, [near]);
  return (
    <div ref={ref} className={className}>
      {near && children}
    </div>
  );
}

/**
 * The keyboard, then the chip inside it. Scrolling flies the camera into the keys, and the chip rises
 * out of the dark as they pass. `--p` is how far that dive has got.
 */
export function Opening({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  const root = React.useRef<HTMLDivElement>(null);
  const dive = React.useRef<HTMLDivElement>(null);
  useScrollProgress(dive, (p) => root.current?.style.setProperty("--p", p.toFixed(4)), "contain", { speed: 14, rest: 0 });
  return (
    <div ref={root} style={{ "--p": 0 } as React.CSSProperties}>
      {/* Runs up behind the site header, so the first screen is all scene. */}
      <div ref={dive} className="-mt-14 h-[200svh] motion-reduce:h-auto">
        <div
          // Tabbing back up here lands on something that has faded out, so return to where it shows.
          onFocus={() => Number(root.current?.style.getPropertyValue("--p")) > 0.25 && window.scrollTo(0, 0)}
          className="sticky top-0 h-svh overflow-clip motion-reduce:static"
        >
          <div
            style={{ opacity: `calc(1 - ${phase(0.28, 0.64)})`, transform: "scale(calc(1 + var(--p) * var(--p) * 3.2))" }}
            className="flex h-full origin-[50%_62%] flex-col items-center justify-center gap-2 pt-14"
          >
            {/* The keyboard takes the height that is left, so the buttons stay on the first screen. */}
            <Keyboard3d
              as="h1"
              text={title}
              description={description}
              className="[&_[role=group]]:h-[clamp(11rem,min(46vw,100svh-21rem),38rem)] max-sm:[&_[role=group]]:h-68 [&_h1]:text-[clamp(2.5rem,min(7vw,12svh),5.5rem)]!"
            />
            <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 px-5">{children}</div>
          </div>
        </div>
      </div>
      <div
        style={{ opacity: phase(0.58, 0.92) }}
        className="pointer-events-none relative -mt-[100svh] motion-reduce:pointer-events-auto motion-reduce:mt-0 motion-reduce:opacity-100! *:pointer-events-auto"
      >
        <Stage className="min-h-[320svh] motion-reduce:min-h-[min(100svh,760px)]">
          <ExplodedChip
            title="See what’s inside"
            className="bg-transparent"
            layers={[
              { title: "Your theme", detail: "It picks up your colours" },
              { title: "The component", detail: "One file, and it’s yours to edit" },
              { title: "Small helpers", detail: "They come along when you install" },
              { title: "React and Tailwind", detail: "The stack you already use" },
              { title: "No 3D packages", detail: "Plain canvas, CSS and WebGL" },
            ]}
          />
        </Stage>
        <div className="absolute inset-x-0 bottom-2 flex justify-center">
          <Link href="/components/exploded-chip" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
            Get this chip
          </Link>
        </div>
      </div>
    </div>
  );
}

export function LibraryWall({ items, className }: { items: { name: string; title: string }[]; className?: string }) {
  const pictures = React.useMemo(
    () => items.map(({ name, title }) => ({ src: `/thumbs/shifu/${name}.webp`, alt: title, title, href: `/components/${name}` })),
    [items],
  );
  return (
    <Stage className={cn("h-svh min-h-[32rem]", className)}>
      {/* Fades out at the top and bottom, so the wall has no edge. */}
      <InfiniteCanvas
        label="Animated components"
        items={pictures}
        size={300}
        className="h-full mask-[linear-gradient(transparent,black_18%,black_80%,transparent)]"
      />
    </Stage>
  );
}
