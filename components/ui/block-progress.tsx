"use client";
/**
 * BlockProgress: a wall built from a hundred blocks, one for each percent. Blocks drop in glowing and cool off, and when the wall is whole they flip over in a wave and show a check.
 *
 * Use when: an import, export, upload or build reports real progress and takes long enough for someone to watch.
 *
 * Usage:
 * ```tsx
 * <BlockProgress value={done} label="Importing 4,200 contacts" doneLabel="All contacts imported" />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp } from "@/lib/motion";
import { Scene, mix, seeded, type SceneSetup } from "@/lib/scene";
import { createSolids, isDark, spin, view, type Solid, type Vec3 } from "@/lib/solids";

export type BlockProgressProps = {
  /** 0 to 100. */
  value: number;
  /** What is being worked on. */
  label: string;
  /** Replaces the label at 100. */
  doneLabel?: string;
  /** Hides the words and number under the wall. They are still read out. */
  hideText?: boolean;
  className?: string;
};

const SIDE = 10;
const FALL = 0.42;

/** The check, seen from the front, top row first. */
const mark = [
  "..........",
  "..........",
  "........##",
  ".......###",
  "##....###.",
  "###..###..",
  ".######...",
  "..####....",
  "...##.....",
  "..........",
];

/** Blocks fill a row before starting the next, but land in a shuffled order within it. */
const places = (() => {
  const random = seeded(7);
  return Array.from({ length: SIDE }, (_, row) =>
    Array.from({ length: SIDE }, (_, column) => ({ column, row, sort: random(), shade: random(), check: mark[SIDE - 1 - row][column] === "#" })).sort((a, b) => a.sort - b.sort),
  ).flat();
})();

function createWall() {
  let value = 0;
  let redraw = () => {};
  const setup: SceneSetup = (canvas, _root, again) => {
    const solids = createSolids(canvas);
    if (!solids) return null;
    redraw = again;
    /** Seconds since each block was let go, or -1 before that. */
    const age = places.map(() => -1);
    /** 1 is there, 0 is gone. Only moves when progress goes backwards. */
    const size = places.map(() => 1);
    let started = false;
    let wait = 0;
    let done = -1;
    let turn = 0;
    let hit = 100;
    return {
      press: () => void (hit = 0),
      draw(f) {
        const count = Math.floor(clamp(value, 0, 100));
        // What is already done when it first appears is simply there.
        if (!started || f.still) for (let i = 0; i < count; i++) age[i] = f.still && count < 100 ? FALL + (count - i) * 0.055 : 9;
        started = true;
        wait -= f.dt;
        hit += f.dt;
        const next = age.findIndex((a) => a < 0);
        const behind = next < 0 ? 0 : count - next;
        if (behind > 0 && wait <= 0) {
          // Several at once when progress jumps, so it never lags far.
          for (let k = 0; k < Math.ceil(behind / 14); k++) {
            age[next + k] = 0;
            size[next + k] = 1;
          }
          wait = behind > 5 ? 0.03 : 0.09;
        }
        places.forEach((_, i) => {
          if (i >= count) {
            size[i] = f.still ? 0 : damp(size[i], 0, 14, f.dt);
            if (size[i] < 0.03 || age[i] < 0) age[i] = -1;
          } else if (age[i] >= 0) {
            size[i] = f.still ? 1 : damp(size[i], 1, 14, f.dt);
            age[i] += f.dt;
          }
        });
        const whole = count === 100 && age.every((a) => a > FALL + 0.25);
        done = !whole ? -1 : f.still ? 9 : done < 0 ? 0 : done + f.dt;
        turn = f.still ? Number(whole) : damp(turn, whole ? 1 : 0, 2.6, f.dt);

        const { accent, foreground, surface } = f.colors;
        const dark = isDark(f);
        const cool = (shade: number) => (dark ? mix(surface, foreground, 0.2 + shade * 0.14) : mix(surface, foreground, 0.8 - shade * 0.16)).rgb;
        const boxes: Solid[] = [{ at: [0, -0.3, 0], size: [11.4, 0.5, 3], round: 0.22, color: (dark ? mix(surface, foreground, 0.12) : mix(surface, foreground, 0.1)).rgb, metal: 0.2 }];
        places.forEach(({ column, row, shade, check }, i) => {
          if (age[i] < 0) {
            // The still version has the next two on their way down.
            if (!f.still || i >= count + 2 || count === 0) return;
          }
          const t = f.still && age[i] < 0 ? -1 : age[i];
          const air = t < 0 ? 1.6 + (i - count) * 1.7 : Math.max(0, 1 - (t / FALL) ** 2) * (14 - row * 0.6);
          const landed = t - FALL;
          const bounce = landed > 0 && !f.still ? Math.abs(Math.sin(landed * 15)) * Math.exp(-landed * 11) * 0.5 : 0;
          const squash = landed > 0 && !f.still ? Math.exp(-landed * 16) * 0.3 : 0;
          const heat = t < 0 ? 1 : clamp(1.15 - Math.max(0, landed) * 0.85);

          const far = Math.hypot(column - 3.6, row - 2.4);
          const over = done < 0 ? 0 : clamp((done - far * 0.075) / 0.62);
          const eased = over < 0.5 ? 4 * over ** 3 : 1 - (-2 * over + 2) ** 3 / 2;
          const wave = Math.exp(-(((hit * 13 - Math.hypot(column - 4.5, row - 4.5) - 1) / 1.4) ** 2)) * 0.8;
          const shown = over > 0.5;
          const color: Vec3 = shown ? (check ? accent.rgb : cool(shade)) : mix({ css: "", rgb: cool(shade) }, accent, heat).rgb;
          boxes.push({
            at: [column - 4.5, row + 0.5 - squash / 2 + air + bounce, Math.sin(over * Math.PI) * 1.6 + (check ? eased * 0.5 : 0) + wave],
            size: [0.95 * size[i] * (1 + squash * 0.3), 0.95 * size[i] * (1 - squash), 1.5 * size[i]],
            round: 0.09,
            turn: eased > 0 && eased < 1 ? spin([0.7071, 0.7071, 0], eased * Math.PI) : undefined,
            color,
            glow: shown ? (check ? 0.28 : 0) : heat * 0.6,
            metal: 0.25,
          });
        });
        const camera = view(f, {
          target: [0, 5.1, 0],
          fit: [[-6, -0.8, 2], [6, -0.8, 2], [-6, -0.8, -2], [6, -0.8, -2], [-5.4, 12.2, 0], [5.4, 12.2, 0]],
          lens: 28,
          yaw: f.yaw - 0.62 + turn * 0.34,
          pitch: f.pitch + 0.26 - turn * 0.12,
        });
        solids.draw(f, camera, boxes, { center: [0, 4, 0], reach: 10, floor: -0.56, sun: [-0.22, 1, 0.8] });
      },
      dispose: solids.dispose,
    };
  };
  return {
    setup,
    set(next: number) {
      value = next;
      redraw();
    },
  };
}

export function BlockProgress({ value, label, doneLabel = "Done", hideText = false, className }: BlockProgressProps) {
  const [wall] = React.useState(createWall);
  React.useEffect(() => wall.set(value), [wall, value]);
  const shown = Math.floor(clamp(value, 0, 100));
  const text = shown === 100 ? doneLabel : label;
  return (
    <div className={cn("w-full max-w-md text-foreground", className)}>
      <div role="progressbar" className="sr-only" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown} aria-valuetext={`${shown}%`} />
      <Scene
        setup={wall.setup}
        drag
        maxPitch={0.5}
        fallback={<div className="absolute inset-x-[15%] bottom-[12%] bg-accent" style={{ height: `${shown * 0.7}%` }} />}
        className="aspect-[1/0.92] w-full"
      />
      <div className={cn("mt-1 flex items-baseline justify-between gap-4 px-2", hideText && "sr-only")}>
        <p role="status" className="min-w-0 font-medium">{text}</p>
        <p aria-hidden className="display text-4xl tabular-nums">
          {shown}
          <span className="text-muted">%</span>
        </p>
      </div>
    </div>
  );
}
