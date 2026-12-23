"use client";

/**
 * The factory home page, told in one shot. The liquid logo melts into a tank, pours into moulds, gets
 * pressed into real components and rides a belt. The components land as a working page, which takes three
 * coats of paint, then leads a line of finished client sites out of the door.
 *
 * The machines and the liquid are drawn on one canvas. Everything with words on it is real HTML, laid on
 * top of the drawn slabs. timeline.ts says when each thing happens and machine.ts says where it is.
 */
import * as React from "react";
import { HoverLink as Link } from "@/components/site/hover-link";
import { ThemeScope } from "@/components/site/preview-theme";
import { clamp, lerp, phase, useReducedMotion, useScrollProgress } from "@/lib/motion";
import { follow, Scene, type SceneSetup } from "@/lib/scene";
import { createSolids } from "@/lib/solids";
import { getTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { between, lay, layoutBox, shoot, type Shot } from "./camera";
import { createLiquid } from "./liquid";
import { CRATE_BOX, moment, shots, type Plan } from "./machine";
import { Shop } from "./shop";
import { BUILD, COAT, coats, COATS, NEXT, SHIP, shipped, smooth, START, TOTAL } from "./timeline";

export type Made = { title: string; summary: string; image: string; href: string };
export type Line = { title: string; detail: string };

const looks = ["soft", "console", "cobalt", "editorial"].map(getTheme);
const p = (at: number) => at / TOTAL;
const from = (a: number, b: number) => phase(p(a), p(b));

/** When each line of the headline is on screen. */
const LINES = [
  [START + 0.02, 2.1],
  [2.22, 3.4],
  [3.52, 4.75],
] as const;

/** The edge of a coat of paint running down the page, `t` from 0 to 1, with drips that run ahead of the rest. */
function edge(t: number, shift: number, long: number) {
  if (t <= 0) return "polygon(0 0,0 0,0 0)";
  if (t >= 1) return "none";
  const points = ["0% 0%"];
  const reach = long * Math.min(1, t * 4);
  for (let i = 0; i <= 96; i++) {
    const u = i / 96;
    const drip = Math.max((0.5 + 0.5 * Math.sin(u * 19 + shift)) ** 3, 0.6 * (0.5 + 0.5 * Math.sin(u * 31 + shift * 2.3)) ** 4);
    points.push(`${(u * 100).toFixed(1)}% ${((t * (1 + long) - long + (0.12 * Math.sin(u * 6 + shift) + 0.88 * drip) * reach) * 100).toFixed(2)}%`);
  }
  return `polygon(${points.join(",")},100% 0%)`;
}

export function Factory({ title, description, lines, site, paint, order, made, command, children }: { title: string; description: string; lines: Line[]; site: string; paint: string; order: string; made: Made[]; command: React.ReactNode; children: React.ReactNode }) {
  const root = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const page = React.useRef<HTMLDivElement>(null);
  const story = React.useRef(0);
  const [bare, setBare] = React.useState(false);
  const reduced = useReducedMotion();
  /** Without motion, or without WebGL, the same content follows as plain sections. */
  const flat = reduced || bare;
  const [look, setLook] = React.useState(0);
  const [crate, setCrate] = React.useState(0);
  const [scene, setScene] = React.useState<"hero" | "line" | "page" | "ship">("hero");

  /** Shows the page partway between two looks: 1.5 is halfway through the second coat. */
  const coat = (at: number) => {
    page.current?.querySelectorAll<HTMLElement>("[data-coat]").forEach((el) => {
      const i = Number(el.dataset.coat);
      const t = clamp(at - i);
      const wet = el.dataset.wet !== undefined;
      // The liquid runs ahead, and the new look shows where it has gone past.
      const mine = wet ? clamp(t / 0.76) : clamp((t - 0.24) / 0.76);
      el.style.clipPath = edge(mine, i * 2 + (wet ? 0 : 1.1), wet ? 0.24 : 0.12);
      el.style.visibility = mine > 0 && !(wet && t >= 1) ? "visible" : "hidden";
    });
    setLook(Math.round(at));
  };

  const goTo = useScrollProgress(
    root,
    (progress) => {
      const at = progress * TOTAL;
      story.current = at;
      root.current?.style.setProperty("--p", progress.toFixed(5));
      if (reduced) return;
      coat(coats(at));
      setCrate(Math.round(shipped(at)));
      setScene(at < START ? "hero" : at < BUILD[1] - 0.2 ? "line" : at < SHIP[0] + 0.2 ? "page" : "ship");
    },
    "contain",
    { speed: 14, rest: 0 },
  );

  const setup = React.useMemo<SceneSetup>(
    () => (canvas, box, redraw) => {
      const solids = createSolids(canvas, { steps: 4 });
      const liquid = solids && createLiquid(canvas);
      if (!solids || !liquid) {
        setBare(true);
        return null;
      }
      const watch = follow(story, redraw);
      const layer = page.current!;
      const parts = [...layer.querySelectorAll<HTMLElement>("[data-coat='-1'] [data-part]")];
      const nav = layer.querySelector<HTMLElement>("[data-coat='-1'] [data-nav]")!;
      const base = layer.querySelector<HTMLElement>("[data-coat='-1'] > *")!;
      const crates = [...stage.current!.querySelectorAll<HTMLElement>("[data-crate]")];
      let plan: Plan | undefined;
      let key = "";
      let drawn = "";
      const resized = new ResizeObserver(() => (key = ""));
      resized.observe(layer);
      let splash = 9;
      let clock = 0;

      return {
        draw(f) {
          const at = reduced ? 0 : story.current;
          splash += f.dt;
          clock += f.dt;
          if (!plan || key !== `${f.width} ${f.height}`) {
            key = `${f.width} ${f.height}`;
            plan = { page: layoutBox(stage.current!, layer), parts: parts.map((el) => layoutBox(stage.current!, el)) };
          }
          const { page: sheet, parts: slots } = plan;
          // The finished page is plain HTML, so there is nothing to redraw until the scroll moves on.
          const frame = `${at} ${key} ${canvas.width} ${f.colors.background.css}`;
          if (!f.still && at >= BUILD[1] + 0.3 && frame === drawn) return;
          drawn = frame;
          if (!f.still) watch.stop();
          else if (!reduced) watch.still();
          const s = shots(f, plan);
          const path: [shot: Shot, from: number, to: number][] = [
            [s.pour, 0.15, START + 0.05],
            [s.press, 1.85, 2.3],
            [s.line, 3.25, 3.75],
            [s.gather, BUILD[0] - 0.1, BUILD[0] + 0.6],
            [s.page, BUILD[0] + 0.45, BUILD[1]],
            [s.ship, SHIP[0], SHIP[1]],
          ];
          const shot = path.reduce((a, [b, start, end]) => between(a, b, smooth(at, start, end)), s.hero);
          // The logo leans towards the pointer, and the whole factory with it a little.
          const near = 1 - clamp(at / 0.8);
          const lean = f.still ? 0 : f.pointer.over * near;
          const px = f.pointer.x / f.width - 0.5, py = f.pointer.y / f.height - 0.5;
          const camera = shoot(f, { ...shot, yaw: shot.yaw + (f.yaw * 0.25 + px * 0.12 * lean) * near, pitch: shot.pitch + (f.pitch * 0.25 + py * 0.06 * lean) * near });
          const sway = f.still ? 0 : Math.sin(f.time * 0.5) * 0.25;
          const m = moment(f, at, plan, shot.target[0], {
            splash,
            drip: clamp(((clock + 1.2) % 3.4) / 0.75) % 1,
            yaw: 0.25 + (f.yaw + px * 0.6 * lean) * near + sway,
            pitch: 0.1 + (f.pitch + py * 0.4 * lean) * near,
          });
          solids.draw(f, camera, m.solids, { floor: -1.17, center: m.center, reach: m.reach });
          liquid(f, camera, m.liquid);

          if (reduced) return;
          const done = at >= BUILD[1];
          const packing = at > SHIP[0];
          m.parts.forEach((face, i) => {
            const { style } = parts[i];
            style.visibility = face.cool > 0 ? "visible" : "hidden";
            style.transform = done ? "none" : lay(f, camera, slots[i], face.at, face.unit);
            const sweep = lerp(-25, 100, face.cool);
            style.maskImage = face.cool < 1 ? `linear-gradient(100deg,#000 ${sweep}%,transparent ${sweep + 25}%)` : "none";
          });
          layer.style.transform = packing ? lay(f, camera, sheet, m.page.at, m.page.unit) : "none";
          layer.style.visibility = m.page.at[0] > 24 ? "hidden" : "visible";
          const settled = smooth(at, BUILD[1] - 0.12, BUILD[1]);
          nav.style.opacity = String(settled);
          base.style.backgroundColor = `color-mix(in srgb, var(--background) ${settled * 100}%, transparent)`;
          m.crates.forEach((face, i) => {
            const { style } = crates[i];
            style.visibility = face.shown > 0 ? "visible" : "hidden";
            style.opacity = String(face.shown);
            style.transform = lay(f, camera, { x: 0, y: 0, ...CRATE_BOX }, face.at, face.unit);
          });
        },
        press() {
          splash = 0;
        },
        dispose() {
          watch.stop();
          resized.disconnect();
          solids.dispose();
          for (const el of [layer, base, nav, ...parts, ...crates]) for (const k of ["transform", "visibility", "opacity", "maskImage", "backgroundColor"] as const) el.style[k] = "";
        },
      };
    },
    [reduced],
  );

  const words = cn("pointer-events-none flex flex-col items-center gap-4 px-5 text-center landscape:items-start landscape:text-left", flat ? "relative mx-auto max-w-7xl py-16" : "absolute inset-x-0 bottom-0 mx-auto h-[36svh] max-w-7xl justify-start landscape:top-0 landscape:bottom-auto landscape:h-svh landscape:justify-center landscape:pt-14");
  const big = "display max-w-[11ch] text-[clamp(2.25rem,min(10vw,6.5svh),5.75rem)]! landscape:text-[clamp(2.25rem,min(5.8vw,13svh),5.75rem)]! text-balance";
  const small = "max-w-[34ch] text-pretty text-muted landscape:max-w-sm";
  /** Words come up as they arrive and go on up as they leave. */
  const show = (a: number, b: number): React.CSSProperties | undefined =>
    flat ? undefined : { opacity: `calc(${from(a, a + 0.14)} * (1 - ${from(b - 0.12, b)}))`, transform: `translateY(calc((1 - ${from(a, a + 0.2)}) * 3svh - ${from(b - 0.15, b)} * 3svh))` };

  return (
    // Runs up behind the site header, so the first screen is all scene.
    <div ref={root} style={{ "--p": 0, height: flat ? undefined : `${(TOTAL + 1) * 100}svh` } as React.CSSProperties} className="relative -mt-14 motion-reduce:h-auto!">
      <div id="built-by-shifu" aria-hidden className="absolute" style={{ top: `${(SHIP[1] + 0.15) * 100}svh` }} />
      <div ref={stage} className={cn("overflow-clip", flat ? "relative" : "sticky top-0 h-svh min-h-[34rem]")}>
        <div className={cn("inset-x-0 top-0", flat ? "absolute h-svh min-h-[34rem]" : "absolute h-full")}>
          {/* A furnace glow behind the logo. */}
          <div
            aria-hidden
            style={{ opacity: `calc(1 - ${from(0.3, 1.1)} * 0.65 - ${from(BUILD[0], BUILD[1])} * 0.35)` }}
            className="absolute top-[24%] left-1/2 size-[130vmin] -translate-1/2 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_24%,transparent),color-mix(in_oklab,var(--accent)_8%,transparent)_45%,transparent)] landscape:top-[34%] landscape:left-[68%]"
          />
          {!bare && (
            <div style={{ opacity: `calc(1 - ${from(BUILD[1] - 0.05, BUILD[1] + 0.3)} * 0.8 + ${from(...SHIP)} * 0.8)` }} className="absolute inset-0">
              <Scene label="A tiny factory under the Shifu logo in liquid. Click to splash the logo, drag to turn it." setup={setup} drag maxPitch={0.8} maxDpr={1.75} className="size-full rounded-none" />
            </div>
          )}
          {/* Keeps the words readable where the belt runs behind them. */}
          <div aria-hidden style={{ opacity: `calc(1 - ${from(BUILD[0], BUILD[0] + 0.5)} + ${from(...SHIP)})` }} className="pointer-events-none absolute inset-x-0 bottom-0 h-[46svh] bg-linear-to-t from-background from-65% to-transparent landscape:inset-y-0 landscape:right-auto landscape:h-auto landscape:w-[56%] landscape:bg-linear-to-r landscape:from-35%" />
        </div>

        <div
          onFocus={() => scene !== "hero" && !flat && window.scrollTo(0, 0)}
          style={flat ? undefined : { opacity: `calc(1 - ${from(0.25, 0.7)})`, transform: `translateY(calc(${from(0.1, 0.8)} * -6svh))` }}
          className={cn(words, flat && "h-svh min-h-[34rem] justify-end pb-[8svh] landscape:justify-center")}
        >
          <h1 className={big}>{title}</h1>
          <p className={small}>{description}</p>
          <div className={cn("flex flex-wrap justify-center gap-3", (scene === "hero" || flat) && "*:pointer-events-auto")}>{children}</div>
        </div>

        {lines.map((line, i) => (
          <div key={line.title} style={show(LINES[i][0], LINES[i][1])} className={cn(words, flat && "py-8")}>
            <h2 className={big}>{line.title}</h2>
            <p className={small}>{line.detail}</p>
          </div>
        ))}

        {/* The page. Its parts lie on the belt first, and this layout is where they end up. */}
        <div className={cn("pointer-events-none flex flex-col items-center gap-3 px-5 pt-[4.25rem] pb-4 md:justify-center md:gap-5 md:pt-20 md:pb-6", flat ? "relative" : "absolute inset-0")}>
          <div className="grid w-full shrink-0 text-center *:[grid-area:1/1]">
            <h2 style={show(5.15, COATS[0] + 0.05)} className="display text-[clamp(1.6rem,min(8.4vw,6svh),4.5rem)]! landscape:text-[clamp(2.1rem,min(6vw,9svh),4.5rem)]! text-balance">{site}</h2>
            <p style={show(COATS[0] + 0.1, SHIP[0] + 0.05)} className={cn("display text-[clamp(1.6rem,min(8.4vw,6svh),4.5rem)]! landscape:text-[clamp(2.1rem,min(6vw,9svh),4.5rem)]! text-balance", flat && "row-start-2!")}>{paint}</p>
          </div>
          <div
            ref={page}
            role="img"
            aria-label={`A gallery’s website made of five components, in the ${looks[look].name} theme`}
            className={cn("relative w-full max-w-md origin-top-left md:max-w-5xl", flat ? "h-[38rem]" : "min-h-0 flex-1 md:max-h-[36rem]")}
          >
            {looks.map((theme, i) => (
              <React.Fragment key={theme.slug}>
                {i > 0 && <div data-coat={i - 1} data-wet inert className="absolute inset-0 rounded-md bg-accent bg-linear-to-r from-white/10 via-transparent via-40% to-black/10" style={{ visibility: "hidden", zIndex: i }} />}
                <div inert data-coat={i - 1} className="absolute inset-0" style={i ? { visibility: "hidden", zIndex: i } : undefined}>
                  <ThemeScope theme={theme} className={cn("h-full rounded-md", i > 0 && "overflow-clip", !i && !flat && "bg-transparent bg-none [&_[data-part]]:invisible [&_[data-part]]:origin-top-left [&_[data-nav]]:opacity-0")}>
                    <Shop />
                  </ThemeScope>
                </div>
              </React.Fragment>
            ))}
          </div>
          <div style={flat ? undefined : { opacity: `calc(${from(5.6, 5.9)} * (1 - ${from(SHIP[0] - 0.1, SHIP[0] + 0.1)}))` }} className={cn("flex w-full flex-col items-center gap-2", (scene === "page" || flat) && "*:pointer-events-auto")} onFocus={() => scene !== "page" && goTo(p(COATS[0]))}>
            <div role="group" aria-label="Theme" className="flex flex-wrap justify-center gap-x-1">
              {looks.map((theme, i) => (
                <button
                  key={theme.slug}
                  type="button"
                  aria-pressed={look === i}
                  onClick={() => (flat ? coat(i) : goTo(p(i ? COATS[i - 1] + COAT + 0.08 : COATS[0] - 0.1)))}
                  className={cn(
                    "h-9 cursor-pointer px-2.5 text-sm sm:px-3 transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                    look === i ? "text-foreground underline decoration-accent decoration-2 underline-offset-8" : "text-muted hover:text-foreground",
                  )}
                >
                  {theme.name}
                </button>
              ))}
            </div>
            <div className={cn("w-full max-w-2xl", !flat && "[@media(max-height:43rem)]:hidden")}>{command}</div>
          </div>
        </div>

        {/* Finished client work, printed on the slabs that follow the page. */}
        {!flat &&
          made.slice(1).map((work) => (
            <div key={work.title} data-crate aria-hidden style={{ ...CRATE_BOX, visibility: "hidden" }} className="pointer-events-none absolute top-0 left-0 origin-top-left overflow-clip rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer */}
              <img src={work.image} alt="" width={1200} height={750} loading="lazy" decoding="async" className="size-full object-cover object-top" />
            </div>
          ))}

        <div
          onFocus={() => !flat && scene !== "ship" && goTo(p(SHIP[1] + 0.3))}
          style={flat ? undefined : { opacity: from(SHIP[0] + 0.3, SHIP[0] + 0.6), transform: `translateY(calc((1 - ${from(SHIP[0] + 0.3, SHIP[0] + 0.7)}) * 3svh))` }}
          className={cn(words, "gap-3 landscape:gap-[3svh]")}
        >
          <h2 className={big}>{order}</h2>
          <ul className="grid w-full max-w-md *:[grid-area:1/1]">
            {made.map((work, i) => (
              <li key={work.title} className={cn("transition-[opacity,transform] duration-300 motion-reduce:transition-none", flat ? "[grid-area:auto]! py-4" : crate === i ? "delay-150" : cn("opacity-0", crate > i ? "-translate-y-3" : "translate-y-3"))}>
                <Link
                  href={work.href}
                  onFocus={() => !flat && (crate !== i || story.current > TOTAL - 1) && goTo(p(i ? NEXT[i - 1] + 0.75 : SHIP[1] + 0.3))}
                  className={cn("group flex flex-col items-center gap-1.5 landscape:items-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent", (flat || (scene === "ship" && crate === i)) && "pointer-events-auto")}
                >
                  <h3 className="text-xl font-medium md:text-2xl!">
                    {work.title} <span aria-hidden className="inline-block text-accent transition-transform group-hover:translate-x-1 motion-reduce:transition-none">→</span>
                  </h3>
                  <p className="text-pretty text-muted">{work.summary}</p>
                  {flat && (
                    // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed; the Worker has no image optimizer
                    <img src={work.image} alt="" width={1200} height={750} loading="lazy" className="mt-2 w-full rounded-md" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

