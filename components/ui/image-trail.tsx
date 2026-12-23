"use client";
/**
 * ImageTrail: pictures drop along the cursor's path, swing in 3D the way it was moving, then fall
 * away into the page. At rest they sit in a small fan, which is also what people see with motion turned off.
 *
 * Use when: a portfolio, agency or event page wants a hero that shows off a lot of work in a small space.
 *
 * Usage:
 * ```tsx
 * <ImageTrail
 *   items={shots.map((s) => <img key={s.src} src={s.src} alt="" className="size-full object-cover" />)}
 *   className="h-[480px]"
 * >
 *   <h2 className="display text-5xl">Selected work</h2>
 * </ImageTrail>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";

export type ImageTrailProps = {
  /** The pictures, used in turn. Anything that fills its box works: an <img>, a video or a small card. Five to ten is best. */
  items: React.ReactNode[];
  /** Content the trail plays behind, like a headline. */
  children?: React.ReactNode;
  /**
   * Distance the cursor travels before the next picture drops, in pixels.
   * @default 80
   */
  spacing?: number;
  /**
   * How long each picture stays, in milliseconds.
   * @default 1100
   */
  duration?: number;
  /**
   * Width of a picture, in pixels.
   * @default 150
   */
  size?: number;
  /**
   * Width divided by height.
   * @default 0.8
   */
  ratio?: number;
  className?: string;
};

const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

export function ImageTrail({ items, children, spacing = 80, duration = 1100, size = 150, ratio = 0.8, className }: ImageTrailProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const fan = items.slice(0, 5);

  React.useEffect(() => {
    const el = root.current;
    if (!el) return;
    let last: { x: number; y: number } | null = null;
    let next = 0;
    let layer = 1;
    let idle: ReturnType<typeof setTimeout> | undefined;

    const drop = (x: number, y: number, dx: number, dy: number) => {
      const pool = el.querySelectorAll<HTMLElement>("[data-drop]");
      if (!pool.length) return;
      const card = pool[next++ % pool.length];
      card.style.zIndex = String(layer++);
      card.getAnimations().forEach((a) => a.cancel());
      const place = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
      const roll = clamp(dx * 0.12, 14);
      card.animate(
        [
          // Starts behind the cursor, tipped back, and swings up to meet it.
          { opacity: 0, transform: `${place} translate3d(${-dx * 0.7}px, ${-dy * 0.7}px, -160px) rotateY(${clamp(dx * 0.7, 60)}deg) rotateX(${clamp(-dy * 0.7, 60)}deg) rotateZ(0deg)`, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
          { opacity: 1, offset: 0.12 },
          { opacity: 1, transform: `${place} translate3d(0, 0, 0) rotateY(0deg) rotateX(0deg) rotateZ(${roll}deg)`, offset: 0.5, easing: "cubic-bezier(0.7, 0, 0.84, 0)" },
          { opacity: 1, offset: 0.72 },
          { opacity: 0, transform: `${place} translate3d(${dx * 0.3}px, 70px, -420px) rotateY(${clamp(-dx * 0.3, 25)}deg) rotateX(-55deg) rotateZ(${roll * 1.6}deg)` },
        ],
        { duration, fill: "both" },
      );
    };

    const move = (e: PointerEvent) => {
      if (reduced) return;
      const r = el.getBoundingClientRect();
      const at = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (!last) {
        last = at;
        return;
      }
      const dx = at.x - last.x;
      const dy = at.y - last.y;
      if (Math.hypot(dx, dy) < spacing) return;
      last = at;
      el.dataset.trailing = "";
      drop(at.x, at.y, dx, dy);
      // The fan comes back once the last picture has gone.
      clearTimeout(idle);
      idle = setTimeout(() => delete el.dataset.trailing, duration);
    };
    const leave = () => {
      last = null;
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      clearTimeout(idle);
    };
  }, [spacing, duration, reduced]);

  const card = "absolute overflow-hidden rounded-ui border border-border bg-surface shadow-[0_24px_48px_-20px_rgb(0_0_0/0.5)]";
  const box = { width: size, aspectRatio: ratio };
  return (
    <div ref={root} className={cn("group/trail @container relative isolate flex w-full items-center justify-center overflow-hidden", className)}>
      <div aria-hidden inert className="pointer-events-none absolute inset-0 perspective-[900px]">
        {/* The fan at rest */}
        {fan.map((item, i) => {
          const from = i - (fan.length - 1) / 2;
          return (
            <div
              key={`fan-${i}`}
              className={cn(
                card,
                "left-1/2 top-1/2 transition-[opacity,scale] duration-500 ease-out group-data-trailing/trail:scale-75 group-data-trailing/trail:opacity-0 motion-reduce:transition-none",
              )}
              style={{
                ...box,
                transform: `translate(-50%, -50%) translate3d(${from * size * 0.78}px, ${from * from * size * 0.07}px, ${-Math.abs(from) * 60}px) rotateY(${-from * 16}deg) rotateZ(${from * 5}deg)`,
              }}
            >
              {item}
            </div>
          );
        })}
        {/* The ones that follow the cursor */}
        {items.map((item, i) => (
          <div key={`drop-${i}`} data-drop className={cn(card, "left-0 top-0 opacity-0 will-change-transform")} style={box}>
            {item}
          </div>
        ))}
      </div>
      {children && <div className="pointer-events-none relative z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">{children}</div>}
    </div>
  );
}
