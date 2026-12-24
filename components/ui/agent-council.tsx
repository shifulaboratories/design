"use client";
/**
 * AgentCouncil: a round table of small robot advisers. Each argues its case and drops its weight on a scale, some change their minds, and the scale tips to a verdict.
 *
 * Use when: several agents or models weigh a decision and people should see who said what, and why.
 *
 * Usage:
 * ```tsx
 * <AgentCouncil
 *   question="Raise prices in March?"
 *   options={["Raise", "Wait"]}
 *   agents={[{ id: "cash", name: "Finance" }, { id: "care", name: "Support" }]}
 *   turns={[
 *     { agent: "cash", side: 0, text: "Margins are down four points." },
 *     { agent: "care", side: 1, text: "We promised no changes until summer." },
 *   ]}
 *   verdict="Wait until June, and tell customers in April."
 * />
 * ```
 */
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, damp, lerp, useReducedMotion } from "@/lib/motion";
import { Scene, alpha, mix, type SceneColor, type SceneSetup } from "@/lib/scene";
import { apply, compose, createSolids, isDark, spin, view, type Solid, type Turn, type Vec3 } from "@/lib/solids";

export type CouncilAgent = { id: string; name: string };
export type CouncilTurn = {
  agent: string;
  text: string;
  /** Which option it backs from here on. Leave out for a question that moves nothing. */
  side?: 0 | 1;
};

export type AgentCouncilProps = {
  question: string;
  /** Names for the left and right side of the scale. */
  options: [string, string];
  /** Three to five read best. */
  agents: CouncilAgent[];
  turns: CouncilTurn[];
  verdict: string;
  /** Seconds each turn stays up. */
  pace?: number;
  className?: string;
};

/** Walks around the colour wheel, so every adviser has a colour of its own that fits the theme. */
function shiftHue({ rgb }: SceneColor, turn: number): SceneColor {
  const c = Math.cos(turn), s = Math.sin(turn), k = 0.57735;
  const [r, g, b] = rgb;
  const even = k * k * (r + g + b) * (1 - c);
  const out = [r * c + k * (b - g) * s + even, g * c + k * (r - b) * s + even, b * c + k * (g - r) * s + even].map((v) => clamp(v)) as SceneColor["rgb"];
  return { css: alpha({ css: "", rgb: out }, 1), rgb: out };
}

const ARM = 1.3;
const HIGH = 1.36;
/** How far the pans hang, and how far forward the scale stands, so the advisers behind it stay in view. */
const DROP = 0.8;
const FRONT = 0.72;

function createTable(agents: CouncilAgent[], turns: CouncilTurn[], pace: number, tell: (turn: number) => void) {
  const count = agents.length;
  const last = turns.length;
  let turn = 0;
  let clock = 0;
  let fresh = true;
  let redraw = () => {};
  /** Where an adviser's weight is after a number of turns: -1 for still in hand. */
  const sideAfter = (agent: number, n: number) => {
    for (let i = Math.min(n, last - 1); i >= 0; i--) if (turns[i].agent === agents[agent].id && turns[i].side !== undefined) return turns[i].side!;
    return -1;
  };
  const seat = (i: number): Vec3 => {
    const a = count > 1 ? lerp(-1.12, 1.12, i / (count - 1)) : 0;
    return [Math.sin(a) * 2.75, 0.06 + Math.cos(a) * 0.3, 0.35 - Math.cos(a) * 1.85];
  };

  const setup: SceneSetup = (canvas, root, again) => {
    const solids = createSolids(canvas, { steps: 5 });
    if (!solids) return null;
    redraw = again;
    let tilt = 0;
    let fall = 0;
    const weights = agents.map((): { at: Vec3; from: Vec3; side: number; fly: number } => ({ at: [0, 0, 0], from: [0, 0, 0], side: -1, fly: 1 }));
    const lean = agents.map(() => 0);
    const gaze = agents.map(() => 0);
    return {
      draw(f) {
        if (f.still && fresh) turn = last;
        fresh = false;
        if (!f.still && turn < last) {
          clock += f.dt;
          if (clock > pace) {
            clock = 0;
            tell(++turn);
          }
        }
        const { accent, foreground, surface, background } = f.colors;
        const dark = isDark(f);
        const done = turn >= last;
        const speaker = done ? -1 : agents.findIndex((a) => a.id === turns[turn].agent);
        const ease = (a: number, b: number, speed: number) => (f.still ? b : damp(a, b, speed, f.dt));
        const boxes: Solid[] = [];
        const add = (at: Vec3, size: Vec3, color: Vec3, more: Partial<Solid> = {}) => boxes.push({ at, size, color, ...more });
        const wood = mix(surface, foreground, dark ? 0.2 : 0.07).rgb;
        const steel = mix(surface, foreground, dark ? 0.62 : 0.4).rgb;
        const night = mix(foreground, background, dark ? 0.94 : 0.08).rgb;
        /** A round plate, from a few boxes turned about the same middle. */
        const plate = (at: Vec3, wide: number, tall: number, color: Vec3, more: Partial<Solid> = {}) => {
          const slices = wide > 2 ? 8 : 5;
          const side = wide * Math.sin(Math.PI / (slices * 4));
          for (let k = 0; k < slices * 2; k++) add(at, [wide * Math.cos(Math.PI / (slices * 4)), tall, side * 1.02], color, { turn: spin([0, 1, 0], (k / (slices * 2)) * Math.PI), round: Math.min(tall * 0.35, 0.03), ...more });
        };
        plate([0, -0.09, 0], 4.1, 0.18, wood);
        plate([0, -0.21, 0], 3.7, 0.07, mix(accent, background, 0.15).rgb, { glow: 0.5 });
        plate([0, -0.62, 0], 1.3, 0.75, wood);

        // Weight on each side decides the tilt, and it swings before it settles.
        const settled = [0, 0];
        weights.forEach((w, i) => {
          const side = f.still ? sideAfter(i, turn) : w.fly > 0.9 ? w.side : -1;
          if (side >= 0) settled[side]++;
        });
        const goal = clamp((settled[0] - settled[1]) / Math.max(2, count) , -1, 1) * 0.42;
        if (f.still) tilt = goal;
        else {
          for (let k = 0; k < 4; k++) {
            fall += ((goal - tilt) * 26 - fall * 2.6) * (f.dt / 4);
            tilt += fall * (f.dt / 4);
          }
        }
        const beam = spin([0, 0, 1], tilt);
        plate([0, 0.05, FRONT], 0.9, 0.1, steel, { metal: 0.9 });
        add([0, HIGH / 2, FRONT], [0.13, HIGH, 0.13], steel, { metal: 0.9, round: 0.06 });
        add([0, HIGH, FRONT], [ARM * 2 + 0.12, 0.09, 0.11], steel, { metal: 0.9, round: 0.045, turn: beam });
        add([0, HIGH + 0.02, FRONT], [0.26, 0.26, 0.26], accent.rgb, { metal: 0.4, round: 0.13, glow: done ? 0.5 : 0.1 });
        const pans = [-1, 1].map((s): Vec3 => {
          const [x, y] = apply(beam, [s * ARM, 0, 0]);
          // The pans swing out a little as the beam moves.
          const swing = clamp(fall * -0.12, -0.25, 0.25);
          const pan: Vec3 = [x + Math.sin(swing) * DROP, HIGH + y - Math.cos(swing) * DROP, FRONT];
          for (const [dx, dz] of [[-0.44, 0], [0.44, 0], [0, 0.44], [0, -0.44]]) {
            const span: Vec3 = [pan[0] + dx - x, pan[1] - HIGH - y, dz];
            const long = Math.hypot(...span);
            const axis: Vec3 = [span[2] / Math.hypot(span[0], span[2]), 0, -span[0] / Math.hypot(span[0], span[2])];
            add([x + span[0] / 2, HIGH + y + span[1] / 2, FRONT + span[2] / 2], [0.022, long, 0.022], steel, { metal: 0.6, round: 0.01, turn: spin(axis, Math.PI - Math.acos(-span[1] / long) + Math.PI) });
          }
          plate(pan, 1.12, 0.07, steel, { metal: 0.85 });
          return pan;
        });

        const hues = agents.map((_, i) => mix(shiftHue(accent, (i / count) * Math.PI * 2), dark ? background : foreground, 0.08));
        const stack = [0, 0];
        agents.forEach((_, i) => {
          const w = weights[i];
          const side = sideAfter(i, turn);
          const home = seat(i);
          const hand: Vec3 = [home[0] * 0.8, 0.13, home[2] * 0.55];
          if (side !== w.side) {
            w.from = w.side < 0 ? hand : [...w.at];
            w.side = side;
            w.fly = f.still ? 1 : -0.25;
          }
          w.fly = f.still ? 1 : Math.min(1, w.fly + f.dt * 1.25);
          let to = hand;
          if (side >= 0) {
            const k = stack[side]++;
            const pan = pans[side];
            to = [pan[0] + (k % 2 ? 0.2 : -0.2) * (k > 3 ? 0 : 1), pan[1] + 0.19 + Math.floor(k / 2) * 0.32, pan[2] + (k % 2 ? 0.05 : -0.04)];
          }
          const u = clamp(w.fly), s = u * u * (3 - 2 * u);
          w.at = [lerp(w.from[0], to[0], s), lerp(w.from[1], to[1], s) + Math.sin(u * Math.PI) * 1.25, lerp(w.from[2], to[2], s) + Math.sin(u * Math.PI) * 0.5];
          if (side < 0 || w.fly >= 1) w.at = to;
          add(w.at, [0.34, 0.3, 0.34], hues[i].rgb, { round: 0.07, metal: 0.25, glow: 0.12, turn: spin([0.6, 0.8, 0], s * Math.PI * 2 * (u < 1 ? 1 : 0)) });
        });

        agents.forEach((_, i) => {
          const [x, base, z] = seat(i);
          const talks = i === speaker;
          const won = done && sideAfter(i, last) === (settled[1] > settled[0] ? 1 : 0);
          lean[i] = ease(lean[i], talks ? 1 : 0, 7);
          const beat = f.still ? 0 : f.time;
          const hop = talks ? Math.abs(Math.sin(beat * 7)) * 0.09 : won && !f.still ? Math.abs(Math.sin(beat * 5 + i)) * 0.16 * clamp(3 - clock) : Math.sin(beat * 1.6 + i * 2) * 0.018;
          if (done && !f.still && i === 0) clock = Math.min(3, clock + f.dt);
          const look = talks || done ? [0, 0.2, 0] : seat(speaker);
          gaze[i] = ease(gaze[i], clamp((look[0] - x) * 0.32, -0.75, 0.75), 6);
          const face = compose(spin([0, 1, 0], gaze[i]), spin([1, 0, 0], lean[i] * 0.17 + (talks ? Math.sin(beat * 6) * 0.05 : 0)));
          const at = (p: Vec3): Vec3 => {
            const q = apply(face, p);
            return [x + q[0], base + hop + q[1], z + q[2] + lean[i] * 0.12];
          };
          const part = (p: Vec3, size: Vec3, color: Vec3, more: Partial<Solid> = {}, own?: Turn) => add(at(p), size, color, { turn: own ? compose(face, own) : face, ...more });
          const body = hues[i].rgb;
          const pale = mix(hues[i], surface, dark ? 0.12 : 0.62).rgb;
          part([0, 0.08, 0], [0.74, 0.86, 0.6], body, { round: 0.28 });
          part([0, 0.2, 0.29], [0.26, 0.07, 0.04], pale, { round: 0.02, glow: talks ? 1 : 0.2 });
          for (const s of [-1, 1]) {
            const wave = talks ? Math.sin(beat * 8 + s) * 0.35 - 0.5 : -0.12;
            part([s * 0.44, 0.14 + (talks ? 0.08 : 0), talks ? 0.16 : 0.04], [0.17, 0.46, 0.19], body, { round: 0.085 }, spin([1, 0, 0], wave));
          }
          part([0, 0.78, 0], [0.84, 0.62, 0.62], pale, { round: 0.22 });
          part([0, 0.78, 0.29], [0.64, 0.36, 0.09], night, { round: 0.045, metal: 0.3 });
          const blink = f.still ? 1 : (beat + i * 1.7) % 3.6 < 0.13 ? 0.12 : 1;
          for (const s of [-1, 1]) {
            const joy = done && won;
            part([s * 0.15 + gaze[i] * 0.05, 0.79, 0.345], [0.1, (joy ? 0.06 : 0.15) * blink, 0.03], mix(hues[i], { css: "", rgb: [1, 1, 1] }, 0.55).rgb, { round: 0.015, glow: 1 });
          }
          part([0, 1.17, 0], [0.035, 0.2, 0.035], steel, { metal: 0.8, round: 0.015 });
          part([0, 1.29, 0], [0.13, 0.13, 0.13], talks ? accent.rgb : body, { round: 0.065, glow: talks ? 0.6 + 0.4 * Math.sin(beat * 9) : 0 });
        });

        const camera = view(f, {
          target: [0, 0.72, -0.1],
          width: f.width > 560 ? 7.6 : 6.6,
          height: 4.4,
          lens: 24,
          yaw: clamp(f.yaw, -0.9, 0.9) + (f.pointer.x / f.width - 0.5) * 0.24 * f.pointer.over,
          pitch: clamp(f.pitch, 0.08, 0.8),
        });
        solids.draw(f, camera, boxes, { reach: 3.9, center: [0, 0.3, 0], floor: -1, sun: [-0.45, 1, 0.62], shadow: dark ? 0.4 : 0.14 });

        const put = (el: HTMLElement | null, [x, y]: number[], above: boolean) => {
          if (!el) return;
          const wide = el.offsetWidth / 2 + 6;
          const left = clamp(x, wide, Math.max(wide, f.width - wide));
          el.style.transform = `translate(${left.toFixed(1)}px, ${Math.max(above ? el.offsetHeight + 4 : 0, y).toFixed(1)}px) translate(-50%, ${above ? "-100%" : "0"})`;
          el.style.setProperty("--tail", `${(x - left).toFixed(1)}px`);
        };
        [...root.querySelectorAll<HTMLElement>("[data-pan]")].forEach((el, s) => put(el, camera.project([pans[s][0], pans[s][1] - 0.14, FRONT + 0.5]), false));
        if (speaker >= 0) {
          const [x, base, z] = seat(speaker);
          put(root.querySelector("[data-bubble]"), camera.project([x, base + 1.52, z]), true);
        }
        agents.forEach((_, i) => {
          const [x, base, z] = seat(i);
          const el = root.querySelector<HTMLElement>(`[data-agent="${i}"]`);
          if (!el) return;
          const [px, py] = camera.project([x, base + 1.56, z]);
          el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
          // Names give way to the speech bubble.
          const bubble = speaker >= 0 ? root.querySelector<HTMLElement>("[data-bubble]") : null;
          const seen = bubble?.getBoundingClientRect(), frame = root.getBoundingClientRect();
          const covered = !!seen && px + el.offsetWidth / 2 > seen.left - frame.left - 4 && px - el.offsetWidth / 2 < seen.right - frame.left + 4 && py - el.offsetHeight < seen.bottom - frame.top + 4;
          el.style.opacity = i === speaker || covered ? "0" : "1";
        });
      },
      dispose: solids.dispose,
    };
  };
  return {
    setup,
    go(next: number) {
      turn = next;
      clock = 0;
      fresh = false;
      redraw();
    },
  };
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function AgentCouncil({ question, options, agents, turns, verdict, pace = 3, className }: AgentCouncilProps) {
  const reduced = useReducedMotion();
  const [at, setTurn] = React.useState<number | null>(null);
  // The still version opens on the verdict.
  const turn = at ?? (reduced ? turns.length : 0);
  const table = React.useMemo(() => createTable(agents, turns, pace, setTurn), [agents, turns, pace]);
  const go = (next: number) => {
    setTurn(next);
    table.go(next);
  };
  const done = turn >= turns.length;
  const now = turns[Math.min(turn, turns.length - 1)];
  const name = (id: string) => agents.find((a) => a.id === id)?.name ?? id;

  return (
    <section aria-label={question} className={cn("@container w-full max-w-4xl text-foreground", className)}>
      <div>
        <h3 className="px-2 text-center text-lg font-semibold tracking-tight text-balance">{question}</h3>
        <Scene
          setup={table.setup}
          drag
          pitch={0.24}
          maxPitch={0.8}
          label="Advisers round a table. Drag or use the arrow keys to look around."
          className="aspect-square w-full overflow-clip @md:aspect-[4/3] @2xl:aspect-[16/9]"
        >
          <div aria-hidden className="pointer-events-none">
            {agents.map((a, i) => (
              <span key={a.id} data-agent={i} className="absolute top-0 left-0 text-xs font-medium whitespace-nowrap transition-opacity motion-reduce:transition-none duration-200">
                {a.name}
              </span>
            ))}
            {options.map((o) => (
              <span key={o} data-pan="" className="absolute top-0 left-0 rounded-[calc(var(--radius)*0.6)] bg-primary px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-primary-foreground">
                {o}
              </span>
            ))}
            {!done && (
              <div data-bubble="" className="absolute top-0 left-0 w-max max-w-60">
                <div key={turn} className="sd-council-bubble rounded-ui border border-border bg-surface px-3.5 py-2.5 shadow-ui after:absolute after:-bottom-1.5 after:left-[calc(50%+var(--tail,0px)-6px)] after:size-3 after:rotate-45 after:border-r after:border-b after:border-border after:bg-surface">
                  <p className="text-xs font-medium text-muted">{name(now.agent)}</p>
                  <p className="mt-0.5 text-sm leading-snug text-pretty">{now.text}</p>
                </div>
              </div>
            )}
          </div>
        </Scene>
        <div className="mx-auto mt-3 flex min-h-20 max-w-xl flex-col items-center px-2 text-center">
          <p aria-live="polite" className={done ? "contents" : "sr-only"}>
            {done ? <span className="sd-council-verdict text-lg leading-snug font-semibold tracking-tight text-balance">{verdict}</span> : `${name(now.agent)}: ${now.text}`}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <div className="flex gap-1">
              {turns.map((t, i) => (
                <button key={i} type="button" aria-label={`Turn ${i + 1}, ${name(t.agent)}`} aria-current={i === turn ? "step" : undefined} onClick={() => go(i)} className={cn("group/dot grid h-8 min-w-6 flex-1 cursor-pointer place-items-center rounded-control", ring)}>
                  <span className={cn("h-1.5 rounded-pill transition-[width,background-color] duration-300 motion-reduce:transition-none", i === turn ? "w-6 bg-accent" : "w-1.5 group-hover/dot:bg-foreground", i < turn ? "bg-foreground" : i > turn && "bg-muted")} />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => go(done ? 0 : turns.length)} className={cn("inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-sm font-medium whitespace-nowrap transition-colors motion-reduce:transition-none hover:border-accent", ring)}>
              {done && <RotateCcw aria-hidden className="size-3.5" />}
              {done ? "Hear them again" : "Skip to verdict"}
            </button>
          </div>
        </div>
      </div>
      <style href="sd-agent-council" precedence="default">{`
        @keyframes sd-council-pop { from { transform: translateY(10px) scale(.86) } 60% { transform: translateY(-2px) scale(1.02) } }
        .sd-council-bubble { transform-origin: 50% 100%; animation: sd-council-pop .38s cubic-bezier(.2,.8,.2,1) }
        .sd-council-verdict { animation: sd-council-pop .5s cubic-bezier(.2,.8,.2,1) }
        @media (prefers-reduced-motion: reduce) { .sd-council-bubble, .sd-council-verdict { animation: none } }
      `}</style>
    </section>
  );
}
