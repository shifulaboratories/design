"use client";

/**
 * PopUpBook: a children's book on a table. Scrolling turns the pages, and a paper scene folds itself up out of each spread.
 *
 * Use when: a story has two to four parts, and a brand, school, publisher or charity wants to tell it with some charm.
 *
 * Usage:
 * ```tsx
 * <PopUpBook
 *   cover={<strong>The long way round</strong>}
 *   intro={{ title: "Once upon a Tuesday" }}
 *   spreads={[{ title: "We set sail", page: "#9ed3e6", layers: [{ art: <img src="/waves.svg" alt="" />, at: 0.6 }] }]}
 * />
 * ```
 */
import * as React from "react";
import { clamp, lerp } from "@/lib/motion";
import { ease, Story, type Chapter } from "@/lib/story";

export type PopUpLayer = {
  /** A picture that fills its box and is cut out along the top, like an SVG with no background. Its bottom edge is glued to the page. */
  art: React.ReactNode;
  /** Where it stands on the page, from 0 at the back to 1 at the front. */
  at: number;
  /** Width as a share of the open book. */
  width?: number;
  /** Where its middle is across the book, from 0 to 1. */
  x?: number;
  /** Height as a share of its width. */
  ratio?: number;
};

export type PopUpSpread = Chapter & {
  /** Colour of the two pages. */
  page: string;
  /** Pieces of the scene, back to front. */
  layers: PopUpLayer[];
};

export type PopUpBookProps = {
  /** What is printed on the front of the book. */
  cover: React.ReactNode;
  /** Text beside the closed book. */
  intro: Chapter;
  /** Two to four spreads. */
  spreads: PopUpSpread[];
  as?: "h1" | "h2" | "h3";
  /** How long the story takes, in screen heights. */
  screens?: number;
  className?: string;
};

/** Page height as a share of its width. */
const TALL = 0.86;

/** Stands up quickly, wobbles once and stays. */
const spring = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 2.4) * (1 - t) ** 2.2);

export function PopUpBook({ cover, intro, spreads, as, screens = 2 + spreads.length * 1.5, className }: PopUpBookProps) {
  const book = React.useRef<HTMLDivElement>(null);
  const count = spreads.length;
  /** When each leaf turns. The first is the cover. */
  const turns = React.useMemo(() => spreads.map((_, i) => ({ from: 0.05 + (i / count) * 0.9, to: 0.05 + ((i + 0.46) / count) * 0.9 })), [spreads, count]);

  const onProgress = React.useCallback(
    (p: number) => {
      const el = book.current;
      const stage = el?.parentElement;
      if (!el || !stage) return;
      const [sw, sh] = [stage.clientWidth, stage.clientHeight];
      // Beside the text on wide stages, below it on narrow ones. With reduced motion the stage is its own.
      const alone = getComputedStyle(stage.parentElement!).position === "relative";
      const wide = sw >= 768 && !alone;
      const space = alone ? { x: sw / 2, y: sh * 0.62, w: sw, h: sh } : wide ? { x: sw * 0.7, y: sh * 0.62, w: sw * 0.58, h: sh } : { x: sw / 2, y: sh * 0.76, w: sw, h: sh * 0.62 };
      const page = Math.min(space.w * 0.42, space.h * 0.5);
      const open = ease(p, turns[0].from, turns[0].to);
      el.style.setProperty("--page", `${page}px`);
      const near = lerp(1.12, 1, open);
      el.style.transform = `translate(${space.x}px, ${space.y}px) scale(${near}) rotateX(${lerp(38, 55, open)}deg) rotateZ(${lerp(-14, -4 + p * 9, open)}deg) translate(${-page * lerp(0.5, 0, open)}px, ${(-page * TALL) / 2}px)`;

      el.querySelectorAll<HTMLElement>("[data-leaf]").forEach((leaf, i) => {
        const { from, to } = turns[i];
        const t = ease(p, from, to);
        // Lifted a hair per sheet, so the pile has an order on both sides.
        leaf.style.transform = `translateZ(${lerp((count - i) * 1.6, (i + 1) * 1.6, t)}px) rotateY(${-180 * t}deg)`;
        leaf.style.setProperty("--dim", (Math.sin(t * Math.PI) * 0.28).toFixed(3));
      });
      el.querySelectorAll<HTMLElement>("[data-layer]").forEach((layer) => {
        const spread = Number(layer.dataset.layer), order = Number(layer.dataset.order);
        const { from, to } = turns[spread];
        const long = to - from, next = turns[spread + 1];
        const start = from + long * (0.8 + order * 0.07);
        const up = spring(clamp((p - start) / (long * 0.85)));
        const down = next ? ease(p, next.from - 0.012, next.from + long * 0.42) : 0;
        const stand = up * (1 - down);
        const shown = p > start && down < 0.985;
        layer.style.visibility = shown ? "visible" : "hidden";
        layer.style.transform = `translateZ(${count * 1.6 + 2}px) rotateX(${(-86 * stand).toFixed(2)}deg)`;
        layer.style.setProperty("--stand", clamp(stand).toFixed(3));
      });
    },
    [turns, count],
  );

  const paper = (color: string, spine: "left" | "right") => ({
    background: `linear-gradient(to ${spine === "left" ? "right" : "left"}, rgb(0 0 0 / 0.26), rgb(0 0 0 / 0.05) 7%, transparent 18%), ${color}`,
  });

  return (
    <Story
      chapters={[intro, ...spreads]}
      as={as}
      marks={[0, ...turns.map(({ from, to }) => (from + to) / 2)]}
      screens={screens}
      rest={1}
      label="A pop-up book. As its pages turn, paper scenes stand up from them"
      onProgress={onProgress}
      className={className}
    >
      <div className="absolute inset-0 overflow-clip" style={{ perspective: 1300, perspectiveOrigin: "60% 30%" }}>
        <div ref={book} className="absolute top-0 left-0 size-0 transform-3d">
          <Sheet className="-left-[calc(var(--page)*0.06)] rounded-lg bg-black opacity-25 blur-xl" style={{ transform: "translateZ(-3px) scale(1.08)" }} />
          <Sheet className="rounded-r-md" style={{ background: "var(--primary)", transform: "translateZ(-1px) scale(1.025, 1.04)", transformOrigin: "left" }} />
          <Sheet className="rounded-r-sm shadow-[2px_2px_0_#e9e2d4,4px_4px_0_#d8cfbe]" style={paper(spreads[count - 1].page, "left")} />
          {spreads.map((spread, i) => (
            <div key={i} data-leaf className="absolute top-0 left-0 h-[calc(var(--page)*0.86)] w-(--page) origin-left transform-3d">
              <div
                className={i ? "absolute inset-0 rounded-r-sm backface-hidden" : "absolute -inset-y-[2%] -right-[2.5%] left-0 grid place-items-center rounded-r-md bg-primary p-[8%] text-center text-primary-foreground backface-hidden"}
                style={i ? paper(spreads[i - 1].page, "left") : undefined}
              >
                {!i && cover}
                <span className="absolute inset-0 bg-black" style={{ opacity: "var(--dim, 0)" }} />
              </div>
              <div className="absolute inset-0 rounded-l-sm shadow-[2px_2px_0_#e9e2d4] backface-hidden" style={{ ...paper(spread.page, "right"), transform: "rotateY(180deg)", boxShadow: i ? undefined : "0 0 0 calc(var(--page) * 0.02) var(--primary)" }}>
                <span className="absolute inset-0 bg-black" style={{ opacity: "var(--dim, 0)" }} />
              </div>
            </div>
          ))}
          {spreads.map((spread, i) =>
            spread.layers.map(({ art, at, width = 0.9, x = 0.5, ratio = 0.4 }, k) => (
              <div
                key={`${i}-${k}`}
                data-layer={i}
                data-order={k}
                className="invisible absolute origin-bottom transform-3d"
                style={{
                  width: `calc(var(--page) * ${2 * width})`,
                  height: `calc(var(--page) * ${2 * width * ratio})`,
                  left: `calc(var(--page) * ${2 * (x - 0.5) - width})`,
                  top: `calc(var(--page) * ${TALL * lerp(0.1, 0.96, at) - 2 * width * ratio})`,
                }}
              >
                <div
                  className="absolute inset-x-[4%] top-full h-[24%] origin-top bg-linear-to-b from-black/35 to-transparent blur-[2px]"
                  style={{ transform: "rotateX(86deg) translateY(-2px)", opacity: "var(--stand, 0)" }}
                />
                <div className="absolute inset-0 drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)] *:block *:size-full">{art}</div>
              </div>
            )),
          )}
        </div>
      </div>
    </Story>
  );
}

/** One page lying flat on the right. */
function Sheet({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`absolute top-0 left-0 h-[calc(var(--page)*0.86)] w-(--page) ${className}`} style={style} />;
}
