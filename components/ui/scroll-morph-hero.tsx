"use client";
/**
 * ScrollMorphHero: pictures scattered in space that gather into a ring around the headline, then open into a turning arc as you scroll.
 *
 * Use when: a studio, shop or gallery wants its first screen to show many pieces of work at once.
 *
 * Usage:
 * ```tsx
 * <ScrollMorphHero
 *   title="Work worth circling back to"
 *   items={[{ src: "/work/1.jpg", alt: "Oak chair", href: "/work/oak-chair" }]}
 *   endTitle="Sixteen projects this year"
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp, usePointer, useReducedMotion, useScrollScene } from "@/lib/motion";

export type MorphItem = {
  src: string;
  alt: string;
  /** Makes the picture a link. */
  href?: string;
};

export type ScrollMorphHeroProps = {
  /** Ten to twenty portrait pictures. */
  items: MorphItem[];
  /** In the middle, while the pictures gather around it. */
  title: string;
  description?: string;
  /** Takes over once the ring opens into an arc. */
  endTitle: string;
  endDescription?: string;
  /** Buttons or links under the closing text. */
  actions?: React.ReactNode;
  /** How long the effect lasts, in screen heights. */
  screens?: number;
  className?: string;
};

type Pose = { x: number; y: number; z: number; turn: number; tip: number; scale: number };

const smooth = (from: number, to: number, p: number) => {
  const t = clamp((p - from) / (to - from));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const blend = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  z: lerp(a.z, b.z, t),
  turn: lerp(a.turn, b.turn, t),
  tip: lerp(a.tip, b.tip, t),
  scale: lerp(a.scale, b.scale, t),
});
/** A repeatable "random" number from 0 to 1, so the scatter is the same on every visit. */
const random = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Where picture `i` of `n` belongs at scroll progress `p`, on a stage of w × h, in px from its centre. */
function pose(i: number, n: number, p: number, w: number, h: number): Pose {
  const small = Math.min(w, h);
  const share = i / n;

  // Scattered: spread around an ellipse that leaves the middle clear, at different depths.
  const around = share * Math.PI * 2 + (random(i, 1) - 0.5) * 0.3;
  const reach = i % 2 ? 0.9 : w < h ? 0.8 : 0.62;
  const loose: Pose = {
    x: Math.cos(around) * w * 0.5 * (reach + 0.06),
    y: Math.sin(around) * h * 0.48 * (reach + 0.08),
    z: lerp(-320, 160, random(i, 2)),
    turn: (random(i, 3) - 0.5) * 44,
    tip: (random(i, 4) - 0.5) * 60,
    scale: 1.15,
  };

  // Ring: turning slowly around the headline.
  const angle = share * Math.PI * 2 - Math.PI / 2 + p * 2.4;
  const radius = small * 0.395;
  const ring: Pose = {
    x: Math.cos(angle) * radius * Math.min(1.25, Math.max(1, w / h)),
    y: Math.sin(angle) * radius,
    z: 0,
    turn: ((angle * 180) / Math.PI + 90 + 180) % 360 - 180,
    tip: 0,
    scale: 0.82,
  };

  // Arc: a wide wheel whose top edge crosses the screen, still turning.
  const wheel = Math.max(w * 0.72, h * 1.05);
  const gap = (Math.max(96, small * 0.27) / wheel) * 1.12;
  const place = (i - (n - 1) / 2) * gap - (p - 0.86) * gap * n * 0.9;
  const arc: Pose = {
    x: Math.sin(place) * wheel,
    y: h * 0.16 + (1 - Math.cos(place)) * wheel,
    z: 0,
    turn: (place * 180) / Math.PI,
    tip: 0,
    scale: 1.75,
  };

  const late = share * 0.07;
  return blend(blend(loose, ring, smooth(0.05 + late, 0.34 + late, p)), arc, smooth(0.5 + late * 0.6, 0.74 + late * 0.6, p));
}

export function ScrollMorphHero({
  items,
  title,
  description,
  endTitle,
  endDescription,
  actions,
  screens = 4,
  className,
}: ScrollMorphHeroProps) {
  const ref = React.useRef<HTMLElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const cards = React.useRef<(HTMLElement | null)[]>([]);
  const view = React.useRef({ p: 0, x: 0.5, y: 0.5, w: 0, h: 0 });
  const [act, setAct] = React.useState<0 | 1 | 2>(0);
  const [ready, setReady] = React.useState(false);
  const reduced = useReducedMotion();

  const place = React.useCallback(() => {
    const { p, x, y, w, h } = view.current;
    if (!w) return;
    cards.current.forEach((card, i) => {
      if (!card) return;
      const at = pose(i, items.length, p, w, h);
      // Nearer pictures shift further with the pointer.
      const depth = 14 + (at.z + 320) * 0.09;
      card.style.transform =
        `translate(-50%, -50%) translate3d(${(at.x - (x - 0.5) * depth).toFixed(1)}px, ${(at.y - (y - 0.5) * depth).toFixed(1)}px, ${at.z.toFixed(1)}px)` +
        ` rotateZ(${at.turn.toFixed(2)}deg) rotateY(${at.tip.toFixed(2)}deg) scale(${at.scale.toFixed(3)})`;
    });
  }, [items.length]);

  const scrollTo = useScrollScene(ref, {
    rest: 0,
    onProgress: (p) => {
      view.current.p = p;
      setAct(p < 0.5 ? 0 : p < 0.68 ? 1 : 2);
      if (!reduced) place();
    },
  });
  usePointer(
    stage,
    (pointer) => {
      Object.assign(view.current, { x: pointer.x, y: pointer.y });
      place();
    },
    { speed: 6 },
  );

  React.useEffect(() => {
    const el = stage.current;
    if (!el || reduced) return;
    const measure = new ResizeObserver(() => {
      Object.assign(view.current, { w: el.clientWidth, h: el.clientHeight });
      place();
      setReady(true);
    });
    measure.observe(el);
    return () => measure.disconnect();
  }, [place, reduced]);

  const copy = "absolute inset-x-0 flex flex-col items-center px-6 text-center transition-[opacity,transform] duration-500 motion-reduce:pointer-events-auto motion-reduce:static motion-reduce:translate-y-0 motion-reduce:opacity-100";

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--screens": screens } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto", className)}
    >
      <div
        ref={stage}
        className="@container-size sticky top-0 h-[var(--scroll-view,100svh)] overflow-clip perspective-[1100px] motion-reduce:static motion-reduce:flex motion-reduce:h-auto motion-reduce:flex-col motion-reduce:gap-10 motion-reduce:py-14 motion-reduce:[container-type:normal]"
      >
        <div className={cn(copy, "inset-y-0 justify-center gap-3", act !== 0 && "pointer-events-none -translate-y-4 opacity-0")}>
          <h2 className="display max-w-[min(56cqmin,22rem)] text-[clamp(1.75rem,8cqmin,3.5rem)] text-balance motion-reduce:max-w-2xl motion-reduce:text-5xl">{title}</h2>
          {description && <p className="max-w-[min(46cqmin,18rem)] text-sm leading-relaxed text-pretty text-muted motion-reduce:max-w-md">{description}</p>}
        </div>

        <ul
          className={cn(
            "absolute inset-0 transition-opacity duration-700 transform-3d motion-reduce:static motion-reduce:order-last motion-reduce:mx-auto motion-reduce:grid motion-reduce:w-full motion-reduce:max-w-5xl motion-reduce:grid-cols-4 motion-reduce:gap-3 motion-reduce:px-5 motion-reduce:opacity-100 @xl:motion-reduce:grid-cols-8",
            !ready && "opacity-0",
          )}
        >
          {items.map((item, i) => {
            const Frame = item.href ? "a" : "div";
            return (
              <li
                key={item.src}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                className="absolute top-1/2 left-1/2 aspect-4/5 w-[clamp(3.25rem,14cqmin,7.5rem)] will-change-transform hover:z-10 motion-reduce:static motion-reduce:w-auto motion-reduce:transform-none!"
              >
                <Frame
                  href={item.href}
                  onFocus={(event) => {
                    // Bring a tabbed-to picture to the top of the arc.
                    if (event.currentTarget.matches(":focus-visible")) scrollTo(clamp(0.86 + (i - (items.length - 1) / 2) / (items.length * 0.9), 0.82, 1));
                  }}
                  className="block size-full overflow-hidden rounded-[min(var(--radius),0.75rem)] bg-surface-2 shadow-lg ring-1 ring-border transition-transform duration-300 ease-out hover:-translate-y-2 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none motion-reduce:hover:transform-none"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- pasted into projects that may not use Next.js */}
                  <img src={item.src} alt={item.alt} draggable={false} className="size-full object-cover" />
                </Frame>
              </li>
            );
          })}
        </ul>

        <div
          onFocus={() => scrollTo(0.84)}
          className={cn(copy, "top-0 gap-3 pt-[9cqh] motion-reduce:pt-0", act !== 2 && "pointer-events-none translate-y-4 opacity-0")}
        >
          <h3 className="display max-w-3xl text-[clamp(1.75rem,5cqw,3.75rem)] text-balance motion-reduce:text-3xl">{endTitle}</h3>
          {endDescription && <p className="max-w-lg leading-relaxed text-pretty text-muted">{endDescription}</p>}
          {actions && <div className="mt-1 flex flex-wrap justify-center gap-3">{actions}</div>}
        </div>
      </div>
    </section>
  );
}
