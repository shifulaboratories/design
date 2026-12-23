"use client";

/**
 * FlipCard: a card that turns over in 3D to show its details on the back.
 *
 * Use when: a card has a short headline and a second layer of detail, like a team member, a plan or a feature.
 *
 * Usage:
 * ```tsx
 * <FlipCard
 *   label="Ana Ruiz"
 *   front={<h3>Ana Ruiz</h3>}
 *   back={<p>Leads design. Ask her about type.</p>}
 * />
 * ```
 */
import * as React from "react";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

export type FlipCardProps = {
  front: React.ReactNode;
  back: React.ReactNode;
  /** What the card is about. Names the flip button for screen readers. */
  label: string;
  /** Turn sideways like a page, or over the top like a calendar. */
  direction?: "horizontal" | "vertical";
  /** Controls which side shows. Leave out to let the card manage it. */
  flipped?: boolean;
  defaultFlipped?: boolean;
  onFlippedChange?: (flipped: boolean) => void;
  className?: string;
  /** Added to both faces, for padding or a height. */
  faceClassName?: string;
};

export function FlipCard({
  front,
  back,
  label,
  direction = "horizontal",
  flipped,
  defaultFlipped = false,
  onFlippedChange,
  className,
  faceClassName,
}: FlipCardProps) {
  const [inner, setInner] = React.useState(defaultFlipped);
  const over = flipped ?? inner;
  const flip = () => {
    setInner(!over);
    onFlippedChange?.(!over);
  };
  const vertical = direction === "vertical";
  const face = cn(
    "col-start-1 row-start-1 min-w-0 overflow-hidden rounded-ui border border-border bg-surface text-foreground shadow-ui backface-hidden",
    faceClassName,
  );

  return (
    <div className={cn("group relative w-full perspective-[1200px]", className)}>
      <div
        className={cn(
          "grid w-full transform-3d transition-transform duration-700 ease-[cubic-bezier(0.3,1.35,0.5,1)] motion-reduce:transition-none",
          over && (vertical ? "rotate-x-180" : "rotate-y-180"),
        )}
      >
        <div className={face} inert={over}>
          {front}
        </div>
        <div className={cn(face, vertical ? "rotate-x-180" : "rotate-y-180")} inert={!over}>
          {back}
        </div>
      </div>
      {/* Outside the turning part, so it keeps its place and its focus. */}
      <button
        type="button"
        aria-pressed={over}
        aria-label={`${label}: show the back`}
        onClick={flip}
        className="absolute right-3 bottom-3 inline-flex size-9 items-center justify-center rounded-control border border-border bg-background text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <RotateCw aria-hidden className={cn("size-4 transition-transform duration-700 motion-reduce:transition-none", over && "rotate-180")} />
      </button>
    </div>
  );
}
