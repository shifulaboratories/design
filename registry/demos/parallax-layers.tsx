import { ArrowDown } from "lucide-react";
import { ParallaxLayers } from "@/components/ui/parallax-layers";

/** A ridge line across the full width, filled down to the bottom. Tint 0 is the sky, 100 the accent. */
function Ridge({ d, tint }: { d: string; tint: number }) {
  return (
    <svg
      viewBox="0 0 1200 600"
      preserveAspectRatio="none"
      aria-hidden
      className="absolute inset-x-0 top-0 h-[150%] w-full"
      style={{ fill: `color-mix(in oklab, var(--accent) ${tint}%, var(--surface-2))` }}
    >
      <path d={`${d} V600 H0 Z`} />
    </svg>
  );
}

export default function ParallaxLayersDemo() {
  return (
    // A 600px window to scroll in. On a real page, drop this wrapper and --scroll-view.
    <div
      tabIndex={0}
      role="region"
      aria-label="Scroll to play"
      data-thumb-scroll="0.35"
      className="h-[600px] overflow-x-hidden overflow-y-auto [--scroll-view:600px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <p className="flex h-28 items-center justify-center gap-2 text-sm text-muted">
        Scroll inside this frame <ArrowDown aria-hidden className="size-4" />
      </p>
      <ParallaxLayers
        className="h-[600px]"
        layers={[
          { depth: 0, content: <div className="absolute top-[14%] left-[62%] size-[clamp(7rem,16cqw,11rem)] rounded-full bg-accent/30" /> },
          { depth: 0.25, content: <Ridge tint={22} d="M0 250 L140 190 L260 235 L420 130 L560 220 L700 160 L860 240 L1010 150 L1200 230" /> },
          {
            depth: 0.45,
            content: <h2 className="display absolute inset-x-0 top-[22%] px-5 text-center text-(length:--type-hero)">Take the long way</h2>,
          },
          { depth: 0.7, content: <Ridge tint={45} d="M0 290 L180 235 L330 300 L520 215 L690 305 L880 240 L1040 310 L1200 250" /> },
          { depth: 1, content: <Ridge tint={70} d="M0 330 L120 300 L300 350 L470 290 L640 345 L820 295 L980 350 L1200 305" /> },
          { depth: 1.35, content: <Ridge tint={100} d="M0 375 Q200 335 420 375 T820 370 T1200 360" /> },
        ]}
      />
      <p className="flex h-80 items-center justify-center px-5 text-center text-muted">Scroll back up to watch it again.</p>
    </div>
  );
}
