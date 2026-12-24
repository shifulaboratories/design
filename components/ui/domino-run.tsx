"use client";
/**
 * DominoRun: a winding line of dominoes that fall one after another and grow until the last one is a giant. Tip the first, or any other, and each named step lights up as the run reaches it.
 *
 * Use when: showing how one small action sets off the rest, like an onboarding, a workflow or how a first sale leads to a big account.
 *
 * Usage:
 * ```tsx
 * <DominoRun label="How it spreads" steps={["One team tries it", "The office follows", "Finance notices", "Company standard"]} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { createWorld, type Body } from "@/lib/bodies";
import { clamp } from "@/lib/motion";
import { Scene, mix, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { compose, createSolids, isDark, spin, view, type Solid, type Turn, type Vec3, type View } from "@/lib/solids";

export type DominoRunProps = {
  /** Name of the run for screen readers. */
  label: string;
  /** Two to five short names, in order. The last one lands on the giant. */
  steps: string[];
  /** Called when the last domino goes down. */
  onFinish?: () => void;
  className?: string;
};

type Domino = Body & { home: Vec3; ahead: Vec3; step: number };

/** Walks along an S-shaped line and stands a domino at every stride, each a little bigger towards the end. */
function layOut() {
  const at = (t: number): [number, number] => {
    // Two half circles joined by straights, seen from above.
    const straight = 5.2, r = 1.55, arc = Math.PI * r;
    let s = t;
    if (s < straight) return [-straight / 2 + s, -r * 2];
    s -= straight;
    if (s < arc) return [straight / 2 + Math.sin(s / r) * r, -r * 2 + r - Math.cos(s / r) * r];
    s -= arc;
    if (s < straight) return [straight / 2 - s, 0];
    s -= straight;
    if (s < arc) return [-straight / 2 - Math.sin(s / r) * r, r - Math.cos(s / r) * r];
    s -= arc;
    return [-straight / 2 + s, r * 2];
  };
  const end = 5.2 * 3 + Math.PI * 1.55 * 2 + 0.7;
  const list: { x: number; z: number; ahead: Vec3; tall: number }[] = [];
  let s = 0;
  while (s < end) {
    const grown = clamp((s - (end - 6.4)) / 6.4);
    const tall = 0.72 * Math.pow(3.7, grown * grown * (2 - grown));
    const [x, z] = at(s), [x2, z2] = at(s + 0.02);
    const long = Math.hypot(x2 - x, z2 - z);
    list.push({ x, z, tall, ahead: [(x2 - x) / long, 0, (z2 - z) / long] });
    s += tall * 0.47;
  }
  return list;
}

function createRun(count: number) {
  let onReach: (step: number) => void = () => {};
  const world = createWorld({ floor: 0, gravity: 34 });
  const plan = layOut();
  const marks = Array.from({ length: count }, (_, i) => Math.round((i / Math.max(1, count - 1)) * (plan.length - 1)));
  const dominoes: Domino[] = plan.map(({ x, z, ahead, tall }, i) => {
    const turn: Turn = [ahead, [0, 1, 0], [-ahead[2], 0, ahead[0]]];
    const home: Vec3 = [x, tall / 2, z];
    const body = world.add({ at: home, size: [tall * 0.15, tall, tall * 0.52], turn, asleep: true, grip: 0.45, density: 1 });
    return Object.assign(body, { home, ahead, step: marks.indexOf(i) });
  });
  const giant = dominoes[dominoes.length - 1];
  const edges = dominoes.map((d): Vec3 => [d.home[0] * 1.1, 0, d.home[2] * 1.1]);

  let reached = -1;
  let started = false;
  let back = -1;
  let since = 0;
  let order: number | "reset" | null = null;
  let redraw = () => {};
  const tip = (i: number) => {
    const d = dominoes[i];
    if (back >= 0 || d.turn[1][1] < 0.97) return;
    if (!started) world.record();
    started = true;
    world.wake(d);
    // Turn about the bottom edge, as if pushed near the top.
    const push = Math.sqrt(34 / d.size[1]) * 0.62;
    d.spin = [d.turn[2][0] * -push, 0, d.turn[2][2] * -push];
    d.speed = [(d.ahead[0] * push * d.size[1]) / 2, 0, (d.ahead[2] * push * d.size[1]) / 2];
  };
  const look = () => {
    let far = -1;
    for (const d of dominoes) if (d.step > far && d.turn[1][1] < 0.86) far = d.step;
    if (far !== reached) onReach((reached = far));
  };

  const setup: SceneSetup = (canvas, root, again) => {
    const solids = createSolids(canvas, { steps: 1 });
    if (!solids) return null;
    redraw = again;
    const events = new AbortController();
    const on = { signal: events.signal };
    const labels = [...root.querySelectorAll<HTMLElement>("[data-step]")];
    let camera: View | null = null;
    let drawn = "";
    let painted: SceneFrame["colors"] | null = null;
    const find = (e: PointerEvent) => {
      if (!camera) return -1;
      const box = root.getBoundingClientRect();
      const x = e.clientX - box.left, y = e.clientY - box.top;
      let best = -1, least = 26;
      dominoes.forEach((d, i) => {
        const [ax, ay] = camera!.project([d.at[0], d.at[1] - d.size[1] / 2, d.at[2]]), [bx, by] = camera!.project([d.at[0], d.at[1] + d.size[1] / 2, d.at[2]]);
        const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1));
        const far = Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y) - (Math.abs(by - ay) * 0.2);
        if (far < least) [best, least] = [i, far];
      });
      return best;
    };
    root.addEventListener("pointermove", (e) => {
      root.style.cursor = find(e) >= 0 && back < 0 ? "pointer" : "";
    }, on);
    root.addEventListener("click", (e) => {
      if (e.target instanceof Element && e.target.closest("button, a")) return;
      const i = find(e as PointerEvent);
      if (i < 0) return;
      order = i;
      again();
    }, on);

    return {
      draw(f) {
        if (typeof order === "number") tip(order);
        if (order === "reset" && started) [back, since] = [world.recorded(), 0];
        order = null;
        if (f.still) {
          if (back >= 0) {
            world.rewind(0);
            back = -1;
            started = false;
          } else if (started) for (let i = 0; i < 700 && !world.resting(); i++) world.step(1 / 60);
        } else if (back >= 0) {
          since += f.dt;
          const t = Math.min(1, since / 1.8);
          world.rewind(back * (1 - t * t * (3 - 2 * t)));
          if (t === 1) {
            back = -1;
            started = false;
          }
        } else if (!world.resting()) world.step(f.dt * 1.25);
        look();

        const lean = f.still ? 0 : (f.pointer.x / f.width - 0.5) * 0.18 * f.pointer.over;
        const key = [canvas.width, canvas.height, lean.toFixed(4)].join();
        if (world.resting() && back < 0 && key === drawn && painted === f.colors && !f.still) return;
        drawn = key;
        painted = f.colors;

        const tall = f.height > f.width * 0.9;
        camera = view(f, {
          target: [0.6, 0.2, 0.6],
          fit: [[-4.3, 0, 1.5], [4.3, 0, -1.5], [giant.home[0], giant.size[1] + 0.8, giant.home[2]], [-3, 1.4, -3.2], [giant.home[0] + giant.size[1] * 1.12, 0, giant.home[2] + 0.75], [giant.home[0], 0, giant.home[2] + 0.75], ...edges],
          lens: 30,
          yaw: (tall ? -0.9 : -0.42) - lean,
          pitch: tall ? 0.72 : 0.5,
        });
        const { background, foreground, accent } = f.colors;
        const dark = isDark(f);
        const pale = mix(background, foreground, dark ? 0.78 : 0.03), ink = mix(background, foreground, dark ? 0.3 : 0.86);
        const list: Solid[] = [];
        for (const d of dominoes) {
          const marked = d.step >= 0;
          const lit = marked && d.step <= reached;
          list.push({ at: d.at, size: d.size, turn: d.turn, round: d.size[0] * 0.3, color: marked ? accent.rgb : pale.rgb, glow: lit ? 0.35 : 0 });
          if (marked) continue;
          // The bar and pips of a real domino, on both faces.
          for (const side of [-1, 1]) {
            const spot = (up: number, across: number, size: Vec3, turn = d.turn) => {
              const p = d.at.map((v, k) => v + d.turn[0][k] * side * d.size[0] * 0.5 + d.turn[1][k] * up * d.size[1] + d.turn[2][k] * across * d.size[2]) as Vec3;
              list.push({ at: p, size, turn, round: 0, color: ink.rgb });
            };
            const flat = d.size[0] * 0.06, dot = d.size[1] * 0.075;
            spot(0, 0, [flat, d.size[1] * 0.025, d.size[2] * 0.72]);
            // Two squares an eighth of a turn apart read as a round pip.
            for (const turn of [d.turn, compose(spin(d.turn[0], Math.PI / 4), d.turn)]) {
              spot(0.24, 0, [flat, dot, dot], turn);
              spot(-0.33, -0.2, [flat, dot, dot], turn);
              spot(-0.16, 0.2, [flat, dot, dot], turn);
            }
          }
        }
        solids.draw(f, camera, list, { floor: 0, center: [0, 0.4, 0], reach: 5.6, shadow: dark ? 0.6 : 0.24 });

        const taken: { x: number; y: number; w: number; h: number }[] = [];
        labels.forEach((el) => {
          const d = dominoes[marks[+el.dataset.step!]];
          if (!d || !camera) return;
          const [x, y] = camera.project([d.home[0], d.size[1] + 0.12, d.home[2]]);
          const w = el.offsetWidth / 2 + 6;
          const h = el.offsetHeight + 4;
          const spot = { x: clamp(x, w, Math.max(w, f.width - w)), y: Math.max(y - 8, 34), w, h };
          // On a small screen two names can want the same place: the later one moves below.
          for (const other of [...taken].sort((a, b) => a.y - b.y))
            if (Math.abs(spot.x - other.x) < w + other.w - 8 && Math.abs(spot.y - other.y) < Math.max(h, other.h)) spot.y = other.y + h;
          taken.push(spot);
          el.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) translate(-50%, -100%)`;
          el.style.opacity = "1";
        });
      },
      dispose() {
        events.abort();
        solids.dispose();
      },
    };
  };
  return {
    setup,
    listen: (fn: (step: number) => void) => void (onReach = fn),
    tell(next: number | "reset") {
      order = next;
      redraw();
    },
  };
}

export function DominoRun({ label, steps, onFinish, className }: DominoRunProps) {
  const [reached, setReached] = React.useState(-1);
  const count = steps.length;
  const run = React.useMemo(() => createRun(count), [count]);
  React.useEffect(() => {
    run.listen((step) => {
      setReached(step);
      if (step === count - 1) onFinish?.();
    });
  });
  const done = reached >= 0;

  return (
    <div className={cn("@container w-full text-foreground", className)}>
      <Scene label={label} setup={run.setup} className="aspect-[4/5] w-full select-none @xl:aspect-[16/10]">
        <ol>
          {steps.map((step, i) => (
            <li
              key={step}
              data-step={i}
              className={cn(
                "pointer-events-none absolute top-0 left-0 max-w-40 rounded-control border border-border px-3 py-1 text-center text-xs font-medium opacity-0 shadow-ui transition-colors duration-300 motion-reduce:transition-none",
                i <= reached ? "bg-accent text-accent-foreground" : "bg-surface text-foreground",
              )}
            >
              {step}
              <span className="sr-only">{i <= reached ? ", reached" : ""}</span>
            </li>
          ))}
        </ol>
      </Scene>
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={() => run.tell(done ? "reset" : 0)}
          className="h-10 cursor-pointer rounded-control border border-border bg-surface px-4 text-sm font-medium whitespace-nowrap text-foreground shadow-ui transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
        >
          {done ? "Stand them up again" : "Tip the first one"}
        </button>
      </div>
    </div>
  );
}
