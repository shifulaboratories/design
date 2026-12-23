"use client";

/**
 * UnboxingHero: a parcel. Scrolling cuts the tape, folds back the flaps, lifts the product out and lays the box flat, until its sides are the cards of the page.
 *
 * Use when: a product launch or shop page should open like the parcel does, and end on what is in it.
 *
 * Usage:
 * ```tsx
 * <UnboxingHero
 *   title="It's here."
 *   product={<img src="/radio.webp" alt="Orange radio" />}
 *   print="Handle with joy"
 *   cards={[{ title: "30 hours", text: "On one charge" }, { title: "Loud", text: "Without the buzz" }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp, useScrollScene } from "@/lib/motion";

export type UnboxingCard = { title: string; text?: string; icon?: React.ReactNode };

export type UnboxingHeroProps = {
  title: string;
  as?: "h1" | "h2" | "h3";
  description?: string;
  /** Buttons or links under the title. */
  actions?: React.ReactNode;
  /** What is in the box: a cut-out picture with no background works best. */
  product: React.ReactNode;
  /** Up to four cards. Each one is a side of the box. */
  cards: UnboxingCard[];
  /** Words printed on the front of the box. */
  print?: string;
  /** How long it takes, in screen heights. */
  screens?: number;
  className?: string;
};

const ease = (p: number, from: number, to: number) => {
  const t = clamp((p - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** Runs past the end a little and settles, like stiff card. */
const flick = (p: number, from: number, to: number) => {
  const t = clamp((p - from) / (to - from));
  return 1 - Math.cos(t * Math.PI * 1.5) * (1 - t) ** 1.6;
};

/** The box: width, depth and height. */
const [W, D, H] = [1.3, 0.95, 0.66];
const CARDBOARD = "#cf9f68";
const INSIDE = "#b98a55";

/** The cell in the middle of the page, which is the bottom of the box. */
const MIDDLE = "col-span-2 col-start-1 row-start-1 @3xl:col-span-1 @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1";
/** Corners and borders are square and bare until the cardboard turns into cards. */
const skin = { borderRadius: "calc(var(--radius) * var(--reveal, 1))", borderColor: "color-mix(in srgb, var(--border) calc(var(--reveal, 1) * 100%), transparent)" };

/** The four sides, in card order: which way each lies when the box is flat, and how it folds up. */
const sides = [
  { x: -1, y: 0, turn: "Y", up: 90, cell: "col-start-1 row-start-2 @3xl:row-start-1" },
  { x: 0, y: -1, turn: "X", up: -90, cell: "col-start-2 row-start-2 @3xl:col-start-3 @3xl:row-start-1" },
  { x: 0, y: 1, turn: "X", up: 90, cell: "col-start-1 row-start-3 @3xl:row-start-2" },
  { x: 1, y: 0, turn: "Y", up: -90, cell: "col-start-2 row-start-3 @3xl:col-start-3 @3xl:row-start-2" },
] as const;

/** How bright a side is, from the way it faces once the box is tilted. The light comes from over your left shoulder. */
function shade(fold: number, side: (typeof sides)[number], tilt: number, yaw: number) {
  const f = (fold * Math.PI) / 180, t = (tilt * Math.PI) / 180, w = (yaw * Math.PI) / 180;
  // The outside of a flat side faces away; folded up, it faces outwards.
  const [x0, y0, z0] = [side.x * Math.sin(f), side.y * Math.sin(f), -Math.cos(f)];
  const [x1, y1] = [x0 * Math.cos(w) - y0 * Math.sin(w), x0 * Math.sin(w) + y0 * Math.cos(w)];
  const y2 = y1 * Math.cos(t) - z0 * Math.sin(t), z2 = y1 * Math.sin(t) + z0 * Math.cos(t);
  return clamp((0.8 - (-x1 * 0.35 - y2 * 0.35 + z2 * 0.87)) * 0.5, 0, 0.45);
}

export function UnboxingHero({ title, as: Heading = "h2", description, actions, product, cards, print, screens = 5, className }: UnboxingHeroProps) {
  const root = React.useRef<HTMLElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);

  useScrollScene(root, {
    rest: 1,
    onProgress: (p) => {
      const el = stage.current;
      if (!el) return;
      const get = (part: string) => [...el.querySelectorAll<HTMLElement>(`[data-part=${part}]`)];
      const [base] = get("base"), [thing] = get("product"), [ground] = get("ground");
      const panels = get("side"), flaps = get("flap");
      const { offsetWidth: sw, offsetHeight: sh } = el;
      const u = Math.min(sw / (W + 2 * H), sh / (D + 2 * H)) * 0.96;
      const flat = ease(p, 0.36, 0.56);
      const grid = ease(p, 0.56, 0.76);
      const tilt = lerp(58, 0, flat), yaw = lerp(-32 + ease(p, 0, 0.3) * 10, 0, flat);
      const size = u * lerp(sw < 600 ? 1.02 : 1.12, 1, flat);
      const drop = lerp(H * size * 0.42, 0, flat);
      const view = (cx: number, cy: number) => `translate(${(sw / 2 - cx).toFixed(2)}px, ${(sh / 2 - cy + drop).toFixed(2)}px) rotateX(${tilt.toFixed(2)}deg) rotateZ(${yaw.toFixed(2)}deg)`;
      const middle = (e: HTMLElement) => [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2];
      /** Slides something already flat from its place in the box to its place on the page. */
      const settle = (x: number, y: number, e: HTMLElement) => {
        const [cx, cy] = middle(e);
        return [lerp(x, cx - sw / 2, grid), lerp(y, cy - sh / 2, grid)];
      };
      const light = (e: HTMLElement, fold: number, side: (typeof sides)[number]) => {
        e.style.setProperty("--outside", shade(fold, side, tilt, yaw).toFixed(3));
        e.style.setProperty("--inside", (0.04 + 0.2 * Math.abs(Math.sin((fold * Math.PI) / 180))).toFixed(3));
      };
      const reveal = ease(p, 0.68, 0.82);
      el.style.setProperty("--reveal", reveal.toFixed(3));
      el.style.opacity = "1";

      {
        const [cx, cy] = middle(base), [x, y] = settle(0, 0, base);
        base.style.transform = `${view(cx, cy)} translate(${x}px, ${y}px) scale(${lerp((W * size) / base.offsetWidth, 1, grid)}, ${lerp((D * size) / base.offsetHeight, 1, grid)})`;
      }
      panels.forEach((panel, i) => {
        const side = sides[i];
        const fold = lerp(90, 0, clamp(flick(p, 0.32 + i * 0.015, 0.55 + i * 0.015)));
        const [cx, cy] = middle(panel);
        const wide = (side.x ? H : W) * size, high = (side.x ? D : H) * size;
        const hinge = [(side.x * W * size) / 2, (side.y * D * size) / 2];
        const [x, y] = settle(hinge[0] + (side.x * H * size) / 2, hinge[1] + (side.y * H * size) / 2, panel);
        const out = [x - lerp(hinge[0], x, grid), y - lerp(hinge[1], y, grid)];
        panel.style.transform = `${view(cx, cy)} translate(${x - out[0]}px, ${y - out[1]}px) rotate${side.turn}(${((side.up / 90) * fold).toFixed(2)}deg) translate(${out[0]}px, ${out[1]}px) scale(${lerp((wide + 2) / panel.offsetWidth, 1, grid)}, ${lerp((high + 2) / panel.offsetHeight, 1, grid)})`;
        light(panel, fold, side);

        const flap = flaps[i];
        if (!flap) return;
        // The two long flaps meet in the middle and open first; the short ones lie under them.
        const long = !side.x;
        const deep = (long ? D / 2 : W * 0.3) * size, across = (long ? W : D * 0.98) * size;
        const open = flick(p, long ? 0.08 + (side.y > 0 ? 0 : 0.03) : 0.14 + (side.x > 0 ? 0.03 : 0), long ? 0.24 : 0.3);
        const bend = lerp(long ? 90 : 91.5, -38, open) - 135 * ease(p, 0.34, 0.5);
        Object.assign(flap.style, { width: `${side.x ? deep : across}px`, height: `${side.x ? across : deep}px` });
        const [fx, fy] = side.x ? [deep / 2, across / 2] : [across / 2, deep / 2];
        flap.style.transform = `${view(fx, fy)} translate(${hinge[0]}px, ${hinge[1]}px) rotate${side.turn}(${((side.up / 90) * fold).toFixed(2)}deg) translate(${side.x * H * size}px, ${side.y * H * size}px) rotate${side.turn}(${((side.up / 90) * bend).toFixed(2)}deg) translate(${(side.x * deep) / 2}px, ${(side.y * deep) / 2}px)`;
        light(flap, fold + bend, side);
        flap.style.visibility = p > 0.5 ? "hidden" : "visible";
      });

      {
        // The product floats up, hangs there while the box lies down, then lands on the middle card.
        const rise = ease(p, 0.18, 0.4);
        const [cx, cy] = middle(thing), [x, y] = settle(0, 0, thing);
        const fit = Math.min((W * size * 0.74) / thing.offsetWidth, 1.4);
        const z = lerp(lerp(H * 0.35, H * 1.55, rise) * size, 2, flat);
        thing.style.transform = `${view(cx, cy)} translate3d(${x}px, ${y}px, ${z}px) rotateZ(${-yaw}deg) rotateX(${-tilt}deg) rotateZ(${lerp(-5 * Math.sin(rise * Math.PI), 0, flat)}deg) scale(${lerp(lerp(fit * 0.72, fit, rise), 1, grid)})`;
        thing.style.opacity = p < 0.1 ? "0" : "1";
      }
      const [gx, gy] = middle(ground);
      ground.style.transform = `${view(gx, gy)} translate(${0.1 * size}px, ${0.06 * size}px) translateZ(-2px) scale(${((W + lerp(0.35, 1.1, flat)) * size) / ground.offsetWidth}, ${((D + lerp(0.35, 1.1, flat)) * size) / ground.offsetHeight})`;
      ground.style.opacity = String(0.4 * (1 - grid));
      el.style.setProperty("--tape", String(1 - clamp((p - 0.02) / 0.07)));
    },
  });

  const board = (inner: boolean) => ({ background: `linear-gradient(rgb(0 0 0 / var(${inner ? "--inside" : "--outside"}, 0.04)) 0 0), repeating-linear-gradient(90deg, rgb(0 0 0 / 0.035) 0 1px, transparent 1px 5px), ${inner ? INSIDE : CARDBOARD}` });

  return (
    <section
      ref={root}
      style={{ "--p": 0, "--screens": screens } as React.CSSProperties}
      className={cn("@container relative h-[calc(var(--scroll-view,100svh)*var(--screens))] bg-background motion-reduce:h-auto", className)}
    >
      <div className="sticky top-0 flex h-[var(--scroll-view,100svh)] flex-col gap-4 overflow-clip px-4 pt-8 pb-5 motion-reduce:static motion-reduce:h-auto @3xl:gap-6 @3xl:px-10 @3xl:pt-10 @3xl:pb-10">
        <div className="relative z-10 flex flex-col items-center gap-3 text-center">
          <Heading className="display max-w-2xl text-3xl text-balance @3xl:text-5xl">{title}</Heading>
          {description && <p className="max-w-lg text-sm leading-relaxed text-pretty text-muted @3xl:text-base">{description}</p>}
          {actions && <div className="flex flex-wrap justify-center gap-3">{actions}</div>}
        </div>
        <div
          ref={stage}
          style={{ perspective: 1500, opacity: 0 }}
          className="relative mx-auto grid min-h-0 transform-3d w-full max-w-5xl flex-1 grid-cols-2 grid-rows-[1.5fr_1fr_1fr] gap-3 motion-reduce:min-h-[26rem] motion-reduce:opacity-100! @3xl:grid-cols-[1fr_1.35fr_1fr] @3xl:grid-rows-2 @3xl:gap-4"
        >
          <>
            <div data-part="ground" aria-hidden className="absolute top-1/3 left-1/3 size-40 rounded-[18%] bg-black opacity-0 blur-xl" />
            <div data-part="base" aria-hidden style={skin} className={cn(MIDDLE, "border bg-surface shadow-ui")}>
              <span style={{ ...board(true), opacity: "calc(1 - var(--reveal, 1))" }} className="absolute -inset-px" />
            </div>
            {sides.map((side, i) => {
              const card = cards[i];
              return (
                <div key={`side-${i}`} data-part="side" className={cn("min-h-0 transform-3d", side.cell)}>
                  <div style={skin} className="absolute inset-0 flex flex-col justify-center gap-1 overflow-clip border bg-surface p-3 shadow-ui backface-hidden @3xl:gap-2 @3xl:p-6">
                    {card && (
                      <div style={{ opacity: "var(--reveal, 1)" }} className="flex flex-col gap-1 @3xl:gap-2">
                        {card.icon && <span aria-hidden className="text-accent [&>svg]:size-5">{card.icon}</span>}
                        <h3 className="display text-lg @3xl:text-2xl">{card.title}</h3>
                        {card.text && <p className="text-xs leading-snug text-pretty text-muted @3xl:text-sm @3xl:leading-relaxed">{card.text}</p>}
                      </div>
                    )}
                    <span aria-hidden style={{ ...board(true), opacity: "calc(1 - var(--reveal, 1))" }} className="absolute -inset-px" />
                  </div>
                  <div
                    aria-hidden
                    style={{ ...board(false), transform: side.x ? "rotateY(180deg)" : "rotateX(180deg)" }}
                    className="absolute inset-0 grid place-items-center backface-hidden motion-reduce:hidden"
                  >
                    {i === 2 && print && (
                      <svg viewBox="0 0 300 150" className="absolute inset-0 size-full fill-[#5d3f20] font-sans" preserveAspectRatio="none">
                        <text x="24" y="122" fontSize="21" fontWeight="700">{print}</text>
                        <path d="M236 118v-32l-9 9-4-4 15-15 15 15-4 4-9-9v32zM262 118v-32l-9 9-4-4 15-15 15 15-4 4-9-9v32zM226 124h50v4h-50z" opacity=".85" />
                      </svg>
                    )}
                  </div>
                </div>
              );
            })}
            {sides.map((side, i) => (
              <div key={`flap-${i}`} data-part="flap" aria-hidden className="absolute top-0 left-0 transform-3d motion-reduce:hidden">
                <span style={board(true)} className="absolute inset-0 backface-hidden" />
                <span style={{ ...board(false), transform: "rotateY(180deg)" }} className="absolute inset-0 overflow-clip backface-hidden">
                  {!side.x && (
                    <span
                      style={{ [side.y > 0 ? "bottom" : "top"]: 0, transform: "scaleX(var(--tape, 0))" } as React.CSSProperties}
                      className="absolute inset-x-0 h-[17%] origin-left bg-accent opacity-90"
                    />
                  )}
                </span>
              </div>
            ))}
            <div data-part="product" className={cn(MIDDLE, "grid max-h-full place-self-center *:max-h-36 *:max-w-full *:object-contain @3xl:w-[78%] @3xl:*:max-h-72")}>
              {product}
            </div>
          </>
        </div>
      </div>
    </section>
  );
}
