"use client";

/**
 * The live scenes on the home page. Each is a component from the library, loaded only as it nears
 * the screen, so the page opens with one scene's code and the rest arrives as you scroll.
 */
import * as React from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

const FluidCursor = dynamic(() => import("@/components/ui/fluid-cursor").then((m) => m.FluidCursor));
const TextWindow = dynamic(() => import("@/components/ui/text-window").then((m) => m.TextWindow));
const Keyboard3d = dynamic(() => import("@/components/ui/keyboard-3d").then((m) => m.Keyboard3d));
const LiquidMetal = dynamic(() => import("@/components/ui/liquid-metal").then((m) => m.LiquidMetal));
const ClothImage = dynamic(() => import("@/components/ui/cloth-image").then((m) => m.ClothImage));
const ShatteredGlass = dynamic(() => import("@/components/ui/shattered-glass").then((m) => m.ShatteredGlass));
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

/** Flies through a letter into a pool of ink you can stir. */
export function InkScene({ children }: { children: React.ReactNode }) {
  return (
    <Stage className="min-h-[300svh] motion-reduce:min-h-svh">
      <TextWindow text="Shifu" screens={3} media={<FluidCursor className="size-full rounded-none" />}>
        {children}
      </TextWindow>
    </Stage>
  );
}

export function KeyboardScene() {
  return (
    <Stage className="min-h-[21rem] md:min-h-[38rem]">
      <Keyboard3d text="Go on, type something" />
    </Stage>
  );
}

const mark = "M42 0h16v34l24-24 11 11-24 24h31v16H69l24 24-11 11-24-24v32H42V68L18 92 7 81l24-24H0V42h31L7 18 18 7l24 24z";

export function MetalScene() {
  return (
    <Stage className="grid aspect-square w-full place-items-center">
      <LiquidMetal path={mark} viewBox="0 0 100 100" label="Shifu logo in liquid metal" className="max-w-none" />
    </Stage>
  );
}

export function ClothScene() {
  return (
    <Stage className="grid aspect-square w-full place-items-center">
      <ClothImage src="/art/arches.webp" alt="Pink arches and steps against a blue sky" ratio={0.85} wind={0.6} />
    </Stage>
  );
}

export function GlassScene() {
  return (
    <Stage className="min-h-[clamp(22rem,60vw,38rem)]">
      <ShatteredGlass text={"Please\ndo touch"} />
    </Stage>
  );
}

export function ChipScene() {
  return (
    <Stage className="min-h-[320svh] motion-reduce:min-h-[min(100svh,760px)]">
      <ExplodedChip
        title="See what’s inside"
        layers={[
          { title: "Your theme", detail: "It picks up your colours" },
          { title: "The component", detail: "One file, and it’s yours to edit" },
          { title: "Small helpers", detail: "They come along when you install" },
          { title: "React and Tailwind", detail: "The stack you already use" },
          { title: "No 3D packages", detail: "Plain canvas, CSS and WebGL" },
        ]}
      />
    </Stage>
  );
}

export function LibraryWall({ items, className }: { items: { name: string; title: string }[]; className?: string }) {
  const pictures = React.useMemo(
    () => items.map(({ name, title }) => ({ src: `/thumbs/shifu/${name}.webp`, alt: title, title, href: `/components/${name}` })),
    [items],
  );
  return (
    <Stage className={cn("h-[80svh] min-h-[32rem]", className)}>
      <InfiniteCanvas label="Animated components" items={pictures} size={300} className="h-full" />
    </Stage>
  );
}
