"use client";

/**
 * FoldingPanel: a panel that unfolds like a letter. Each section is a crease, shaded as it opens.
 *
 * Use when: extra detail should stay tucked away until asked for, like an itinerary, a receipt or a menu.
 *
 * Usage:
 * ```tsx
 * <FoldingPanel title="Your trip" summary="3 stops">
 *   <p>Morning: the old harbour</p>
 *   <p>Lunch: Casa Azul</p>
 *   <p>Evening: rooftop cinema</p>
 * </FoldingPanel>
 * ```
 */
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { damp, useFrame, useReducedMotion } from "@/lib/motion";

export type FoldingPanelProps = {
  title: React.ReactNode;
  /** Short text beside the title, visible while folded. */
  summary?: React.ReactNode;
  /** One child per fold, two or more. */
  children: React.ReactNode;
  /** Controls whether it is open. Leave out to let the panel manage it. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  /** Added to each fold, for padding. */
  foldClassName?: string;
};

export function FoldingPanel({ title, summary, children, open, defaultOpen = false, onOpenChange, className, foldClassName }: FoldingPanelProps) {
  const id = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const [inner, setInner] = React.useState(defaultOpen);
  const isOpen = open ?? inner;
  const target = isOpen ? 1 : 0;
  const progress = React.useRef(target);
  const [moving, setMoving] = React.useState(false);
  const reduced = useReducedMotion();

  /** Folds every section to match `p`: 0 is shut, 1 is flat. */
  const draw = (p: number) => {
    const angle = (1 - p) * 90;
    const flat = p === 1;
    if (body.current) body.current.style.visibility = p === 0 ? "hidden" : "";
    for (const [i, slot] of [...(body.current?.children ?? [])].entries()) {
      const wrap = slot as HTMLElement;
      const fold = wrap.firstElementChild as HTMLElement;
      const shade = fold.lastElementChild as HTMLElement;
      wrap.style.height = flat ? "auto" : `${fold.offsetHeight * Math.cos((angle * Math.PI) / 180)}px`;
      fold.style.transform = flat ? "" : `rotateX(${i % 2 ? angle : -angle}deg)`;
      shade.style.opacity = String((1 - p) * (i % 2 ? 0.35 : 0.15));
    }
  };

  // Jump there on first render and with reduced motion. Otherwise the frame loop below gets there.
  const first = React.useRef(true);
  React.useLayoutEffect(() => {
    if (first.current || reduced) {
      progress.current = target;
      draw(target);
    }
    first.current = false;
  }, [target, reduced]);

  useFrame(
    root,
    (dt) => {
      let next = damp(progress.current, target, 7, dt);
      if (Math.abs(next - target) < 0.002) next = target;
      progress.current = next;
      draw(next);
      if (next === target) setMoving(false);
    },
    moving,
  );

  return (
    <div ref={root} className={cn("w-full text-foreground", className)}>
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => {
            setMoving(true);
            setInner(!isOpen);
            onOpenChange?.(!isOpen);
          }}
          className="relative z-10 flex w-full items-center gap-4 rounded-t-[calc(var(--radius)*0.8)] border border-border bg-surface px-5 py-4 text-left shadow-ui transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="min-w-0 flex-1">
            <span className="display block text-lg">{title}</span>
            {summary && <span className="mt-1 block text-sm text-muted">{summary}</span>}
          </span>
          <ChevronDown aria-hidden className={cn("size-5 shrink-0 text-muted transition-transform duration-500 motion-reduce:transition-none", isOpen && "rotate-180")} />
        </button>
      </h3>
      <div ref={body} id={id} inert={!isOpen} className="perspective-[1000px] transform-3d">
        {React.Children.toArray(children).map((child, i) => (
          <div key={i} className={cn("flex flex-col transform-3d", i % 2 && "justify-end")} style={{ height: defaultOpen || open ? "auto" : 0 }}>
            <div
              className={cn(
                "relative shrink-0 border-x border-b border-border bg-surface p-5",
                i % 2 ? "origin-bottom" : "origin-top",
                foldClassName,
              )}
              style={{ transform: defaultOpen || open ? undefined : "rotateX(90deg)" }}
            >
              {child}
              <div aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 0 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
