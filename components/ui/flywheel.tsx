"use client";
/**
 * Flywheel: a turbine of metal blades that gains speed as people scroll, lighting each stage of your growth loop as it passes.
 *
 * Use when: explaining a loop that feeds itself, like how customers bring more customers.
 *
 * Usage:
 * ```tsx
 * <Flywheel
 *   stages={[
 *     { title: "Attract", description: "Useful tools bring people in." },
 *     { title: "Delight", description: "Good work gets talked about." },
 *     { title: "Refer", description: "Happy clients send the next ones." },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp } from "@/lib/motion";
import { Scene, mix, type SceneSetup } from "@/lib/scene";
import { apply, compose, createSolids, isDark, spin, view, type Solid, type Vec3 } from "@/lib/solids";

export type FlywheelStage = { title: string; description?: string };

export type FlywheelProps = {
  /** Three to six stages, in the order the wheel passes them. */
  stages: FlywheelStage[];
  /** How much each scroll pushes the wheel, 1 is normal. */
  push?: number;
  /** What the loop is, for screen readers. */
  label?: string;
  className?: string;
};

const TAU = Math.PI * 2;
const BLADES = 72;
const wrap = (a: number) => ((a % TAU) + TAU) % TAU;

const wheel =
  (count: number, push: number): SceneSetup =>
  (canvas, root) => {
    const solids = createSolids(canvas);
    if (!solids) return null;
    const box = root.parentElement!;
    const labels = [...box.querySelectorAll<HTMLElement>("[data-stage]")];
    const meter = box.querySelector<HTMLElement>("[data-meter]");
    const speedText = box.querySelector<HTMLElement>("[data-speed]");
    const events = new AbortController();
    const tops = new WeakMap<Element, number>();
    let shove = 0;
    // Any box the wheel scrolls in counts, even while the wheel itself is pinned.
    window.addEventListener(
      "scroll",
      ({ target }) => {
        const el = target instanceof Element ? target : document.scrollingElement;
        if (!el?.contains(root)) return;
        shove += Math.abs(el.scrollTop - (tops.get(el) ?? el.scrollTop));
        tops.set(el, el.scrollTop);
      },
      { capture: true, passive: true, signal: events.signal },
    );

    let angle = 0;
    let speed = 0;
    let heat = 0;
    let turned = 0;
    let lit = -1;
    return {
      draw(f) {
        speed = Math.min(9, speed + shove * 0.0052 * push) * Math.exp(-f.dt * 0.55);
        shove = 0;
        const drag = f.yaw - turned;
        turned = f.yaw;
        speed = Math.min(9, speed + Math.abs(drag) * 0.5);
        angle += (0.35 + speed) * f.dt + Math.abs(drag);
        if (f.still) angle = 1.1;
        heat = f.still ? 0.45 : lerp(heat, clamp(speed / 6), 1 - Math.exp(-f.dt * 5));

        const { accent, surface, foreground } = f.colors;
        const dark = isDark(f);
        const steel = mix(surface, foreground, dark ? 0.5 : 0.32);
        const boxes: Solid[] = [];
        for (let i = 0; i < BLADES; i++) {
          const a = (i / BLADES) * TAU;
          // Distance behind the bright blade: the trail grows with speed until the ring is full.
          const behind = wrap(a - 0) / TAU;
          const trail = Math.exp(-behind * lerp(9, 0.7, heat));
          const at = -a + angle;
          const open = 0.5 + heat * 0.55;
          const turn = compose(spin([0, 1, 0], at), spin([1, 0, 0], open));
          const tall = 0.62 + trail * 0.34 + heat * 0.2;
          boxes.push({
            at: apply(spin([0, 1, 0], at), [2.05 + heat * 0.12, trail * 0.12, 0]),
            size: [1.05, tall, 0.065],
            round: 0.03,
            turn,
            color: mix(steel, accent, clamp(trail * 1.25)).rgb,
            glow: trail * (dark ? 0.75 : 0.5),
            metal: 0.85,
          });
        }
        const whole = spin([0, 1, 0], angle);
        // The hub: stacked discs, faked with three crossed bars each.
        for (const [r, y, h, tone] of [[1.36, -0.05, 0.34, 0.12], [0.92, 0.2, 0.2, 0.3], [0.42, 0.4, 0.26, 1]] as const)
          for (let k = 0; k < 12; k++) {
            const t = compose(whole, spin([0, 1, 0], (k / 12) * Math.PI));
            boxes.push({ at: [0, y, 0], size: [r * 2, h, r * 0.27], round: 0.03, turn: t, color: (tone === 1 ? accent : mix(steel, foreground, tone)).rgb, metal: 0.8, glow: tone === 1 ? 0.3 + heat * 0.5 : 0 });
          }
        const tip = clamp(f.pitch, 0.35, 1.2) + (f.pointer.y / f.height - 0.5) * 0.12 * f.pointer.over;
        const camera = view(f, { width: f.width > 660 ? 9.4 : 6.6, height: 5.7, lens: 28, yaw: (f.pointer.x / f.width - 0.5) * 0.24 * f.pointer.over, pitch: tip, target: [0, -0.1, 0] });
        solids.draw(f, camera, boxes, { reach: 3.6, floor: -0.75 });

        const now = Math.floor((wrap(angle) / TAU) * count) % count;
        if (now !== lit) labels.forEach((el, i) => (el.dataset.on = String(i === now)));
        lit = now;
        // Stage names stand still while the wheel turns under them.
        labels.forEach((el, i) => {
          const a = ((i + 0.5) / count) * TAU;
          const p: Vec3 = [Math.cos(a) * 4.3, 0, -Math.sin(a) * (Math.sin(a) > 0 ? 4.6 : 3.7)];
          const [x, y] = camera.project(p);
          // Kept inside the frame, whatever its width.
          const half = el.offsetWidth / 2 + 8;
          el.style.setProperty("--x", `${clamp(x, half, f.width - half).toFixed(1)}px`);
          el.style.setProperty("--y", `${y.toFixed(1)}px`);
        });
        if (meter) meter.style.transform = `scaleX(${(0.06 + heat * 0.94).toFixed(3)})`;
        if (speedText) speedText.textContent = `${(1 + heat * 9).toFixed(1)}×`;
      },
      dispose() {
        events.abort();
        solids.dispose();
      },
    };
  };

export function Flywheel({ stages, push = 1, label = "Growth flywheel", className }: FlywheelProps) {
  const setup = React.useMemo(() => wheel(stages.length, push), [stages.length, push]);
  return (
    <div className={cn("@container relative w-full max-w-4xl text-foreground", className)}>
      <Scene label={`${label}. Scroll, or use the left and right arrow keys, to spin it.`} setup={setup} drag pitch={0.62} maxPitch={1.2} stillTime={3} className="aspect-square w-full @2xl:aspect-[16/10]" />
      <ol className="mt-4 grid gap-2 @2xl:pointer-events-none @2xl:absolute @2xl:inset-0 @2xl:mt-0 @2xl:block">
        {stages.map((stage, i) => (
          <li
            key={stage.title}
            data-stage={i}
            className={cn(
              "group/stage rounded-ui border border-border bg-surface px-4 py-3 shadow-ui transition-[border-color,scale] duration-300 data-[on=true]:border-accent motion-reduce:transition-none",
              "@2xl:absolute @2xl:top-0 @2xl:left-0 @2xl:w-52 @2xl:translate-x-[calc(var(--x,0px)-50%)] @2xl:translate-y-[calc(var(--y,0px)-50%)] @2xl:data-[on=true]:scale-105",
            )}
          >
            <h3 className="flex items-center gap-2 font-semibold tracking-tight">
              <span aria-hidden className="size-2 rounded-full bg-foreground/25 transition-colors duration-300 group-data-[on=true]/stage:bg-accent motion-reduce:transition-none" />
              {stage.title}
            </h3>
            {stage.description && <p className="mt-0.5 text-sm text-muted">{stage.description}</p>}
          </li>
        ))}
      </ol>
      <div aria-hidden className="pointer-events-none absolute top-3 left-3 flex items-center gap-3 text-sm">
        <span data-speed className="w-12 font-semibold tabular-nums">1.0×</span>
        <span className="h-1.5 w-24 overflow-hidden rounded-full bg-foreground/12">
          <span data-meter className="block size-full origin-left rounded-full bg-accent" style={{ transform: "scaleX(0.06)" }} />
        </span>
      </div>
    </div>
  );
}
