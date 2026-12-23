"use client";

/**
 * CubeSwitcher: tabs on a solid block. Each face is a view, and picking a tab or dragging turns
 * the block to it. Three views make a prism, four a cube, more a drum.
 *
 * Use when: three to six equal views deserve some drama, like plans, product angles or key numbers.
 *
 * Usage:
 * ```tsx
 * <CubeSwitcher
 *   label="Quarterly results"
 *   className="h-72 max-w-sm"
 *   views={[
 *     { label: "Revenue", content: <p>$1.2M</p> },
 *     { label: "Customers", content: <p>860</p> },
 *     { label: "Team", content: <p>24</p> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useDragSpin } from "@/lib/motion";

export type CubeView = { label: string; content: React.ReactNode };

export type CubeSwitcherProps = {
  /** Three to six views, one per face. */
  views: CubeView[];
  /** Names the tabs for screen readers. */
  label: string;
  defaultIndex?: number;
  onChange?: (index: number) => void;
  /** Size of one face. Give it a height. */
  className?: string;
  faceClassName?: string;
};

export function CubeSwitcher({ views, label, defaultIndex = 0, onChange, className, faceClassName }: CubeSwitcherProps) {
  const id = React.useId();
  const stage = React.useRef<HTMLDivElement>(null);
  const block = React.useRef<HTMLDivElement>(null);
  const tabs = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(defaultIndex);
  const count = views.length;
  const step = 360 / count;
  // Distance from the middle of the block to a face, as a share of the face's width.
  const reach = 50 / Math.tan(Math.PI / count);
  const turn = (y: number) => `translateZ(${-reach}cqw) rotateY(${y}deg)`;
  const at = React.useRef(-defaultIndex * step);

  const pick = (next: number) => {
    setIndex(next);
    if (next !== index) onChange?.(next);
  };
  const { spinTo } = useDragSpin(
    stage,
    ({ y }) => {
      if (!block.current) return;
      block.current.style.transform = turn(y);
      block.current.style.setProperty("--spin", `${y}deg`);
    },
    {
      initial: -defaultIndex * step,
      sensitivity: 0.35,
      snap: step,
      onSnap: (y) => {
        const face = ((Math.round(-y / step) % count) + count) % count;
        at.current = y;
        pick(face);
      },
    },
  );
  const go = (next: number) => {
    // Turn the short way round.
    const goal = -next * step;
    at.current = goal + Math.round((at.current - goal) / 360) * 360;
    spinTo(at.current);
    pick(next);
  };

  return (
    <div className="flex w-full flex-col items-center gap-8 text-foreground">
      <div ref={stage} className={cn("@container relative h-72 w-full max-w-sm cursor-grab perspective-[1100px] select-none active:cursor-grabbing", className)}>
        <div ref={block} className="absolute inset-0 transform-3d" style={{ transform: turn(-defaultIndex * step), "--spin": `${-defaultIndex * step}deg` } as React.CSSProperties}>
          {views.map((view, i) => (
            <div
              key={view.label}
              role="tabpanel"
              id={`${id}-panel-${i}`}
              aria-labelledby={`${id}-tab-${i}`}
              inert={i !== index}
              aria-hidden={i !== index}
              className={cn("absolute inset-0 overflow-hidden border border-border bg-surface backface-hidden", faceClassName)}
              style={{ transform: `rotateY(${i * step}deg) translateZ(${reach}cqw)` }}
            >
              {view.content}
              {/* Faces darken as they turn away. */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-black"
                style={{ opacity: `calc((1 - cos(var(--spin) + ${i * step}deg)) * 0.35)` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div
        ref={tabs}
        role="tablist"
        aria-label={label}
        className="flex max-w-full flex-wrap justify-center gap-1"
        onKeyDown={(e) => {
          const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: count - 1 }[e.key];
          if (to === undefined) return;
          e.preventDefault();
          const next = (to + count) % count;
          go(next);
          (tabs.current?.children[next] as HTMLElement | undefined)?.focus();
        }}
      >
        {views.map((view, i) => (
          <button
            key={view.label}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === index}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === index ? 0 : -1}
            onClick={() => go(i)}
            className={cn(
              "h-9 rounded-control px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              i === index ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground",
            )}
          >
            {view.label}
          </button>
        ))}
      </div>
    </div>
  );
}
