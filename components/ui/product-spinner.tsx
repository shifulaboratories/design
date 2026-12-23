"use client";

/**
 * ProductSpinner: drag a product to look at it from every side. Give it a set of photos taken
 * around the product, or build a box from flat artwork with ProductBox.
 *
 * Use when: people want to inspect something before buying it, like packaging, a gadget or furniture.
 *
 * Usage:
 * ```tsx
 * <ProductSpinner label="Desk lamp" frames={["/lamp/01.jpg", "/lamp/02.jpg", "/lamp/03.jpg"]} />
 * <ProductSpinner label="Tea box" auto={18}>
 *   <ProductBox width={180} height={260} depth={90} front={<Cover />} right={<Recipe />} />
 * </ProductSpinner>
 * ```
 */
import * as React from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDragSpin } from "@/lib/motion";

export type ProductSpinnerProps = {
  /** Names the product for screen readers. */
  label: string;
  /** Photos taken around the product at even steps, in turning order. 24 to 36 look smooth. */
  frames?: string[];
  /** A 3D object to turn instead of photos, like ProductBox. */
  children?: React.ReactNode;
  /** Degrees per second it turns by itself. Stops on hover, focus and with reduced motion. */
  auto?: number;
  /** Starting angle, in degrees. */
  initial?: number;
  /** Furthest it can tip up or down, in degrees. For 3D objects only. */
  tip?: number;
  /** Size of the stage. Give it a height. */
  className?: string;
};

const mod = (value: number, by: number) => ((value % by) + by) % by;
const button =
  "inline-flex size-10 items-center justify-center rounded-control border border-border bg-surface text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ProductSpinner({ label, frames, children, auto = 0, initial = -28, tip = 0, className }: ProductSpinnerProps) {
  const stage = React.useRef<HTMLDivElement>(null);
  const object = React.useRef<HTMLDivElement>(null);
  const photos = React.useRef<HTMLDivElement>(null);
  const count = frames?.length ?? 0;
  const frameAt = (y: number) => (count ? Math.round((mod(y, 360) / 360) * count) % count : 0);

  const { spinBy } = useDragSpin(
    stage,
    ({ x, y }) => {
      const angle = Math.round(mod(y, 360)) % 360;
      stage.current?.setAttribute("aria-valuenow", String(angle));
      stage.current?.setAttribute("aria-valuetext", `${angle} degrees`);
      if (object.current) {
        object.current.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
        object.current.style.setProperty("--spin", `${y}deg`);
      }
      if (photos.current) {
        const shown = frameAt(y);
        for (const [i, img] of [...photos.current.children].entries()) (img as HTMLElement).style.visibility = i === shown ? "visible" : "hidden";
      }
    },
    { initial, initialTip: tip ? -10 : 0, auto, tip: count ? 0 : tip },
  );

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        ref={stage}
        role="slider"
        tabIndex={0}
        aria-label={`Turn the ${label}`}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={Math.round(mod(initial, 360))}
        aria-valuetext={`${Math.round(mod(initial, 360))} degrees`}
        onKeyDown={(e) => {
          const by = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 90, PageDown: -90 }[e.key];
          if (!by) return;
          e.preventDefault();
          spinBy(by);
        }}
        className={cn(
          "relative flex h-96 w-full cursor-grab items-center justify-center rounded-ui perspective-[1200px] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:cursor-grabbing",
          className,
        )}
      >
        {count ? (
          <div ref={photos} className="absolute inset-0">
            {frames!.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- works outside Next.js too
              <img
                key={src}
                src={src}
                alt=""
                draggable={false}
                className="absolute inset-0 size-full object-contain"
                style={{ visibility: i === frameAt(initial) ? "visible" : "hidden" }}
              />
            ))}
          </div>
        ) : (
          <div
            ref={object}
            className="transform-3d"
            style={{ transform: `rotateX(${tip ? -10 : 0}deg) rotateY(${initial}deg)`, "--spin": `${initial}deg` } as React.CSSProperties}
          >
            {children}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Turn left" onClick={() => spinBy(-45)} className={button}>
          <RotateCcw aria-hidden className="size-4" />
        </button>
        <p className="text-sm text-muted">Drag to turn</p>
        <button type="button" aria-label="Turn right" onClick={() => spinBy(45)} className={button}>
          <RotateCw aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}

export type ProductBoxProps = {
  /** Sizes in px. */
  width: number;
  height: number;
  depth: number;
  front: React.ReactNode;
  /** Sides left out are plain. */
  back?: React.ReactNode;
  left?: React.ReactNode;
  right?: React.ReactNode;
  top?: React.ReactNode;
  /** Added to every side, for a shared background. */
  className?: string;
};

/** A carton built from flat artwork. Sides darken as they turn away from the light. */
export function ProductBox({ width, height, depth, front, back, left, right, top, className }: ProductBoxProps) {
  const sides = [
    { art: front, w: width, turn: 0, out: depth / 2 },
    { art: right, w: depth, turn: 90, out: width / 2 },
    { art: back, w: width, turn: 180, out: depth / 2 },
    { art: left, w: depth, turn: -90, out: width / 2 },
  ];
  const side = cn("absolute overflow-hidden bg-surface text-foreground backface-hidden", className);
  return (
    <div className="relative transform-3d" style={{ width, height }}>
      {sides.map(({ art, w, turn, out }) => (
        <div
          key={turn}
          aria-hidden
          className={side}
          style={{ width: w, height, left: (width - w) / 2, transform: `rotateY(${turn}deg) translateZ(${out}px)` }}
        >
          {art}
          {/* The light comes from the front left. */}
          <span className="absolute inset-0 bg-black" style={{ opacity: `calc((1 - cos(var(--spin, 0deg) + ${turn + 25}deg)) * 0.3)` }} />
        </div>
      ))}
      {[90, -90].map((turn) => (
        <div
          key={`lid${turn}`}
          aria-hidden
          className={side}
          style={{ width, height: depth, top: (height - depth) / 2, transform: `rotateX(${turn}deg) translateZ(${height / 2}px)` }}
        >
          {turn === 90 && top}
        </div>
      ))}
    </div>
  );
}
