"use client";
/**
 * ExplodedChip: a processor that comes apart layer by layer as you scroll, with each part named and signals running between them.
 *
 * Use when: a hardware, infrastructure or AI page should show what is under the lid, or a product with four or five parts wants a dramatic teardown.
 *
 * Usage:
 * ```tsx
 * <ExplodedChip
 *   title="Five layers. One very fast answer."
 *   layers={[
 *     { title: "Lid", detail: "Pulls heat off the cores" },
 *     { title: "Cores", detail: "64 of them, side by side" },
 *     { title: "Bridge", detail: "Joins cores and memory" },
 *     { title: "Board", detail: "Power in, answers out" },
 *     { title: "Contacts", detail: "196 gold points" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp, useScrollScene } from "@/lib/motion";
import { Scene, follow, mix, seeded, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { createSolids, isDark, view, type Solid, type Vec3, type View } from "@/lib/solids";

export type ChipLayer = { title: string; detail?: string };

export type ExplodedChipProps = {
  title?: string;
  /** Top to bottom: lid, cores and memory, bridge, board, contacts. Rename them to tell your own story. */
  layers: [ChipLayer, ChipLayer, ChipLayer, ChipLayer, ChipLayer];
  /** How long the teardown lasts, in screen heights. */
  screens?: number;
  /** A ref from 0 (closed) to 1 (apart). Set it yourself to drive the teardown; the section then fills its parent. */
  progress?: React.RefObject<number>;
  /** Sets the chip inside a larger scene: gets its camera and returns the one to use, with anything to draw around it. Return null to draw nothing. */
  place?: (frame: SceneFrame, camera: View, progress: number) => { camera: View; solids?: Solid[]; /** How far shadows cover. */ reach?: number; /** Share of the floor shadow to keep. */ shadow?: number; /** Height of the floor. */ floor?: number; /** False leaves the chip itself out. */ chip?: boolean } | null;
  className?: string;
};

const smooth = (t: number) => t * t * (3 - 2 * t);
/** Height of each layer's middle when closed, top first. */
const closed = [0.42, 0.22, 0.08, -0.08, -0.24];
const opened = [2.55, 1.25, 0.05, -1.15, -2.3];

function createChip(outside?: React.RefObject<number>, place?: ExplodedChipProps["place"]) {
  let progress = 0;
  let redraw = () => {};
  const setup: SceneSetup = (canvas, root, again) => {
    const solids = createSolids(canvas);
    if (!solids) return null;
    redraw = again;
    const outer = outside && follow(outside, again);
    const labels = [...root.querySelectorAll<HTMLElement>("[data-layer]")];
    const lines = [...root.querySelectorAll<SVGLineElement>("line")];
    const random = seeded(21);
    const cores = Array.from({ length: 64 }, (_, i) => ({ x: (i % 8) - 3.5, z: Math.floor(i / 8) - 3.5, beat: random() * 6.28, rate: 0.8 + random() * 2 }));
    const parts = Array.from({ length: 44 }, () => ({ side: Math.floor(random() * 4), along: random() * 3.4 - 1.7, wide: 0.07 + random() * 0.1, tall: 0.05 + random() * 0.07 }));
    const sparks = Array.from({ length: 26 }, () => ({ x: (random() - 0.5) * 2, z: (random() - 0.5) * 2, off: random(), rate: 0.35 + random() * 0.4 }));
    let shown = progress;

    return {
      draw(f) {
        // Smooth over a mouse wheel's steps.
        if (f.still) outer?.still();
        shown = outside ? clamp(outside.current) : f.still ? progress : lerp(shown, progress, 1 - Math.exp(-f.dt * 12));
        const p = shown;
        const { accent, foreground } = f.colors;
        const dark = isDark(f);
        const black = { css: "", rgb: [0.07, 0.075, 0.09] as Vec3 };
        const silver = { css: "", rgb: [0.72, 0.74, 0.78] as Vec3 };
        const gold: Vec3 = [0.93, 0.7, 0.32];
        const board = mix(black, accent, 0.06);
        // Top to bottom, except that the contacts clear the board before it drops.
        const lift = (i: number) => smooth(clamp((p - [0.06, 0.18, 0.3, 0.4, 0.34][i]) / 0.34));
        const y = closed.map((from, i) => lerp(from, opened[i], lift(i)));
        const wake = clamp((p - 0.2) / 0.3);
        const boxes: Solid[] = [];
        const add = (at: Vec3, size: Vec3, color: Vec3, more: Partial<Solid> = {}) => boxes.push({ at, size, color, round: 0.03, ...more });

        // Lid: a stepped metal plate, with a mark cut into it.
        add([0, y[0], 0], [2.9, 0.2, 2.9], silver.rgb, { metal: 1, round: 0.07 });
        add([0, y[0] + 0.13, 0], [2.35, 0.1, 2.35], silver.rgb, { metal: 1, round: 0.04 });
        for (const [x, z, w, d] of [[0, 0, 0.74, 0.1], [0, 0, 0.1, 0.74]]) add([x, y[0] + 0.185, z], [w, 0.03, d], accent.rgb, { glow: 0.6, round: 0.015 });
        add([-0.95, y[0] + 0.185, 0.95], [0.12, 0.02, 0.12], mix(silver, black, 0.4).rgb, { round: 0.06 });

        // Cores, ringed by stacks of memory.
        add([0, y[1] - 0.04, 0], [1.62, 0.08, 1.62], mix(black, foreground, dark ? 0.12 : 0.05).rgb, { metal: 0.6 });
        for (const c of cores) {
          const beat = f.still ? 0.5 + 0.5 * Math.sin(c.beat) : 0.5 + 0.5 * Math.sin(f.time * c.rate * 2 + c.beat);
          const heat = wake * beat ** 2;
          add([c.x * 0.19, y[1] + 0.02, c.z * 0.19], [0.165, 0.06, 0.165], mix(mix(black, silver, 0.28), accent, 0.18 + heat * 0.82).rgb, { round: 0.02, glow: heat, metal: 0.4 });
        }
        for (const [x, z] of [[-1.13, -0.5], [-1.13, 0.5], [1.13, -0.5], [1.13, 0.5]])
          for (let k = 0; k < 4; k++) add([x, y[1] - 0.05 + k * lerp(0.055, 0.13, lift(1)), z], [0.42, 0.045, 0.82], mix(black, silver, k === 3 ? 0.55 : 0.3).rgb, { metal: 0.5, round: 0.015 });

        // Bridge: a thin plate crossed by bright traces.
        add([0, y[2], 0], [2.75, 0.05, 2.2], mix(black, accent, 0.24).rgb, { metal: 0.5, round: 0.02 });
        for (let k = 0; k < 9; k++) {
          const z = (k - 4) * 0.21;
          add([0, y[2] + 0.03, z], [2.45, 0.015, 0.022], gold, { metal: 0.8, round: 0.005 });
          const run = f.still ? (k * 0.37) % 1 : (f.time * (0.35 + (k % 3) * 0.12) + k * 0.37) % 1;
          if (wake > 0.05) add([(run - 0.5) * 2.4 * (k % 2 ? 1 : -1), y[2] + 0.042, z], [0.3, 0.02, 0.04], accent.rgb, { glow: 1, round: 0.01, opacity: wake < 0.95 ? wake : 1 });
        }

        // Board, with small parts round its edge.
        add([0, y[3], 0], [3.9, 0.14, 3.9], board.rgb, { metal: 0.15, round: 0.05 });
        for (let k = 0; k < 4; k++) add([k % 2 ? 0 : (k - 1) * 1.62, y[3] + 0.075, k % 2 ? (k - 2) * 1.62 : 0], k % 2 ? [3.3, 0.012, 0.03] : [0.03, 0.012, 3.3], gold, { metal: 0.7, round: 0.004 });
        for (const s of parts) {
          const [x, z] = [[s.along, 1.79], [s.along, -1.79], [1.79, s.along], [-1.79, s.along]][s.side];
          add([x, y[3] + 0.07 + s.tall / 2, z], s.side < 2 ? [s.wide, s.tall, 0.08] : [0.08, s.tall, s.wide], mix(black, silver, 0.45).rgb, { round: 0.012, metal: 0.4 });
        }

        // Contacts.
        for (let i = 0; i < 196; i++) add([((i % 14) - 6.5) * 0.265, y[4], (Math.floor(i / 14) - 6.5) * 0.265], [0.15, 0.13, 0.15], gold, { metal: 0.9, round: 0.065 });

        // Signals climbing through the gaps.
        const open = clamp((p - 0.62) / 0.2);
        if (open > 0)
          for (const s of sparks) {
            const run = f.still ? s.off : (f.time * s.rate + s.off) % 1;
            add([s.x, lerp(y[4], y[1], run), s.z], [0.025, 0.24, 0.025], accent.rgb, { glow: 1, round: 0.012, opacity: open * Math.sin(run * Math.PI) * 0.95 });
          }

        const wide = f.width > 640;
        const apart = smooth(clamp(p / 0.7));
        const own = view(f, {
          // Closed, it sits low to leave room for the title.
          target: [0, lerp(0.85, 0.1, apart), 0],
          width: wide ? lerp(6, 9.6, apart) : lerp(5.4, 6.6, apart),
          height: lerp(4.4, 6.6, apart),
          fit: [-2.1, 2.1].flatMap((x) => [-2.1, 2.1].flatMap((z): Vec3[] => [[x, y[0] + 0.3, z], [x, y[4] - 0.2, z]])),
          lens: 26,
          yaw: f.yaw - 0.78 + apart * 0.5 + (f.pointer.x / f.width - 0.5) * 0.25 * f.pointer.over,
          pitch: clamp(lerp(0.95, 0.42, apart) + f.pitch, 0.1, 1.3),
        });
        const placed = place ? place(f, own, p) : { camera: own };
        const camera = placed?.camera ?? own;
        solids.draw(f, camera, placed ? [...(placed.chip === false ? [] : boxes), ...(placed.solids ?? [])] : [], {
          reach: placed?.reach ?? lerp(2.9, 4, apart),
          floor: placed?.floor ?? lerp(-0.32, -2.7, apart),
          shadow: (dark ? 0.55 : 0.2) * (placed ? (placed.shadow ?? 1) : 0),
        });

        // Names slide in once their layer has room, with a line back to it.
        labels.forEach((el, i) => {
          const on = clamp((lift(i) - 0.55) / 0.35);
          const right = !wide || i % 2 === 0;
          const half = [1.45, 1.35, 1.38, 1.95, 1.85][i];
          let edge = right ? -Infinity : Infinity;
          let high = 0;
          for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
            const [x, at] = camera.project([sx * half, y[i], sz * half]);
            if (right ? x > edge : x < edge) [edge, high] = [x, at];
          }
          const w = el.offsetWidth;
          const inset = wide ? f.width * 0.05 : 12;
          const x = right ? f.width - inset - w : inset;
          // Held by its outer edge, so a name that changes length stays inside.
          const outer = (right ? f.width - inset : inset) + (right ? 1 : -1) * (1 - on) * 24;
          el.style.transform = `translate(${outer.toFixed(1)}px, ${high.toFixed(1)}px) translate(${right ? "-100%" : "0"}, -50%)`;
          el.style.opacity = on.toFixed(3);
          const line = lines[i];
          const end = right ? x - 10 : x + w + 10;
          const start = edge + (right ? 8 : -8);
          for (const [key, value] of Object.entries({ x1: start, y1: high, x2: lerp(start, right ? Math.max(end, start) : Math.min(end, start), on), y2: high })) line.setAttribute(key, value.toFixed(1));
          line.style.opacity = on ? "1" : "0";
        });
        root.style.setProperty("--closed", String(clamp(1 - p / 0.16)));
      },
      dispose() {
        outer?.stop();
        solids.dispose();
      },
    };
  };
  return {
    setup,
    seek(p: number) {
      progress = p;
      redraw();
    },
  };
}

export function ExplodedChip({ title, layers, screens = 3.2, progress, place, className }: ExplodedChipProps) {
  const ref = React.useRef<HTMLElement>(null);
  const [chip] = React.useState(() => createChip(progress, place));
  useScrollScene(ref, { rest: 1, onProgress: chip.seek });
  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--screens": screens } as React.CSSProperties}
      className={cn("bg-background text-foreground motion-reduce:h-auto", progress ? "h-full" : "h-[calc(var(--scroll-view,100svh)*var(--screens))]", className)}
    >
      <div className={cn("@container overflow-clip motion-reduce:static", progress ? "h-full" : "sticky top-0 h-[var(--scroll-view,100svh)]", "motion-reduce:h-[min(100svh,760px)]")}>
        <Scene label={title ?? "Exploded chip"} setup={chip.setup} drag maxPitch={0.4} stillTime={3} className="size-full rounded-none">
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full text-accent">
            {layers.map((layer) => <line key={layer.title} stroke="currentColor" strokeWidth="1.5" style={{ opacity: 0 }} />)}
          </svg>
          {title && (
            <h2
              style={{ opacity: "var(--closed, 1)", transform: "translateY(calc((1 - var(--closed, 1)) * -24px))" }}
              className="display pointer-events-none mx-auto max-w-3xl px-5 pt-[7%] text-center text-3xl text-balance motion-reduce:sr-only @2xl:text-5xl"
            >
              {title}
            </h2>
          )}
          <ol className="pointer-events-none">
            {layers.map((layer, i) => (
              <li key={layer.title} data-layer={i} style={{ opacity: 0 }} className="absolute top-0 left-0 max-w-[34cqw] rounded-[calc(var(--radius)*0.5)] border border-border bg-surface px-2 py-1 @2xl:max-w-52 @2xl:border-0 @2xl:bg-transparent @2xl:p-0 @2xl:backdrop-filter-none">
                <h3 className="truncate text-xs font-semibold tracking-tight @2xl:text-xl @2xl:whitespace-normal">{layer.title}</h3>
                {layer.detail && <p className="hidden text-sm text-muted @2xl:block">{layer.detail}</p>}
              </li>
            ))}
          </ol>
        </Scene>
      </div>
    </section>
  );
}
