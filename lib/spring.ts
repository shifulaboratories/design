/**
 * One spring for any number of values, for components that should overshoot, wobble and settle.
 * No dependencies besides React.
 *
 * It hands values to a callback, not to React state, so a component can write them to a style on
 * every frame without re-rendering. The loop stops by itself once everything is at rest. With
 * reduced motion the values jump straight to where they are going.
 */
import * as React from "react";

export type SpringFeel = {
  /** Pull towards the target. 120 is lazy, 300 is brisk, 700 is tight. */
  stiffness?: number;
  /** Friction. Below 2 × √stiffness it overshoots; lower wobbles longer. */
  damping?: number;
};

export type SpringControls<K extends string> = {
  /** Heads for these values. The rest keep going where they were. */
  to: (goal: Partial<Record<K, number>>) => void;
  /** Goes there at once, with no movement. */
  jump: (values: Partial<Record<K, number>>) => void;
  /** Adds speed, in units per second, for a nudge or a jiggle. Does nothing with reduced motion. */
  kick: (speeds: Partial<Record<K, number>>) => void;
  /** The current values. Read them, don't write them. */
  values: Readonly<Record<K, number>>;
};

const STEP = 1 / 240;
const prefersLess = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * `const spring = useSpring({ x: 0 }, ({ x }) => { el.style.translate = `${x}px`; });`
 *
 * `draw` gets the values and their speeds. It runs once before the first paint, then on each frame
 * that something moves. `feel` can differ per value with `perValue`.
 */
export function useSpring<K extends string>(
  initial: Record<K, number>,
  draw: (values: Record<K, number>, speeds: Record<K, number>) => void,
  feel: SpringFeel & { perValue?: Partial<Record<K, SpringFeel>> } = {},
): SpringControls<K> {
  const latest = React.useRef({ draw, feel });
  const stop = React.useRef(() => {});
  React.useLayoutEffect(() => {
    latest.current = { draw, feel };
  });

  const [spring] = React.useState(() => {
    const keys = Object.keys(initial) as K[];
    const values = { ...initial };
    const goal = { ...initial };
    const speeds = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
    let frame = 0;
    let last = 0;
    let spare = 0;

    const paint = () => latest.current.draw(values, speeds);
    const tick = (now: number) => {
      const { feel } = latest.current;
      spare += last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      // Small fixed steps, so it moves the same at 60 and 120 frames per second and never blows up.
      for (; spare >= STEP; spare -= STEP)
        for (const k of keys) {
          const own = feel.perValue?.[k];
          const stiffness = own?.stiffness ?? feel.stiffness ?? 300;
          const damping = own?.damping ?? feel.damping ?? 22;
          speeds[k] += ((goal[k] - values[k]) * stiffness - speeds[k] * damping) * STEP;
          values[k] += speeds[k] * STEP;
        }
      const moving = keys.some((k) => {
        const size = Math.max(1, Math.abs(goal[k]));
        return Math.abs(goal[k] - values[k]) > size * 0.0008 || Math.abs(speeds[k]) > size * 0.01;
      });
      if (moving) frame = requestAnimationFrame(tick);
      else {
        for (const k of keys) {
          values[k] = goal[k];
          speeds[k] = 0;
        }
        frame = 0;
      }
      paint();
    };
    const start = () => {
      if (frame) return;
      last = 0;
      spare = 0;
      frame = requestAnimationFrame(tick);
    };
    const jump = (next: Partial<Record<K, number>>) => {
      for (const k of Object.keys(next) as K[]) {
        values[k] = goal[k] = next[k]!;
        speeds[k] = 0;
      }
      paint();
    };
    return {
      values,
      jump,
      paint,
      to(next: Partial<Record<K, number>>) {
        if (prefersLess()) return jump(next);
        Object.assign(goal, next);
        start();
      },
      kick(next: Partial<Record<K, number>>) {
        if (prefersLess()) return;
        for (const k of Object.keys(next) as K[]) speeds[k] += next[k]!;
        start();
      },
      stop() {
        cancelAnimationFrame(frame);
        frame = 0;
      },
    };
  });

  React.useLayoutEffect(() => {
    stop.current = spring.stop;
    spring.paint();
    return () => stop.current();
  }, [spring]);
  return spring;
}
