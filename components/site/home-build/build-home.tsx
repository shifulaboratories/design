"use client";

/**
 * "Site builds itself", an alternative home page. One object all the way through: the liquid Shifu mark sets
 * as a keyboard, the keyboard types a headline, its case opens out into a page and its keys land as that
 * page's parts. The page turns over into other themes. Then the orange return key, now the main button,
 * grows until it is the last screen, which is about hiring Shifu.
 */
import * as React from "react";
import { buttonVariants } from "@/components/ui/button";
import { HoverLink as Link } from "@/components/site/hover-link";
import { clamp, lerp, phase, useReducedMotion, useScrollProgress } from "@/lib/motion";
import type { Vec3 } from "@/lib/solids";
import { getTheme, themeStyle, type Theme } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { BuiltPage, type Tile } from "./built-page";
import { ease, flightOf, keyIndex, PAGE } from "./flight";
import { KeysScene, type Landing } from "./keys-scene";
import { placeIn, spotIn, type Spot } from "./lens";
import { MarkScene } from "./mark-scene";

/** The story in screens of scrolling, one part after another. */
const LANDED = 1.24;
const FLY = [1.75, 4.6] as const;
const FLIPS = [5, 7.4] as const;
const GROW = [7.75, 8.6] as const;
const TOTAL = 9.1;
const part = (at: number, [a, b]: readonly [number, number]) => clamp((at - a) / (b - a));
const from = (a: number, b: number) => phase(a / TOTAL, b / TOTAL);

const looks = ["soft", "cobalt", "editorial", "shifu"].map(getTheme);
/** Shown under the headline in each look. */
const notes = ["A moment ago, this was a keyboard.", "Same parts. New theme.", "Every word, button and chart follows.", "And back to ours."];
const last = looks.length - 1;
/** Kept out of the component so React never puts the first look back. */
const ink = themeStyle(looks[0]);
/** Each look rests before the next one sweeps in. */
const lookAt = (p: number) => {
  const t = p * last, step = Math.min(last - 1, Math.floor(t));
  return step + clamp((t - step - 0.2) / 0.75);
};

function wear(el: HTMLElement, theme: Theme) {
  if (el.dataset.theme === theme.slug) return;
  el.dataset.theme = theme.slug;
  for (const [name, value] of Object.entries(themeStyle(theme)))
    if (name.startsWith("--")) el.style.setProperty(name, String(value));
    else el.style.colorScheme = String(value);
}

let swatch: CanvasRenderingContext2D | null = null;
/** A CSS colour as it looks on top of others, 0 to 1. */
function painted(...layers: string[]): Vec3 {
  swatch ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  for (const layer of layers) {
    swatch.fillStyle = layer;
    swatch.fillRect(0, 0, 1, 1);
  }
  const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

type Parts = {
  width: number;
  height: number;
  /** The top of the keyboard's spot. */
  above: number;
  keyed: { el: HTMLElement; index: number }[];
  flips: { el: HTMLElement; x: number; y: number }[];
  title: Spot | null;
  main: Spot | null;
};

export type Service = { title: string; summary: string; image: string; href: string };

export type BuildHomeProps = {
  title: string;
  description: string;
  /** Typed by the keyboard. It becomes the page's headline, unless the visitor types their own. */
  script: string;
  hint: string;
  wall: Tile[];
  browse: string;
  /** On the main button, then across the last screen. */
  action: string;
  pitch: string;
  services: Service[];
  contact: string;
  contactHref: string;
};

export function BuildHome({ title, description, script, hint, wall, browse, action, pitch, services, contact, contactHref }: BuildHomeProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const logo = React.useRef<HTMLDivElement>(null);
  const spot = React.useRef<HTMLDivElement>(null);
  const line = React.useRef<HTMLHeadingElement>(null);
  const flood = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const mark = React.useRef(0);
  const flight = React.useRef(0);
  const typing = React.useRef(false);
  const story = React.useRef(0);
  const landing = React.useRef<{ keys: (Landing | null)[]; page: Vec3 }>({ keys: [], page: [1, 1, 1] });
  const parts = React.useRef<Parts | null>(null);

  const [landed, setLanded] = React.useState(false);
  const [flown, setFlown] = React.useState(false);
  const [built, setBuilt] = React.useState(false);
  const [grown, setGrown] = React.useState(false);
  const [on, setOn] = React.useState(0);
  const [typed, setTyped] = React.useState("");

  /** Puts every part of the page where this moment of the story has it. */
  const place = React.useCallback((at: number) => {
    const p = parts.current;
    if (!p) return;
    const q = part(at, FLY), look = lookAt(part(at, FLIPS)), grow = part(at, GROW);

    for (const { el, index } of p.keyed) el.style.opacity = flightOf(index, q).down >= 1 ? "1" : "0";

    // The next look sweeps in from the top left corner. Each part turns over as the edge passes it.
    const step = Math.min(last - 1, Math.floor(look));
    const across = p.width + p.height, wide = across * 0.3;
    const edge = (look - step) * (across + wide) - wide / 2;
    stage.current!.querySelectorAll<HTMLElement>("[data-look]").forEach((el, i) => {
      const s = i <= step ? 2 * across : i === step + 1 ? Math.max(0, edge) : 0;
      el.style.clipPath = `polygon(0 0, ${s}px 0, 0 ${s}px)`;
      el.style.visibility = q >= PAGE && s > 0 ? "visible" : "hidden";
    });
    const move = 1 - ease(clamp((q - 0.12) / 0.38));
    for (const { el, x, y } of p.flips) {
      const u = clamp((edge - x - y) / wide + 0.5);
      wear(el, looks[u < 0.5 ? step : step + 1]);
      const turn = u <= 0 || u >= 1 ? "" : `perspective(60rem) rotateX(${(u < 0.5 ? -u : 1 - u) * 180}deg)`;
      if (el === line.current && p.title) {
        // Above the keyboard it is centred and in the site's own colours.
        const { x: cx, y: cy, width } = p.title;
        const text = (el.firstElementChild as HTMLElement).offsetWidth;
        const size = lerp(1, Math.min(p.width < 1024 ? 1.1 : 1.25, (p.width * 0.9) / text), move);
        const goal = [p.width / 2, Math.max(p.above - el.offsetHeight * 0.9 - 36, 56 + el.offsetHeight * 1.05)];
        const now = [cx - width / 2 + text / 2, cy];
        el.style.transform = `translate(${(goal[0] - now[0]) * move}px, ${(goal[1] - now[1]) * move}px) scale(${size}) ${turn}`;
        el.style.transformOrigin = `${text / 2}px 50%`;
        // It changes ink as the bright page comes up behind it.
        el.style.color = q < PAGE - 0.09 ? "#F1EFEA" : "";
      } else el.style.transform = turn;
      if ("fade" in el.dataset) el.style.opacity = String(clamp((q - 0.5) / 0.08));
    }

    // The main button goes down like the key it was, then grows over everything.
    if (p.main && flood.current) {
      const { x, y, width, height } = p.main;
      const open = ease(clamp((grow - 0.12) / 0.88));
      const main = p.keyed.find(({ el }) => "main" in el.dataset)?.el;
      if (main) main.style.transform = grow > 0 ? `scale(${1 - 0.08 * clamp(grow / 0.1)})` : "";
      const inset = [y - height / 2, p.width - x - width / 2, p.height - y - height / 2, x - width / 2].map((v) => `${v * (1 - open)}px`);
      // Closed, not hidden, so Tab can still reach what is inside and open it.
      flood.current.style.clipPath = grow > 0.12 ? `inset(${inset.join(" ")})` : "inset(50%)";
    }
  }, []);

  const goTo = useScrollProgress(
    root,
    (p) => {
      const at = p * TOTAL;
      story.current = at;
      mark.current = clamp(at / LANDED);
      flight.current = part(at, FLY);
      typing.current = at >= LANDED;
      root.current?.style.setProperty("--p", p.toFixed(4));
      place(at);
      setLanded(at >= LANDED);
      setFlown(at > FLY[0]);
      setBuilt(at >= FLY[1]);
      setOn(Math.round(lookAt(part(at, FLIPS))));
      setGrown(at > GROW[1] - 0.2);
    },
    "contain",
    { speed: 14, rest: 0 },
  );
  const scrollTo = (at: number) => goTo(at / TOTAL);

  // Finds out where everything belongs, again whenever the layout changes.
  React.useLayoutEffect(() => {
    const box = stage.current!;
    if (reduced) return;
    const measure = () => {
      const all = (name: string) => [...box.querySelectorAll<HTMLElement>(`[${name}]`)];
      const page = painted(looks[0].tokens.background);
      const keyed = all("data-key").map((el) => ({ el, index: keyIndex(el.dataset.key!) }));
      const flips = all("data-flip").map((el) => ({ el, ...placeIn(box, el) }));
      // Keys turn into parts in the first look, whatever look is on when this runs.
      flips.forEach(({ el }) => wear(el, looks[0]));
      const keys: (Landing | null)[] = [];
      for (const { el, index } of keyed) {
        // Small screens leave some parts out. Those keys fade away.
        if (!el.offsetWidth) continue;
        const css = getComputedStyle(el);
        const at = placeIn(box, el);
        const radius = Math.min(parseFloat(css.borderTopLeftRadius) || 0, at.height / 2, at.width / 2);
        keys[index] = { ...at, radius, color: painted(looks[0].tokens.background, looks[0].tokens.surface, css.backgroundColor) };
      }
      landing.current = { keys, page };
      const main = keyed.find(({ el }) => "main" in el.dataset);
      const board = spotIn(box, spot.current);
      parts.current = {
        width: box.clientWidth, height: box.clientHeight, above: board.y - board.height / 2, keyed, flips,
        title: line.current && placeIn(box, line.current),
        main: main ? placeIn(box, main.el) : null,
      };
      place(story.current);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(box);
    if (line.current) resize.observe(line.current);
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      resize.disconnect();
      parts.current = null;
    };
  }, [place, reduced]);

  // Without motion nothing scrolls by, so picking a look changes the whole page at once.
  const [still, setStill] = React.useState(0);
  const pick = (i: number) => {
    if (!reduced) return scrollTo(lerp(FLIPS[0], FLIPS[1], i / last) + (i ? 0 : -0.2));
    setStill(i);
    stage.current!.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => wear(el, looks[i]));
  };
  // A new letter moves the middle of the line.
  React.useLayoutEffect(() => {
    if (!reduced) place(story.current);
  }, [typed, place, reduced]);

  const shown = reduced ? still : on;
  const text = typed.trim() || (flown || reduced ? script : typed);

  return (
    // Runs up behind the site header, so the first screen is all scene.
    <div ref={root} style={{ "--p": 0, "--tall": TOTAL + 1 } as React.CSSProperties} className="-mt-14 h-[calc(var(--tall)*100svh)] motion-reduce:h-auto">
      <div key={String(reduced)} ref={stage} className="sticky top-0 h-svh min-h-[36rem] overflow-clip motion-reduce:static motion-reduce:h-auto">
        {/* The liquid mark. */}
        <div className="absolute inset-0 motion-reduce:relative motion-reduce:h-svh motion-reduce:min-h-[36rem]">
          <div
            aria-hidden
            style={{ opacity: `calc(1 - ${from(0.15, 0.7)})` }}
            className="absolute top-[34%] left-1/2 size-[150vmin] -translate-1/2 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_26%,transparent),color-mix(in_oklab,var(--accent)_9%,transparent)_45%,transparent)] md:top-1/2 md:left-[70%]"
          />
          <div className={cn("absolute inset-0 transition-opacity delay-300 duration-300", landed && "pointer-events-none opacity-0", flown && "invisible")}>
            <MarkScene flight={mark} logo={logo} keyboard={spot} className="size-full rounded-none" />
          </div>
          <div ref={logo} aria-hidden className="pointer-events-none absolute top-[34%] left-1/2 size-[min(74vw,40svh)] -translate-1/2 md:top-[52%] md:left-[70%] md:size-[min(44vw,70svh)]" />
          <div
            onFocus={() => mark.current > 0.3 && window.scrollTo(0, 0)}
            style={{ opacity: `calc(1 - ${from(0.1, 0.45)})`, transform: `translateY(calc(${from(0, 0.6)} * -16svh))` }}
            className="pointer-events-none relative mx-auto flex h-full max-w-7xl flex-col items-center justify-end gap-5 px-5 pb-[9svh] text-center md:items-start md:justify-center md:pt-14 md:pb-0 md:text-left"
          >
            <h1 className="display max-w-[10ch] text-[clamp(2.75rem,min(6.6vw,15svh),6.5rem)]! text-balance">{title}</h1>
            <p className="max-w-sm text-pretty text-muted md:text-lg">{description}</p>
            <div className={cn("flex flex-wrap justify-center gap-3", !landed && "*:pointer-events-auto")}>
              <button type="button" onClick={() => (reduced ? line.current?.scrollIntoView() : scrollTo(FLY[1] + 0.2))} className={buttonVariants({ size: "lg", className: "cursor-pointer text-sm" })}>
                See it built
              </button>
              <Link href="/components" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-sm" })}>
                Browse components
              </Link>
            </div>
          </div>
        </div>

        {/* The keyboard, over the page it turns into. */}
        <div
          onFocus={() => (story.current < LANDED || story.current > FLY[0]) && scrollTo(LANDED + 0.2)}
          className={cn("absolute inset-0 z-10 transition-opacity duration-300 motion-reduce:hidden", !landed && "opacity-0", (!landed || flown) && "pointer-events-none", built && "invisible")}
        >
          <KeysScene flight={flight} typing={typing} spot={spot} landing={landing} script={script} maxLength={20} onType={setTyped} className="size-full rounded-none bg-transparent" />
        </div>

        {/* The page. Each look has its own background, and the next one sweeps over the last. */}
        <div
          onFocus={() => (story.current < FLY[1] || story.current > GROW[0]) && scrollTo(story.current > GROW[0] ? FLIPS[1] + 0.2 : FLY[1] + 0.2)}
          className={cn("absolute inset-0 motion-reduce:pointer-events-auto motion-reduce:relative motion-reduce:h-svh motion-reduce:min-h-[44rem]", !built && "pointer-events-none", !landed && "motion-safe:opacity-0")}
        >
          {looks.map((look, i) => (
            <div
              key={look.slug}
              data-look=""
              aria-hidden
              data-theme={look.slug}
              style={themeStyle(look)}
              className={cn("invisible absolute inset-0 bg-background", i === shown && "motion-reduce:visible")}
            />
          ))}
          <div className="absolute inset-0">
            <BuiltPage
              first={looks[0]}
              looks={looks}
              on={shown}
              onPick={pick}
              note={notes[shown]}
              wall={wall}
              action={action}
              onAction={() => (reduced ? flood.current?.scrollIntoView() : scrollTo(GROW[1] + 0.3))}
              browse={browse}
              headline={
                <h2 ref={line} data-flip="" data-theme={looks[0].slug} style={ink} className="display relative z-10 whitespace-nowrap text-foreground">
                  {/* Long lines are set smaller, so they stay on one line. */}
                  <span style={{ "--letters": Math.max(8, text.length) } as React.CSSProperties} className="inline-block text-[min(2.5rem,calc((100vw-2.5rem)/var(--letters)/0.56))]! lg:text-[min(5rem,calc(min(100vw,80rem)*0.38/var(--letters)/0.56))]!">
                    {/* Holds the line's height before anything is typed. */}
                    {text || "\u200b"}
                    <span aria-hidden className={cn("ml-[0.06em] inline-block h-[0.78em] w-[0.07em] translate-y-[0.06em] bg-accent motion-reduce:hidden", (!landed || built) && "invisible")} />
                  </span>
                </h2>
              }
            />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-[calc(50%+1.5rem)] flex -translate-y-1/2 flex-col items-center motion-reduce:invisible motion-reduce:top-0 motion-reduce:translate-y-0">
          <div ref={spot} aria-hidden className="h-[clamp(14rem,min(54vw,100svh-20rem),44rem)] w-full max-w-7xl max-sm:h-80" />
        </div>
        <p style={{ opacity: `calc(${from(1.15, 1.3)} * (1 - ${from(1.75, 1.95)}))` }} className="pointer-events-none absolute inset-x-0 bottom-[9svh] px-5 text-center text-pretty text-muted motion-reduce:hidden md:text-lg">
          {hint}
        </p>

        {/* The main button, grown. */}
        <section
          ref={flood}
          id="built-by-shifu"
          onFocus={() => story.current < GROW[1] && scrollTo(GROW[1] + 0.3)}
          style={{ clipPath: "inset(50%)" }}
          className={cn("absolute inset-0 z-20 bg-accent text-accent-foreground motion-reduce:[clip-path:none]! motion-reduce:relative motion-reduce:pointer-events-auto motion-reduce:h-svh motion-reduce:min-h-[44rem]", !grown && "pointer-events-none")}
        >
          <div className="mx-auto flex h-full max-w-7xl flex-col justify-center gap-[2.6svh] px-5 pt-16 pb-6 md:gap-[4svh] md:px-8">
            <div style={{ opacity: from(8.2, 8.45) }} className="flex flex-col gap-3 motion-reduce:opacity-100! md:gap-5">
              <h2 className="display text-[clamp(2.5rem,min(8vw,15svh),8rem)]! leading-[0.94]! text-balance">{action}</h2>
              <p className="max-w-xl text-pretty md:text-lg [@media(max-height:620px)]:hidden">{pitch}</p>
            </div>
            {/* What Shifu builds, back as three keys, with the return key under them. */}
            <ul className="grid gap-[min(1rem,2.2svh)] md:grid-cols-3 md:gap-5">
              {services.map((service, i) => (
                <li
                  key={service.title}
                  style={{ transform: `translateY(calc((1 - ${from(8.25 + i * 0.08, 8.62 + i * 0.08)}) * 70svh))` }}
                  className="motion-reduce:transform-none!"
                >
                  <Link href={service.href} className={cn(keycap, "flex items-center gap-4 bg-background p-3 text-foreground md:h-full md:flex-col md:items-stretch md:gap-5 md:p-5")}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer */}
                    <img src={service.image} alt="" width={1200} height={750} loading="lazy" decoding="async" className="aspect-16/10 w-26 rounded-lg object-cover object-top md:h-[min(26svh,14rem)] md:w-full" />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-lg font-medium tracking-tight md:text-[1.75rem]">{service.title}</span>
                      <span className="text-sm leading-snug text-pretty text-muted md:text-base">{service.summary}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <a
              href={contactHref}
              style={{ translate: `0 calc((1 - ${from(8.5, 8.88)}) * 70svh)` }}
              className={cn(keycap, "flex items-center justify-between bg-foreground px-5 py-4 text-[clamp(1.25rem,3vw,2.25rem)] font-medium tracking-tight text-background motion-reduce:translate-none! md:px-8 md:py-6")}
            >
              {contact}
              <span aria-hidden>↵</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

/** A flat cap standing on a darker side, which goes down when pressed. */
const keycap =
  "rounded-2xl shadow-[0_8px_0_color-mix(in_oklab,var(--accent),black_45%)] transition-[box-shadow,margin] duration-100 hover:mt-[3px] hover:-mb-[3px] hover:shadow-[0_5px_0_color-mix(in_oklab,var(--accent),black_45%)] active:mt-[7px] active:-mb-[7px] active:shadow-[0_1px_0_color-mix(in_oklab,var(--accent),black_45%)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-foreground motion-reduce:transition-none";
