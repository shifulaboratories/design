"use client";
/**
 * WreckingBall: a word built out of blocks with a steel ball on a chain in front of it. Pull the ball back, let go, and what was hidden behind the wall is yours. Time then runs backwards to rebuild it.
 *
 * Use when: a launch, sale or 404 page has something to reveal and visitors should earn it by knocking a wall down.
 *
 * Usage:
 * ```tsx
 * <WreckingBall word="SALE" onBreak={() => track("wall-broken")}>
 *   <h2 className="text-4xl font-semibold">40% off until Sunday</h2>
 * </WreckingBall>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { createWorld, type Body } from "@/lib/bodies";
import { Scene, mix, type SceneFrame, type SceneSetup } from "@/lib/scene";
import { compose, createSolids, dot, isDark, spin, view, type Solid, type Turn, type Vec3, type View } from "@/lib/solids";

export type WreckingBallProps = {
  /** Up to five letters or digits, spelled out in the wall. */
  word: string;
  /** What the wall hides. */
  children?: React.ReactNode;
  /** Called once each time the wall comes down. */
  onBreak?: () => void;
  className?: string;
};

/** Each character is three blocks wide and five tall, one row per octal digit. */
const letters: Record<string, string> = {
  A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644", G: "34553", H: "55755", I: "72227", J: "11152", K: "55655", L: "44447", M: "57755",
  N: "65555", O: "75557", P: "65644", Q: "25563", R: "65655", S: "34216", T: "72222", U: "55557", V: "55552", W: "55775", X: "55255", Y: "55222", Z: "71247",
  0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71122", 8: "75757", 9: "75717", "!": "22202", "?": "71202", "%": "51245", "+": "02720", "-": "00700",
};
const BLOCK = 0.5;
const DEEP = 0.62;
const BALL = 0.72;
const CHAIN = 5.4;
const ROWS = 7;

type Phase = "ready" | "swinging" | "broken" | "rebuilding";

function createWreck(word: string) {
  let onPhase: (phase: Phase) => void = () => {};
  const text = [...word.toUpperCase()].filter((c) => letters[c] || c === " ").slice(0, 5);
  const columns = text.length * 4 + 1;
  const inked = (column: number, row: number) => {
    const digits = letters[text[Math.floor((column - 1) / 4)]];
    const bit = (column - 1) % 4;
    return column > 0 && bit < 3 && row > 0 && row < ROWS - 1 && !!digits && !!(+digits[ROWS - 2 - row] & (4 >> bit));
  };
  const wide = columns * BLOCK;
  // The ball hangs just in front of the wall, so any pull back comes down as a hit.
  const hook: Vec3 = [0, CHAIN + BALL + 1.02, DEEP / 2 + BALL + 0.06];
  const home: Vec3 = [hook[0], hook[1] - CHAIN, hook[2]];

  const world = createWorld({ floor: 0, gravity: 22 });
  const blocks: (Body & { ink: boolean; shade: number })[] = [];
  for (let row = 0; row < ROWS; row++)
    for (let column = 0; column < columns; column++) {
      const body = world.add({ at: [(column - (columns - 1) / 2) * BLOCK, (row + 0.5) * BLOCK, 0], size: [BLOCK - 0.012, BLOCK, DEEP], density: 1, asleep: true });
      blocks.push(Object.assign(body, { ink: inked(column, row), shade: ((column * 7 + row * 13) % 5) / 5 }));
    }
  // Unseen walls keep the rubble in the picture.
  for (const side of [-1, 1]) world.add({ at: [side * (wide / 2 + 2.1), 2, 0], size: [1, 9, 14], fixed: true, grip: 0.1 });
  const ball = world.add({ at: home, size: [BALL * 2, BALL * 2, BALL * 2], ball: true, density: 7, asleep: true, grip: 0.3 });

  let phase: Phase = "ready";
  let hold: { x: number; y: number } | null = null;
  let since = 0;
  let back = 0;
  let shake = 0;
  /** How far the crane has pulled the ball up, once the wall is down. */
  let rise = 0;
  let order: "swing" | "rebuild" | null = null;
  let redraw = () => {};
  const go = (next: Phase) => {
    if (next === phase) return;
    phase = next;
    since = 0;
    onPhase(next);
  };

  /** Keeps the ball on its chain. */
  const tether = () => {
    const d: Vec3 = [ball.at[0] - hook[0], ball.at[1] - hook[1], ball.at[2] - hook[2]];
    const long = Math.hypot(...d);
    if (long <= CHAIN) return;
    const n = d.map((v) => v / long) as Vec3;
    const out = Math.max(0, dot(ball.speed, n));
    for (let k = 0; k < 3; k++) {
      ball.at[k] = hook[k] + n[k] * CHAIN;
      ball.speed[k] -= n[k] * out;
    }
  };
  const advance = (dt: number) => {
    const before = Math.hypot(...ball.speed);
    world.step(dt);
    tether();
    const lost = before - Math.hypot(...ball.speed);
    if (!hold && lost > 1.2) shake = Math.min(1, shake + lost * 0.12);
    // The first swing goes through at full speed, then the chain settles.
    const drag = Math.exp(-dt * (since > 1.6 ? 1.1 : 0.05));
    for (let k = 0; k < 3; k++) ball.speed[k] *= drag;
    since += dt;
    const down = blocks.filter((b) => b.at[1] < BLOCK * 0.8 || Math.abs(b.at[2]) > DEEP).length;
    if (phase === "swinging" && down > blocks.length * 0.4 && since > 0.6) {
      // Nothing is left standing in front of the message.
      for (const b of blocks)
        if (b.at[1] > BLOCK) {
          world.wake(b);
          b.speed = [b.speed[0] + (b.shade - 0.4) * 3, b.speed[1] + b.shade * 2, b.speed[2] - (1 + b.shade) * b.at[1] * 0.9];
        }
      go("broken");
    }
    // A swing that left the wall standing.
    if (phase === "swinging" && world.resting()) go(down ? "broken" : "ready");
  };
  const release = () => {
    hold = null;
    since = 0;
    world.wake(ball);
  };
  const lift = () => {
    if (phase === "ready") {
      world.record();
      go("swinging");
    }
    ball.at = [hook[0] - 0.9, hook[1] - CHAIN * 0.42, hook[2] + CHAIN * 0.9];
    ball.speed = [1.6, 0, 0];
    release();
    tether();
  };

  /** Where on the ball's reach a pixel points: the near side of the sphere the chain can sweep. */
  const reachFor = (camera: View, x: number, y: number): Vec3 => {
    const { from, along } = camera.ray(x, y);
    const long = Math.hypot(...along);
    const d = along.map((v) => v / long) as Vec3;
    const o: Vec3 = [from[0] - hook[0], from[1] - hook[1], from[2] - hook[2]];
    const b = dot(o, d), c = dot(o, o) - CHAIN * CHAIN;
    const t = -b - Math.sqrt(Math.max(0, b * b - c));
    const p = o.map((v, k) => v + d[k] * t) as Vec3;
    p[1] = Math.min(p[1], -CHAIN * 0.16);
    const size = CHAIN / Math.hypot(...p);
    return [hook[0] + p[0] * size, Math.max(BALL + 0.05, hook[1] + p[1] * size), Math.max(home[2] - 0.2, hook[2] + p[2] * size)];
  };

  const setup: SceneSetup = (canvas, root, again) => {
    const solids = createSolids(canvas, { steps: 4 });
    if (!solids) return null;
    redraw = again;
    const events = new AbortController();
    const on = { signal: events.signal };
    let camera: View | null = null;
    let drawn = "";
    let painted: SceneFrame["colors"] | null = null;
    const local = (e: PointerEvent) => {
      const box = root.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const over = (at: { x: number; y: number }) => {
      if (!camera) return false;
      const [x, y] = camera.project(ball.at);
      const [, top] = camera.project([ball.at[0], ball.at[1] + BALL, ball.at[2]]);
      return Math.hypot(at.x - x, at.y - y) < Math.max(30, (y - top) * 1.25);
    };
    root.addEventListener("pointerdown", (e) => {
      const at = local(e);
      if (e.button !== 0 || phase === "rebuilding" || rise > 0.2 || !over(at) || (e.target instanceof Element && e.target.closest("button, a"))) return;
      if (phase === "ready") {
        world.record();
        go("swinging");
      }
      hold = at;
      world.wake(ball);
      root.setPointerCapture(e.pointerId);
      e.preventDefault();
    }, on);
    root.addEventListener("pointermove", (e) => {
      const at = local(e);
      if (hold) hold = at;
      root.style.cursor = hold ? "grabbing" : rise < 0.2 && over(at) ? "grab" : "";
    }, on);
    for (const type of ["pointerup", "pointercancel"] as const) root.addEventListener(type, () => hold && release(), on);
    // Only the ball takes a touch, so a swipe anywhere else still scrolls the page.
    root.addEventListener("touchstart", (e) => hold && e.preventDefault(), { ...on, passive: false });

    return {
      draw(f) {
        if (order === "swing") lift();
        if (order === "rebuild" && phase !== "rebuilding") {
          back = world.recorded();
          go("rebuilding");
        }
        order = null;
        if (f.still) {
          // Nothing moves here, so show how it ends.
          if (phase === "swinging" && !hold) for (let i = 0; i < 260 && phase === "swinging"; i++) advance(1 / 60);
          if (phase === "broken") for (let i = 0; i < 120 && !world.resting(); i++) advance(1 / 60);
          if (phase === "rebuilding") {
            world.rewind(0);
            go("ready");
          }
        } else if (phase === "rebuilding") {
          since += f.dt;
          const t = Math.min(1, since / 1.5);
          world.rewind(back * (1 - t * t * (3 - 2 * t)));
          if (t === 1) go("ready");
        } else {
          if (phase === "broken" && world.resting()) since += f.dt;
          if (hold && camera) {
            const to = reachFor(camera, hold.x, hold.y);
            const ease = 1 - Math.exp(-f.dt * 14);
            for (let k = 0; k < 3; k++) {
              const move = (to[k] - ball.at[k]) * ease;
              ball.speed[k] = f.dt ? move / f.dt : 0;
            }
            world.wake(ball);
          }
          if (!world.resting()) advance(f.dt);
        }
        const lifted = phase === "broken" && since > 0.8 && !hold ? 7 : 0;
        rise = f.still ? lifted : rise + (lifted - rise) * (1 - Math.exp(-f.dt * (lifted ? 1.6 : 5)));
        if (Math.abs(lifted - rise) < 0.01) rise = lifted;
        shake *= Math.exp(-f.dt * 7);

        const lean = f.still ? 0 : (f.pointer.x / f.width - 0.5) * 0.16 * f.pointer.over;
        const key = [canvas.width, canvas.height, lean.toFixed(4)].join();
        if (world.resting() && !hold && phase !== "rebuilding" && shake < 0.01 && rise === lifted && key === drawn && painted === f.colors && !f.still) return;
        drawn = key;
        painted = f.colors;

        const tight = f.width < 560;
        const half = wide / 2 + (tight ? 0.2 : 1.3);
        const wobble = f.still ? 0 : shake * 0.09;
        camera = view(f, {
          target: [Math.sin(f.time * 61) * wobble, (tight ? 1.7 : 2.25) + Math.sin(f.time * 47) * wobble, 0],
          fit: [[-half, 0, 0.6], [half, 0, 0.6], [-half, 4.1, 0], [half, 4.1, 0], [0, 0, 2.6]],
          lens: 34,
          yaw: -0.3 - lean,
          pitch: 0.13,
        });

        const { background, foreground, accent } = f.colors;
        const dark = isDark(f);
        const steel: Vec3 = dark ? [0.5, 0.52, 0.56] : [0.2, 0.21, 0.24];
        const list: Solid[] = blocks.map((b) => ({
          at: b.at, size: b.size, turn: b.turn, round: 0.045,
          color: b.ink ? accent.rgb : mix(background, foreground, (dark ? 0.2 : 0.07) + b.shade * 0.06).rgb,
          glow: b.ink && dark ? 0.25 : 0,
        }));
        list.push({ at: [ball.at[0], ball.at[1] + rise, ball.at[2]], size: ball.size, round: BALL, color: steel, metal: 1 });
        // Chain: links turned a quarter against their neighbours.
        const d: Vec3 = [ball.at[0] - hook[0], ball.at[1] - hook[1], ball.at[2] - hook[2]];
        const long = Math.hypot(...d);
        const n = d.map((v) => v / long) as Vec3;
        const flat = Math.hypot(n[0], n[2]);
        const tilt: Turn = flat > 1e-4 ? spin([-n[2] / flat, 0, n[0] / flat], Math.atan2(flat, -n[1])) : spin([0, 1, 0], 0);
        const links = 26;
        for (let i = 0; i < links; i++) {
          const t = (i + 0.5) / links * (long - BALL * 0.94);
          const turn = compose(tilt, spin([0, 1, 0], i % 2 ? Math.PI / 4 : -Math.PI / 4));
          for (const side of [-1, 1]) {
            const x = turn[0].map((v) => v * side * 0.052) as Vec3;
            list.push({ at: [hook[0] + n[0] * t + x[0], hook[1] + rise + n[1] * t + x[1], hook[2] + n[2] * t + x[2]], size: [0.045, 0.24, 0.045], round: 0.022, turn, color: steel, metal: 1 });
          }
        }
        list.push({ at: [ball.at[0] - n[0] * BALL, ball.at[1] + rise - n[1] * BALL, ball.at[2] - n[2] * BALL], size: [0.3, 0.16, 0.3], round: 0.06, turn: tilt, color: steel, metal: 1 });
        solids.draw(f, camera, list, { floor: 0, center: [0, 1, 0.6], reach: Math.max(4.6, wide * 0.72), shadow: dark ? 0.6 : 0.24, sun: [-0.5, 1, 0.75] });
      },
      dispose() {
        events.abort();
        solids.dispose();
      },
    };
  };
  return {
    setup,
    listen: (fn: (phase: Phase) => void) => void (onPhase = fn),
    tell(next: "swing" | "rebuild") {
      order = next;
      redraw();
    },
  };
}

export function WreckingBall({ word, children, onBreak, className }: WreckingBallProps) {
  const [phase, setPhase] = React.useState<Phase>("ready");
  const wreck = React.useMemo(() => createWreck(word), [word]);
  React.useEffect(() => {
    wreck.listen((next) => {
      setPhase(next);
      if (next === "broken") onBreak?.();
    });
  });
  const open = phase === "broken";

  return (
    <div className={cn("@container relative w-full text-foreground", className)}>
      {/* Behind the wall while it stands, in front of the rubble once it is down. */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-6 top-[12%] grid h-[46%] place-items-center text-center transition-[scale,opacity] duration-500 ease-out motion-reduce:transition-none",
          open ? "z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto" : "scale-90 opacity-0",
        )}
        inert={!open}
      >
        <div>{children}</div>
      </div>
      <Scene
        label={`A wall of blocks that spells ${word}, with a wrecking ball in front of it`}
        setup={wreck.setup}
        className="aspect-[4/3] w-full select-none @2xl:aspect-[16/10]"
      />
      <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center">
        <button
          type="button"
          onClick={() => wreck.tell(phase === "broken" ? "rebuild" : "swing")}
          disabled={phase === "rebuilding"}
          className="h-10 cursor-pointer rounded-control border border-border bg-surface px-4 text-sm font-medium whitespace-nowrap text-foreground shadow-ui transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default disabled:text-muted motion-reduce:transition-none"
        >
          {phase === "broken" ? "Rebuild the wall" : phase === "rebuilding" ? "Rebuilding" : "Swing the ball"}
        </button>
      </div>
    </div>
  );
}
