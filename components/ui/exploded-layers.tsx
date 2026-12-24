"use client";

/**
 * ExplodedLayers: one screen pulled apart into floating layers, seen from an angle, with a label
 * for each. Pick a label to single out its layer.
 *
 * Use when: explaining what something is made of, like a product screen, a tech stack or a package.
 *
 * Usage:
 * ```tsx
 * <ExplodedLayers
 *   layers={[
 *     { label: "Data", content: <div className="size-full bg-surface-2" /> },
 *     { label: "Interface", detail: "What people see", content: <div className="size-full bg-surface" /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Layers2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useInView } from "@/lib/motion";

export type ExplodedLayer = {
  label: string;
  /** One line under the label. */
  detail?: string;
  /** Fills the layer. Treated as a picture: hidden from screen readers and not clickable. */
  content: React.ReactNode;
};

export type ExplodedLayersProps = {
  /** Bottom layer first. */
  layers: ExplodedLayer[];
  /** Space between open layers, in px. */
  gap?: number;
  /** Controls whether the layers are apart. Leave out and they open once they scroll into view. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ExplodedLayers({ layers, gap = 62, open, onOpenChange, className }: ExplodedLayersProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const seen = useInView(root, { once: true, amount: 0.4 });
  const [choice, setChoice] = React.useState<boolean | null>(null);
  const [picked, setPicked] = React.useState<number | null>(null);
  const apart = open ?? choice ?? seen;
  const middle = (layers.length - 1) / 2;

  return (
    <div ref={root} className={cn("@container w-full text-foreground", className)}>
      <div className="grid items-center gap-8 @xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div aria-hidden inert className="flex h-96 items-center justify-center overflow-hidden">
        <div className="relative aspect-[4/3] w-[62%] max-w-72 rotate-x-[56deg] rotate-z-[-40deg] transform-3d">
          {layers.map((layer, i) => (
            <div
              key={layer.label}
              className={cn(
                "absolute inset-0 overflow-hidden rounded-ui border border-border shadow-[-14px_18px_30px_-12px_rgb(0_0_0/0.28)]",
                "transition-[transform,opacity] duration-900 ease-[cubic-bezier(0.25,1.25,0.4,1)] motion-reduce:transition-none",
                picked !== null && picked !== i && "opacity-25",
                picked === i && "outline-2 outline-accent",
              )}
              style={{
                transform: `translateZ(${(i - middle) * (apart ? gap : 3)}px)`,
                transitionDelay: apart ? `${i * 60}ms` : "0ms",
              }}
            >
              {layer.content}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col items-start gap-5">
        <ul className="flex w-full flex-col">
          {layers
            .map((layer, i) => (
              <li key={layer.label} className="border-b border-border first:border-t">
                <button
                  type="button"
                  aria-pressed={picked === i}
                  onClick={() => setPicked(picked === i ? null : i)}
                  className={cn("flex w-full items-baseline gap-3 px-1 py-3 text-left transition-colors hover:bg-foreground/5", focus)}
                >
                  <span aria-hidden className={cn("size-2 shrink-0 rounded-full", picked === i ? "bg-accent" : "bg-foreground/25")} />
                  <span>
                    <span className="block font-medium">{layer.label}</span>
                    {layer.detail && <span className="block text-sm text-muted">{layer.detail}</span>}
                  </span>
                </button>
              </li>
            ))
            .reverse()}
        </ul>
        <button
          type="button"
          aria-pressed={apart}
          onClick={() => {
            setChoice(!apart);
            setPicked(null);
            onOpenChange?.(!apart);
          }}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 text-sm font-medium transition-colors hover:bg-surface-2",
            focus,
          )}
        >
          <Layers2 aria-hidden className="size-4" />
          Pull apart
        </button>
      </div>
      </div>
    </div>
  );
}
