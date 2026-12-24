"use client";
/**
 * AgentWorkflow: tasks hop along a line of 3D stations, get pressed into shape at each one and pile up finished at the end.
 *
 * Use when: explaining how an AI agent, automation or service turns a request into a result, step by step.
 *
 * Usage:
 * ```tsx
 * <AgentWorkflow
 *   steps={[
 *     { title: "Read", detail: "Pulls the order and the last five messages.", icon: <Mail /> },
 *     { title: "Decide", detail: "Checks the refund policy.", icon: <Scale /> },
 *     { title: "Reply", detail: "Writes back in your tone.", icon: <Send /> },
 *   ]}
 *   tasks={["Refund #4821", "Late order #4822"]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp } from "@/lib/motion";
import { Scene, mix, type SceneSetup } from "@/lib/scene";
import { createSolids, isDark, spin, view, type Solid, type Vec3 } from "@/lib/solids";

export type WorkflowStep = {
  title: string;
  /** One or two lines, shown when the step is picked. */
  detail?: string;
  icon?: React.ReactNode;
};

export type AgentWorkflowProps = {
  /** Three to six steps, in order. */
  steps: WorkflowStep[];
  /** Names for the tasks passing through. One is followed at a time. */
  tasks?: string[];
  /** Seconds a task spends at each step. */
  pace?: number;
  /** What the workflow does, for screen readers. */
  label?: string;
  className?: string;
};

const GAP = 2.15;
const RISE = 0.34;

function createLine(count: number, tasks: number, pace: number, onTask: (task: number, step: number) => void) {
  let chosen = -1;
  let redraw = () => {};
  const setup: SceneSetup = (canvas, root, again) => {
    const solids = createSolids(canvas);
    if (!solids) return null;
    redraw = again;
    const chips = [...root.querySelectorAll<HTMLElement>("[data-step]")];
    const tag = root.querySelector<HTMLElement>("[data-task]");
    const dip = Array.from({ length: count }, () => 0);
    const up = Array.from({ length: count }, () => 0);
    let shift = 0;
    let told = "";
    const seat = (i: number): Vec3 => [(i - (count - 1) / 2) * GAP, (i - (count - 1) / 2) * RISE, 0];

    return {
      draw(f) {
        const ease = (from: number, to: number, rate: number) => (f.still ? to : lerp(from, to, 1 - Math.exp(-rate * f.dt)));
        const beats = f.time / pace;
        const beat = Math.floor(beats);
        const u = f.still ? 0.62 : beats - beat;
        const hop = clamp(u / 0.4);
        const jump = hop * hop * (3 - 2 * hop);
        const work = clamp((u - 0.42) / 0.5);
        // Down hard, up gently, with a second tap.
        const press = work <= 0 || work >= 1 ? 0 : Math.abs(Math.sin(work * Math.PI * 2)) ** 0.7;
        const { accent, foreground, surface, background } = f.colors;
        const dark = isDark(f);
        const stone = mix(surface, foreground, dark ? 0.16 : 0.06);
        const steel = mix(surface, foreground, dark ? 0.55 : 0.42);
        const raw = mix(surface, foreground, dark ? 0.75 : 0.72);
        const boxes: Solid[] = [];
        const add = (at: Vec3, size: Vec3, color: Vec3, more: Partial<Solid> = {}) => boxes.push({ at, size, color, ...more });

        const tops = Array.from({ length: count }, (_, i) => {
          const landed = u > 0.38 && u < 0.6 ? Math.sin(((u - 0.38) / 0.22) * Math.PI) : 0;
          dip[i] = f.still ? 0 : landed * 0.09;
          up[i] = ease(up[i], chosen === i ? 1 : 0, 9);
          return seat(i)[1] - dip[i] + up[i] * 0.22;
        });

        for (let i = 0; i < count; i++) {
          const [x] = seat(i);
          const y = tops[i];
          const busy = clamp(work * 6) * clamp((1 - work) * 6);
          add([x, y - 0.18, 0], [1.42, 0.36, 1.42], mix(stone, accent, up[i] * 0.35).rgb, { round: 0.12 });
          // A lit seam round the block while it works.
          add([x, y - 0.3, 0], [1.46, 0.05, 1.46], mix(steel, accent, 0.25 + busy * 0.75).rgb, { round: 0.02, glow: busy });
          add([x, y + 0.012, 0], [0.98, 0.03, 0.98], mix(stone, background, 0.55).rgb, { round: 0.015 });
          if (i < count - 1) {
            // The gantry, set at the back so the task stays in view.
            for (const z of [-0.6, 0.6]) add([x, y + 0.62, z], [0.09, 1.24, 0.09], steel.rgb, { metal: 0.8, round: 0.04 });
            add([x, y + 1.26, 0], [0.16, 0.14, 1.4], steel.rgb, { metal: 0.8, round: 0.05 });
            const down = y + 1.02 - press * 0.36;
            add([x, (down + y + 1.24) / 2, 0], [0.09, y + 1.24 - down, 0.09], steel.rgb, { metal: 1, round: 0.04 });
            add([x, down, 0], [0.56, 0.1, 0.56], mix(steel, accent, 0.55 + busy * 0.45).rgb, { metal: 0.3, round: 0.04, glow: busy * 0.8 });
            // Stepping stones to the next station, lighting up as the task passes over.
            for (let k = 1; k <= 3; k++) {
              const t = k / 4;
              const pass = f.still ? 0 : Math.exp(-(((jump - t) / 0.16) ** 2)) * (u < 0.4 ? 1 : 0);
              const from = seat(i), to = seat(i + 1);
              add([lerp(from[0] + 0.72, to[0] - 0.72, t), lerp(from[1], to[1], t) - 0.3, 0], [0.12, 0.05, 0.34], mix(steel, accent, 0.2 + pass * 0.8).rgb, { round: 0.02, glow: pass });
            }
          }
        }

        /** One task: a dark cube that gains a bright layer at every station. */
        const cube = (at: Vec3, layers: number, more: { squash?: number; tilt?: number; size?: number; opacity?: number } = {}) => {
          const { squash = 0, tilt = 0, size = 0.52, opacity = 1 } = more;
          const wide = size * (1 + squash * 0.22);
          const tall = size * (1 - squash * 0.34);
          const slices = count - 1;
          const turn = spin([0, 0, 1], tilt);
          for (let k = 0; k < slices; k++) {
            const high = ((k + 0.5) / slices - 0.5) * tall;
            const done = clamp(layers - k);
            add([at[0] - Math.sin(tilt) * high, at[1] + tall / 2 + Math.cos(tilt) * high, at[2]], [wide, (tall / slices) * 0.94, wide], mix(raw, accent, done).rgb, { turn, round: 0.035, metal: 0.15, glow: done * 0.25, opacity });
          }
        };

        // Every station holds one task. They all hop on the same beat.
        for (let i = 0; i < count; i++) {
          const from = i ? seat(i - 1) : ([seat(0)[0], seat(0)[1] + 2.6, 0] as Vec3);
          const to = seat(i);
          const last = i === count - 1;
          const layers = i + (last ? 0 : clamp((work - 0.1) * 1.6));
          const y0 = i ? tops[i - 1] + 0.03 : from[1];
          const spot: Vec3 = [lerp(from[0], to[0], jump), lerp(y0, tops[i] + 0.03, i ? jump : jump ** 2) + Math.sin(jump * Math.PI) * (i ? 1.5 : 0), 0];
          if (last) {
            // The pile: this one lands on top of the two before it, and the oldest floats off.
            for (let k = 0; k < 2; k++) cube([to[0], tops[i] + 0.03 + (k + 1 - jump) * 0.52, 0], count - 1);
            spot[1] += lerp(0.5, 1.04, jump);
            cube(spot, count - 1, { tilt: -jump * Math.PI * 2 });
          } else cube(spot, layers, { squash: press * 0.75, tilt: i ? -jump * Math.PI * 2 : 0 });
        }

        const wide = f.width > 620;
        shift = ease(shift, chosen < 0 ? 0 : seat(chosen)[0] * (wide ? 0.22 : 0.75), 4);
        // On a phone the line is too long to fit, so follow the tracked task along it.
        const stage = ((beat % count) + count) % count;
        const track = wide ? 0 : seat(stage)[0] * 0.8;
        const span = (count - 1) * GAP;
        shift = wide ? shift : ease(shift, chosen < 0 ? track : seat(chosen)[0], 3);
        const camera = view(f, {
          target: [shift, 0.34 + (shift / GAP) * RISE, 0],
          width: wide ? span * 0.92 + 3.7 : 6.2,
          height: wide ? 4.4 : 6,
          lens: 22,
          yaw: f.yaw + (f.pointer.x / f.width - 0.5) * 0.2 * f.pointer.over,
          pitch: clamp(f.pitch, 0.1, 1.1),
        });
        solids.draw(f, camera, boxes, { reach: span / 2 + 1.5, center: [0, 0, 0], floor: (-RISE * (count - 1)) / 2 - 0.6, sun: [-0.2, 1, 0.24], shadow: isDark(f) ? 0.4 : 0.13 });

        const move = (el: HTMLElement, [x, y]: number[], show = true) => {
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
          el.style.visibility = show ? "visible" : "hidden";
        };
        chips.forEach((el, i) => {
          const at = camera.project([seat(i)[0], tops[i] - 0.62, 1.0]);
          move(el, at, at[0] > 44 && at[0] < f.width - 44);
        });
        if (tag) {
          // Follow one task from the first station to the last.
          const from = stage ? seat(stage - 1) : ([seat(0)[0], seat(0)[1] + 2.6, 0] as Vec3);
          const to = seat(stage);
          const lift = Math.sin(jump * Math.PI) * (stage ? 1.5 : 0);
          move(tag, camera.project([lerp(from[0], to[0], jump), lerp(from[1], to[1], jump) + lift + (stage === count - 1 ? 2.05 : 1.75), 0]), stage > 0 || jump > 0.5);
        }
        const task = Math.floor(beat / count) % tasks;
        const say = `${task}/${stage}`;
        if (say !== told) {
          told = say;
          onTask(task, stage);
        }
      },
      dispose: solids.dispose,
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

export function AgentWorkflow({ steps, tasks = ["Task"], pace = 2, label = "Agent workflow", className }: AgentWorkflowProps) {
  const [open, setOpen] = React.useState(-1);
  const [now, setNow] = React.useState({ task: 0, step: 0 });
  const count = steps.length;
  const line = React.useMemo(() => createLine(count, tasks.length, pace, (task, step) => setNow({ task, step })), [count, tasks.length, pace]);
  const go = (i: number) => {
    setOpen(i);
    line.choose(i);
  };
  const shown = steps[open < 0 ? now.step : open];

  return (
    <div className={cn("@container w-full max-w-4xl text-foreground", className)}>
      <Scene label={`${label}. Drag or use the arrow keys to look around.`} setup={line.setup} drag yaw={-0.5} pitch={0.52} maxPitch={1} stillTime={pace * 1.6} className="aspect-[4/5] w-full @2xl:aspect-[2/1]">
        <ol>
          {steps.map((step, i) => (
            <li key={step.title}>
              <button
                type="button"
                data-step={i}
                aria-pressed={open === i}
                onClick={() => go(open === i ? -1 : i)}
                className={cn(
                  "absolute top-0 left-0 inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border bg-surface px-3 text-sm font-medium whitespace-nowrap shadow-ui transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none [&_svg]:size-4",
                  open === i || (open < 0 && now.step === i) ? "border-accent" : "border-border",
                )}
              >
                {step.icon && <span aria-hidden className="contents">{step.icon}</span>}
                {step.title}
              </button>
            </li>
          ))}
        </ol>
        <p data-task aria-hidden className="pointer-events-none absolute top-0 left-0 rounded-[calc(var(--radius)*0.5)] bg-primary px-2.5 py-1 text-xs font-medium whitespace-nowrap text-primary-foreground tabular-nums">
          {tasks[now.task] ?? tasks[0]}
        </p>
      </Scene>
      <div className="mx-auto mt-2 min-h-18 max-w-md text-center">
        <p className="font-semibold tracking-tight">{shown.title}</p>
        {shown.detail && <p className="mt-1 text-sm leading-relaxed text-muted">{shown.detail}</p>}
      </div>
      <ol className="sr-only">
        {steps.map((step) => <li key={step.title}>{`${step.title}${step.detail ? `: ${step.detail}` : ""}`}</li>)}
      </ol>
    </div>
  );
}
