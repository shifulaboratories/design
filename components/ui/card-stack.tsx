"use client";

/**
 * CardStack: a fanned pile of cards. Flick the top one away, or use the buttons or arrow keys,
 * and it lands at the back.
 *
 * Use when: a few items deserve one look each, like quotes, photos, tips or recent work.
 *
 * Usage:
 * ```tsx
 * <CardStack label="Customer quotes" className="h-72 max-w-sm">
 *   <blockquote>Setup took an afternoon.</blockquote>
 *   <blockquote>We stopped chasing invoices.</blockquote>
 * </CardStack>
 * ```
 */
import * as React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";

export type CardStackProps = {
  /** One child per card. */
  children: React.ReactNode;
  /** Names the stack for screen readers, like "Customer quotes". */
  label: string;
  /** How many cards show behind the top one. */
  visible?: number;
  /** Degrees between fanned cards. 0 stacks them straight. */
  fan?: number;
  /** Size of the pile. Give it a height. */
  className?: string;
  cardClassName?: string;
  onChange?: (index: number) => void;
};

const FLICK = 90;
const button =
  "inline-flex size-10 items-center justify-center rounded-control border border-border bg-surface text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function CardStack({ children, label, visible = 3, fan = 5, className, cardClassName, onChange }: CardStackProps) {
  const cards = React.Children.toArray(children);
  const count = cards.length;
  const reduced = useReducedMotion();
  const [top, setTop] = React.useState(0);
  const [leaving, setLeaving] = React.useState<{ card: number; way: number } | null>(null);
  const drag = React.useRef<{ x: number; y: number } | null>(null);
  const timer = React.useRef<number>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const show = (index: number) => {
    const next = (index + count) % count;
    setTop(next);
    onChange?.(next);
  };
  /** Throws the top card to one side, then tucks it in at the back. */
  const flick = (way: number) => {
    if (leaving || count < 2) return;
    if (reduced) return show(top + 1);
    setLeaving({ card: top, way });
    timer.current = window.setTimeout(() => {
      setLeaving(null);
      show(top + 1);
    }, 260);
  };
  const back = () => {
    if (!leaving && count > 1) show(top - 1);
  };

  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    drag.current = null;
    event.currentTarget.style.transition = "";
    event.currentTarget.style.translate = "";
    event.currentTarget.style.rotate = "";
    if (event.type === "pointerup" && Math.abs(dx) > FLICK) flick(Math.sign(dx));
  };

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") flick(1);
        else if (e.key === "ArrowLeft") back();
      }}
      className="flex w-full flex-col items-center gap-10 overflow-x-clip"
    >
      <div className={cn("relative h-72 w-full max-w-sm perspective-[1000px] transform-3d", className)}>
        {cards.map((card, i) => {
          const place = (i - top + count) % count;
          const away = leaving?.card === i ? leaving.way : 0;
          // While one leaves, the rest already move up a place.
          const depth = leaving && !away ? place - 1 : place;
          const side = depth % 2 ? 1 : -1;
          return (
            <div
              key={i}
              inert={place !== 0}
              aria-hidden={place !== 0}
              onPointerDown={(e) => {
                if (place || leaving || e.button !== 0) return;
                drag.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (!drag.current) return;
                const el = e.currentTarget;
                if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
                const dx = e.clientX - drag.current.x;
                el.style.transition = "none";
                el.style.translate = `${dx}px ${(e.clientY - drag.current.y) * 0.3}px`;
                el.style.rotate = `${dx * 0.05}deg`;
              }}
              onPointerUp={release}
              onPointerCancel={release}
              className={cn(
                "absolute inset-0 touch-pan-y overflow-hidden rounded-ui border border-border bg-surface text-foreground shadow-ui select-none",
                "transition-[transform,translate,rotate,opacity] duration-500 ease-[cubic-bezier(0.2,1.2,0.4,1)] motion-reduce:transition-none",
                place === 0 && "cursor-grab active:cursor-grabbing",
                cardClassName,
              )}
              style={{
                zIndex: count - place,
                opacity: depth > visible ? 0 : 1,
                transform: away
                  ? `translateX(${away * 115}%) translateZ(60px) rotateY(${away * -25}deg) rotateZ(${away * 14}deg)`
                  : `translateY(${depth * 10}px) translateZ(${depth * -45}px) rotateZ(${depth * fan * side * 0.8}deg)`,
              }}
            >
              {card}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Previous card" onClick={back} className={button}>
          <ArrowLeft aria-hidden className="size-4" />
        </button>
        <p aria-live="polite" className="min-w-14 text-center text-sm text-muted tabular-nums">
          <span className="sr-only">Card </span>
          {top + 1} of {count}
        </p>
        <button type="button" aria-label="Next card" onClick={() => flick(1)} className={button}>
          <ArrowRight aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}
