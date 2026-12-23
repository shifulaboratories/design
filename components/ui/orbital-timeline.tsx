"use client";
/**
 * OrbitalTimeline: milestones as planets around a sun. Pick one and the camera flies to it and opens its details.
 *
 * Use when: showing a roadmap, launch plan or company history that people should explore rather than read top to bottom.
 *
 * Usage:
 * ```tsx
 * <OrbitalTimeline
 *   items={[
 *     { date: "Mar", title: "Private beta", description: "Forty teams, one shared channel.", status: "done" },
 *     { date: "Jun", title: "Public launch", description: "Open to everyone.", status: "now" },
 *     { date: "Sep", title: "Mobile app", description: "Everything, in your pocket.", status: "next" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { lerp } from "@/lib/motion";
import { Scene, alpha, begin2d, mix, rotate, seeded, type SceneColors, type SceneSetup } from "@/lib/scene";
import { isDark, view, type Vec3 } from "@/lib/solids";

export type OrbitalItem = {
  /** Date, quarter or version. */
  date: string;
  title: string;
  description?: string;
  /** Finished planets are solid, the current one glows and later ones are drawn as wireframes. */
  status?: "done" | "now" | "next";
};

export type OrbitalTimelineProps = {
  /** Oldest first. The first one circles closest to the sun. Three to eight work best. */
  items: OrbitalItem[];
  /** How fast the planets travel, 1 is normal. */
  speed?: number;
  /** What the timeline is about, for screen readers. */
  label?: string;
  className?: string;
};

const words = { done: "Done", now: "Happening now", next: "Coming up" };
const TAU = Math.PI * 2;

function createSystem(kinds: NonNullable<OrbitalItem["status"]>[], speed: number) {
  let chosen = -1;
  let redraw = () => {};
  const planets = kinds.map((kind, i) => ({
    kind,
    orbit: 1.35 + i * 0.72,
    size: [0.2, 0.27, 0.23, 0.33, 0.25, 0.3, 0.22, 0.28][i % 8],
    // Golden angle steps, so neighbours never line up.
    start: i * 2.4 + 0.9,
    pace: 0.3 / (1 + i * 0.42),
    ring: i % 4 === 3,
    lean: [0.3, -0.5, 0.15, 0.42][i % 4],
  }));
  const edge = planets.at(-1)!.orbit + 0.5;
  const random = seeded(7);
  const stars = Array.from({ length: 130 }, () => ({ x: random(), y: random(), size: 0.4 + random() ** 3 * 1.3, blink: random() * TAU, deep: 0.3 + random() * 0.7 }));

  const setup: SceneSetup = (canvas, root, again) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    redraw = again;
    const buttons = [...root.querySelectorAll<HTMLElement>("[data-planet]")];
    let clock = 0;
    let pace = 1;
    let zoom = chosen < 0 ? 0 : 1;
    let aim: Vec3 = [0, 0, 0];

    const tone = (colors: SceneColors, i: number) =>
      [mix(colors.muted, colors.foreground, 0.2), mix(colors.accent, colors.foreground, 0.12), mix(colors.muted, colors.accent, 0.45), mix(colors.surface, colors.foreground, 0.38)][i % 4];

    return {
      draw(f) {
        begin2d(ctx, f);
        const { accent, foreground, background } = f.colors;
        const dark = isDark(f);
        const ease = (from: number, to: number, rate: number) => (f.still ? to : lerp(from, to, 1 - Math.exp(-rate * f.dt)));
        pace = ease(pace, chosen >= 0 ? 0 : f.pointer.inside ? 0.35 : 1, 4);
        clock += f.dt * speed * pace;
        const where = planets.map((p): Vec3 => {
          const a = p.start + clock * p.pace;
          return [Math.cos(a) * p.orbit, 0, -Math.sin(a) * p.orbit];
        });
        const roomy = f.width > 560;
        zoom = ease(zoom, chosen >= 0 ? 1 : 0, 3.2);
        const goal = chosen >= 0 ? where[chosen] : ([0, 0, 0] as Vec3);
        aim = aim.map((v, k) => ease(v, goal[k], 3.6)) as Vec3;
        const pitch = Math.max(0.12, f.pitch + (f.pointer.y / f.height - 0.5) * 0.12 * f.pointer.over);
        const yaw = f.yaw + (f.pointer.x / f.width - 0.5) * 0.16 * f.pointer.over;
        const wide = lerp(edge * 2, roomy ? 4.6 : 3.4, zoom);
        // The whole system fits until the camera leaves for a planet.
        const rim = Array.from({ length: 12 }, (_, k) => {
          const a = (k / 12) * TAU;
          return [Math.cos(a) * edge, -0.2, Math.sin(a) * edge].map((v, n) => lerp(v, aim[n], zoom)) as Vec3;
        });
        const camera = view(f, { target: aim, width: wide, height: wide * 0.5, fit: rim, lens: 38, yaw, pitch });
        // Leave room for the card: beside the planet, or under it on a phone.
        ctx.save();
        const slide = [roomy ? -f.width * 0.19 * zoom : 0, roomy ? 0 : -f.height * 0.2 * zoom];
        const to = (p: Vec3) => {
          const [x, y, d] = camera.project(p);
          return [x + slide[0], y + slide[1], d];
        };
        /** Closer than this is beside or behind the camera. */
        const near = camera.project(aim)[2] * 0.15;
        /** Pixels per scene unit at a given distance. */
        const scale = (d: number) => f.height / 2 / Math.tan((38 * Math.PI) / 360) / d;

        for (const s of stars) {
          const drift = s.deep * 0.35;
          const x = (((s.x - (yaw + clock * 0.004) * 0.12 * drift - aim[0] * 0.02 * s.deep) % 1) + 1) % 1;
          ctx.globalAlpha = (dark ? 0.75 : 0.4) * (0.55 + 0.45 * Math.sin(s.blink + f.time * 1.3)) * s.deep;
          ctx.fillStyle = foreground.css;
          ctx.beginPath();
          ctx.arc(x * f.width, s.y * f.height, s.size, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Orbits, each with a bright tail behind its planet.
        ctx.lineCap = "round";
        planets.forEach((p, i) => {
          const a = p.start + clock * p.pace;
          let from = to([Math.cos(a) * p.orbit, 0, -Math.sin(a) * p.orbit]);
          for (let k = 1; k <= 96; k++) {
            const b = a - (k / 96) * TAU;
            const next = to([Math.cos(b) * p.orbit, 0, -Math.sin(b) * p.orbit]);
            const tail = Math.max(0, 1 - k / 40);
            const lit = p.kind === "next" ? 0 : tail ** 2;
            if ((p.kind !== "next" || k % 2) && from[2] > near && next[2] > near) {
              ctx.strokeStyle = lit ? alpha(mix(foreground, accent, lit), 0.16 + lit * 0.75) : alpha(foreground, 0.16);
              ctx.lineWidth = 1 + lit * (chosen === i ? 2.4 : 1.6);
              ctx.beginPath();
              ctx.moveTo(from[0], from[1]);
              ctx.lineTo(next[0], next[1]);
              ctx.stroke();
            }
            from = next;
          }
        });

        const drawSun = () => {
          const [x, y, d] = to([0, 0, 0]);
          if (d < near) return;
          const r = 0.5 * scale(d) * (1 + Math.sin(f.time * 1.6) * 0.015);
          const halo = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 4.4);
          halo.addColorStop(0, alpha(accent, dark ? 0.6 : 0.42));
          halo.addColorStop(0.3, alpha(accent, dark ? 0.2 : 0.14));
          halo.addColorStop(1, alpha(accent, 0));
          ctx.fillStyle = halo;
          ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
          const white = { css: "", rgb: [1, 1, 1] as Vec3 };
          const ball = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r);
          ball.addColorStop(0, mix(accent, white, 0.75).css);
          ball.addColorStop(0.55, mix(accent, white, 0.22).css);
          ball.addColorStop(1, accent.css);
          ctx.fillStyle = ball;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, TAU);
          ctx.fill();
        };

        const drawPlanet = (i: number) => {
          const p = planets[i];
          const [x, y, d] = to(where[i]);
          const el = buttons[i];
          if (d < near) {
            if (el) el.style.visibility = "hidden";
            return;
          }
          const r = p.size * scale(d);
          const paint = tone(f.colors, i);
          const lean = p.lean + 0.25;
          const ring = (front: boolean) => {
            if (!p.ring) return;
            ctx.strokeStyle = alpha(p.kind === "next" ? foreground : paint, p.kind === "next" ? 0.4 : 0.75);
            for (const [size, line] of [[1.62, 0.2], [2, 0.09]]) {
              ctx.lineWidth = p.kind === "next" ? 1 : r * line;
              ctx.beginPath();
              ctx.ellipse(x, y, r * size, r * size * 0.3, lean, front ? 0 : Math.PI, front ? Math.PI : TAU);
              ctx.stroke();
            }
          };
          ring(false);
          if (p.kind === "next") {
            // Not built yet: a wire globe.
            ctx.fillStyle = alpha(background, 0.92);
            ctx.beginPath();
            ctx.arc(x, y, r, 0, TAU);
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = alpha(foreground, 0.62);
            ctx.stroke();
            ctx.strokeStyle = alpha(foreground, 0.34);
            const turn = (clock * 0.5 + i) % (Math.PI / 3);
            ctx.beginPath();
            for (let k = 0; k < 3; k++) {
              const w = Math.abs(Math.cos(turn + (k * Math.PI) / 3)) * r;
              ctx.moveTo(x + Math.cos(lean) * w, y + Math.sin(lean) * w);
              ctx.ellipse(x, y, w, r, lean, 0, TAU);
            }
            for (const k of [-0.5, 0, 0.5]) {
              const w = Math.sqrt(1 - k * k) * r;
              const cx = x - Math.sin(lean) * k * r;
              const cy = y + Math.cos(lean) * k * r;
              ctx.moveTo(cx + Math.cos(lean) * w, cy + Math.sin(lean) * w);
              ctx.ellipse(cx, cy, w, w * 0.18, lean, 0, TAU);
            }
            ctx.stroke();
          } else {
            const sky = p.kind === "now" ? accent : paint;
            const air = ctx.createRadialGradient(x, y, r * 0.95, x, y, r * (p.kind === "now" ? 2.6 : 1.5));
            air.addColorStop(0, alpha(sky, 0.45));
            air.addColorStop(1, alpha(sky, 0));
            ctx.fillStyle = air;
            ctx.beginPath();
            ctx.arc(x, y, r * 2.6, 0, TAU);
            ctx.fill();

            ctx.save();
            ctx.beginPath();
            ctx.arc(x, y, r, 0, TAU);
            ctx.clip();
            ctx.fillStyle = p.kind === "now" ? accent.css : paint.css;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
            // Bands of cloud, bowed by the tilt.
            const mark = seeded(i + 3);
            ctx.translate(x, y);
            ctx.rotate(lean);
            for (let k = -4; k < 5; k++) {
              ctx.strokeStyle = alpha(mark() > 0.5 ? background : foreground, 0.08 + mark() * 0.2);
              ctx.lineWidth = r * (0.06 + mark() * 0.16);
              ctx.beginPath();
              ctx.ellipse(0, k * r * 0.24, r * 1.15, r * 0.26, 0, 0.1, Math.PI - 0.1);
              ctx.stroke();
            }
            ctx.restore();
            // Lit from the sun: bright on that side, night on the other.
            const at = where[i];
            const light = rotate(-at[0] / p.orbit, 0, -at[2] / p.orbit, yaw, pitch);
            const reach = 0.75 + Math.max(0, -light[2]) * 0.7;
            const lx = x + light[0] * r * reach;
            const ly = y - light[1] * r * reach;
            const day = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * (1.75 + Math.max(0, light[2]) * 0.9));
            day.addColorStop(0, "rgb(255 255 255 / 0.55)");
            day.addColorStop(0.35, "rgb(255 255 255 / 0.05)");
            day.addColorStop(0.62, "rgb(0 0 0 / 0.22)");
            day.addColorStop(1, `rgb(0 0 0 / ${dark ? 0.82 : 0.6})`);
            ctx.fillStyle = day;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, TAU);
            ctx.fill();
          }
          ring(true);
          if (p.kind === "now" || chosen === i) {
            const beat = f.still ? 0.35 : (f.time * 0.55) % 1;
            for (const wave of chosen === i ? [0.18] : [beat]) {
              ctx.strokeStyle = alpha(accent, chosen === i ? 0.95 : (1 - wave) * 0.8);
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(x, y, r * (1.15 + wave * 1.4), 0, TAU);
              ctx.stroke();
            }
          }
          if (el) {
            const area = Math.max(44, r * 2.3);
            Object.assign(el.style, {
              transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`,
              width: `${area.toFixed(0)}px`,
              height: `${area.toFixed(0)}px`,
              zIndex: String(Math.round(1000 - d * 10)),
              visibility: x > -20 && x < f.width + 20 && y > -20 && y < f.height + 20 ? "visible" : "hidden",
            });
          }
        };

        // Far to near, so planets pass behind the sun and each other.
        [-1, ...planets.keys()].sort((a, b) => to(b < 0 ? [0, 0, 0] : where[b])[2] - to(a < 0 ? [0, 0, 0] : where[a])[2]).forEach((i) => (i < 0 ? drawSun() : drawPlanet(i)));
        ctx.restore();
      },
    };
  };
  return {
    setup,
    choose(i: number) {
      chosen = i;
      redraw();
    },
  };
}

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function OrbitalTimeline({ items, speed = 1, label = "Timeline", className }: OrbitalTimelineProps) {
  const kinds = items.map((item) => item.status ?? "done").join();
  const system = React.useMemo(() => createSystem(kinds.split(",") as NonNullable<OrbitalItem["status"]>[], speed), [kinds, speed]);
  const [open, setOpen] = React.useState(-1);
  const root = React.useRef<HTMLDivElement>(null);
  const go = (i: number) => {
    setOpen(i);
    system.choose(i);
  };
  const close = () => {
    root.current?.querySelectorAll<HTMLElement>("[data-planet]")[open]?.focus({ preventScroll: true });
    go(-1);
  };
  const item = items[open];
  const round = cn("grid size-9 cursor-pointer place-items-center rounded-control border border-border text-foreground transition-colors hover:bg-surface-2 aria-disabled:cursor-default aria-disabled:opacity-40 motion-reduce:transition-none", focus);

  return (
    <div
      ref={root}
      className={cn("@container w-full max-w-4xl text-foreground", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open >= 0) close();
      }}
    >
      <style href="sd-orbital-timeline" precedence="default">{`
        @keyframes sd-orbital-card { from { opacity: 0; transform: translateY(12px) scale(0.97); } }
      `}</style>
      <Scene label={`${label}. Drag or use the arrow keys to look around.`} setup={system.setup} drag yaw={0.35} pitch={0.5} maxPitch={1.2} className="aspect-[4/5] w-full @xl:aspect-[16/10] [&_canvas]:mask-[linear-gradient(to_right,transparent,#000_9%,#000_91%,transparent)]">
        <ol>
          {items.map((it, i) => (
            <li key={`${it.date} ${it.title}`}>
              <button
                type="button"
                data-planet={i}
                aria-expanded={open === i}
                onClick={() => (open === i ? close() : go(i))}
                className="group/planet absolute top-0 left-0 cursor-pointer rounded-full outline-none"
              >
                <span
                  className={cn(
                    "absolute top-full left-1/2 -translate-x-1/2 rounded-[calc(var(--radius)*0.5)] border border-border bg-surface px-2 py-1 text-xs whitespace-nowrap shadow-ui transition-colors group-hover/planet:border-accent motion-reduce:transition-none",
                    "group-focus-visible/planet:outline-2 group-focus-visible/planet:outline-offset-2 group-focus-visible/planet:outline-accent",
                    open >= 0 && "sr-only",
                  )}
                >
                  <span className="font-medium">{it.date}</span>
                  <span className="sr-only @xl:not-sr-only @xl:whitespace-nowrap!"> {it.title}</span>
                  <span className="sr-only">, {words[it.status ?? "done"]}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        {item && (
          <div
            className="absolute inset-x-3 bottom-3 z-[1100] cursor-auto rounded-ui border border-border bg-surface p-5 shadow-ui select-text @xl:inset-x-auto @xl:top-1/2 @xl:right-[6%] @xl:bottom-auto @xl:w-72 @xl:-translate-y-1/2"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-muted">
                <span aria-hidden className={cn("size-2 rounded-full", item.status === "next" ? "border border-foreground" : item.status === "now" ? "bg-accent" : "bg-foreground")} />
                {words[item.status ?? "done"]}
              </p>
              <button type="button" onClick={close} aria-label="Back to all" className={cn(round, "-mt-2 -mr-2 border-transparent")}>
                <X aria-hidden className="size-4" />
              </button>
            </div>
            {/* Only the text is replaced, so the arrow buttons keep their focus. */}
            <div aria-live="polite">
              <div key={open} style={{ animation: "sd-orbital-card 420ms cubic-bezier(0.2, 0.9, 0.3, 1) both" }} className="motion-reduce:animate-none!">
              <p className="display mt-2 text-3xl">{item.date}</p>
              <h3 className="mt-2 text-lg font-semibold tracking-tight">{item.title}</h3>
              {item.description && <p className="mt-1 text-sm leading-relaxed text-muted">{item.description}</p>}
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button type="button" aria-label="Previous" aria-disabled={open === 0} onClick={() => open > 0 && go(open - 1)} className={round}>
                <ArrowLeft aria-hidden className="size-4" />
              </button>
              <button type="button" aria-label="Next" aria-disabled={open === items.length - 1} onClick={() => open < items.length - 1 && go(open + 1)} className={round}>
                <ArrowRight aria-hidden className="size-4" />
              </button>
              <span className="ml-auto text-sm text-muted tabular-nums">{`${open + 1} of ${items.length}`}</span>
            </div>
          </div>
        )}
      </Scene>
    </div>
  );
}
