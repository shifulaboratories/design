"use client";
/**
 * AgentCursors: a team of AI cursors working inside your real interface. They move, type, click and drag, say what they are doing, and step aside when a person takes over.
 *
 * Use when: agents work in a screen people already know, or a product demo should play itself.
 *
 * Usage:
 * ```tsx
 * <AgentCursors
 *   agents={[{ id: "writer", name: "Writer", steps: [{ to: "title", type: "Hello", say: "Trying a shorter title" }] }]}
 *   onAct={({ to, value }) => to === "title" && setTitle(value)}
 * >
 *   <h1 data-agent-target="title">{title}</h1>
 * </AgentCursors>
 * ```
 */
import * as React from "react";
import { Hand, MousePointer2, Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, damp, lerp, useInView, useReducedMotion } from "@/lib/motion";

export type AgentStep = {
  /** The `data-agent-target` it goes to. */
  to: string;
  /** Types this there, letter by letter. */
  type?: string;
  /** Presses it. */
  click?: boolean;
  /** Picks it up and carries it to another target. */
  dragTo?: string;
  /** Seconds to wait before setting off. */
  wait?: number;
  /** Shown beside the cursor while it works on this. */
  say?: string;
};
export type WorkingAgent = { id: string; name: string; steps: AgentStep[] };
export type AgentAct = { agent: string; to: string; kind: "type" | "click" | "drop"; /** The text so far, or where it was dropped. */ value: string };

export type AgentCursorsProps = {
  /** Everyone works at the same time, each through their own steps. */
  agents: WorkingAgent[];
  /** Change your interface here: the cursors only act the part. */
  onAct: (act: AgentAct) => void;
  /** Put your interface back as it was. Shows the replay button. */
  onReset?: () => void;
  /** Contains elements marked with `data-agent-target`. */
  children: React.ReactNode;
  className?: string;
};

type Worker = {
  step: number;
  phase: "wait" | "move" | "work" | "carry" | "done";
  clock: number;
  x: number;
  y: number;
  from: [number, number];
  goal: [number, number];
  typed: number;
  /** How far it has backed away from a person's pointer. */
  shyX: number;
  shyY: number;
  lean: number;
};

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const find = (root: HTMLElement, name: string) => root.querySelector<HTMLElement>(`[data-agent-target="${CSS.escape(name)}"]`);

export function AgentCursors({ agents, onAct, onReset, children, className }: AgentCursorsProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const layer = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root, { amount: 0.25 });
  const [driver, setDriver] = React.useState<"agents" | "person">("agents");
  const [finished, setFinished] = React.useState(false);
  const [says, setSays] = React.useState<Record<string, string | undefined>>({});
  const [round, setRound] = React.useState(0);
  const workers = React.useRef<Worker[]>([]);
  const latest = React.useRef({ onAct, agents });
  React.useEffect(() => {
    latest.current = { onAct, agents };
  });
  const ids = agents.map((a) => a.id).join("|");

  React.useEffect(() => {
    workers.current = [];
  }, [ids, round]);

  // Without motion the work is simply done.
  React.useEffect(() => {
    if (!reduced) return;
    for (const agent of latest.current.agents)
      for (const s of agent.steps) {
        if (s.type) latest.current.onAct({ agent: agent.id, to: s.to, kind: "type", value: s.type });
        if (s.click) latest.current.onAct({ agent: agent.id, to: s.to, kind: "click", value: "" });
        if (s.dragTo) latest.current.onAct({ agent: agent.id, to: s.to, kind: "drop", value: s.dragTo });
      }
  }, [reduced, ids]);

  React.useEffect(() => {
    const el = root.current, over = layer.current;
    if (!el || !over || !inView || reduced) return;
    const mouse = { x: -999, y: -999 };
    const spot = (name: string, late = false): [number, number] | null => {
      const target = find(el, name);
      if (!target) return null;
      const box = el.getBoundingClientRect(), t = target.getBoundingClientRect();
      // Land inside the target, lower right of its middle, or at the end of what is being typed.
      return [t.left - box.left + t.width * (late ? 0.5 : 0.62), t.top - box.top + t.height * (late ? 0.5 : 0.66)];
    };
    if (!workers.current.length) {
      const { width, height } = el.getBoundingClientRect();
      workers.current = latest.current.agents.map((_, i) => {
        // They come in from the sides.
        const x = i % 2 ? width + 30 : -40, y = height * (0.25 + (0.6 * i) / Math.max(1, latest.current.agents.length - 1));
        return { step: 0, phase: "wait", clock: 0, x, y, from: [x, y], goal: [x, y], typed: 0, shyX: 0, shyY: 0, lean: 0 };
      });
    }

    const loop = createLoop((dt) => {
      const { width, height } = el.getBoundingClientRect();
      let working = 0;
      latest.current.agents.forEach((agent, i) => {
        const w = workers.current[i];
        const cursor = over.querySelector<HTMLElement>(`[data-cursor="${i}"]`);
        const frame = over.querySelector<HTMLElement>(`[data-frame="${i}"]`);
        if (!w || !cursor || !frame) return;
        const step = agent.steps[w.step];
        const act = (kind: AgentAct["kind"], value: string) => latest.current.onAct({ agent: agent.id, to: step.to, kind, value });
        const before = w.x;
        let held = false;
        let down = false;
        const next = () => {
          w.step++;
          w.clock = 0;
          w.typed = 0;
          w.phase = w.step < agent.steps.length ? "wait" : "done";
          if (w.phase === "done") setSays((s) => ({ ...s, [agent.id]: undefined }));
        };

        if (driver === "person") {
          // Off to the side, out of the way.
          w.x = damp(w.x, width - 26 - i * 22, 5, dt);
          w.y = damp(w.y, height - 24, 5, dt);
          w.from = [w.x, w.y];
          if (w.phase === "move") w.clock = 0;
          const carried = step?.dragTo ? find(el, step.to) : null;
          if (carried && w.phase === "carry") {
            carried.style.translate = "";
            w.phase = "wait";
          }
        } else if (step) {
          working++;
          w.clock += dt;
          if (w.phase === "wait" && w.clock > (step.wait ?? 0.25)) {
            w.phase = "move";
            w.clock = 0;
            w.from = [w.x, w.y];
            setSays((s) => ({ ...s, [agent.id]: step.say }));
          }
          if (w.phase === "move" || w.phase === "carry") {
            const goal = spot(w.phase === "carry" ? step.dragTo! : step.to, w.phase === "carry");
            if (!goal) next();
            else {
              const far = Math.hypot(goal[0] - w.from[0], goal[1] - w.from[1]);
              const t = clamp(w.clock / (0.38 + far / 850));
              const u = ease(t);
              // A slight arc, as a hand would.
              const bow = Math.sin(u * Math.PI) * Math.min(60, far * 0.16) * (i % 2 ? 1 : -1);
              const long = far || 1;
              w.x = lerp(w.from[0], goal[0], u) + ((goal[1] - w.from[1]) / long) * bow;
              w.y = lerp(w.from[1], goal[1], u) - ((goal[0] - w.from[0]) / long) * bow;
              const thing = w.phase === "carry" ? find(el, step.to) : null;
              if (thing) {
                held = true;
                thing.style.translate = `${(w.x - w.from[0]).toFixed(1)}px ${(w.y - w.from[1]).toFixed(1)}px`;
              }
              if (t >= 1) {
                if (w.phase === "carry") {
                  if (thing) thing.style.translate = "";
                  act("drop", step.dragTo!);
                  next();
                } else {
                  w.phase = "work";
                  w.clock = 0;
                }
              }
            }
          } else if (w.phase === "work") {
            down = !!(step.click || step.dragTo) && w.clock > 0.12 && w.clock < 0.3;
            if (step.type) {
              // Quick bursts with small pauses, not a metronome.
              const pace = 22 + Math.sin(w.typed * 1.7) * 9;
              if (w.clock * pace > 1 && w.typed < step.type.length) {
                w.typed++;
                w.clock = 0;
                act("type", step.type.slice(0, w.typed));
              }
              if (w.typed >= step.type.length && w.clock > 0.4) next();
            } else if (step.click) {
              if (w.typed === 0 && w.clock > 0.2) {
                w.typed = 1;
                act("click", "");
                cursor.querySelector("[data-ripple]")?.animate([{ transform: "scale(.2)", opacity: 0.7 }, { transform: "scale(2.6)", opacity: 0 }], { duration: 520, easing: "ease-out" });
              }
              if (w.clock > 0.6) next();
            } else if (step.dragTo) {
              if (w.clock > 0.25) {
                w.phase = "carry";
                w.clock = 0;
                w.from = [w.x, w.y];
              }
            } else if (w.clock > 0.7) next();
          }
        } else {
          // Finished: a beat to admire it, then off the way it came.
          w.clock += dt;
          if (w.clock > 0.5) w.x = damp(w.x, i % 2 ? width + 60 : -260, 3, dt);
        }

        // Make room for a person's pointer.
        const dx = w.x - mouse.x, dy = w.y - mouse.y, near = Math.hypot(dx, dy) || 1;
        const push = driver === "agents" ? clamp(1 - near / 90) * 46 : 0;
        w.shyX = damp(w.shyX, (dx / near) * push, 10, dt);
        w.shyY = damp(w.shyY, (dy / near) * push, 10, dt);
        w.lean = damp(w.lean, clamp(((w.x - before) / Math.max(dt, 0.001)) * 0.018, -16, 16), 9, dt);
        cursor.style.transform = `translate(${(w.x + w.shyX).toFixed(1)}px, ${(w.y + w.shyY).toFixed(1)}px)`;
        cursor.style.setProperty("--lean", `${w.lean.toFixed(1)}deg`);
        cursor.style.setProperty("--press", down || held ? "0.82" : "1");
        cursor.toggleAttribute("data-flip", w.x > width * 0.6);
        cursor.style.visibility = w.phase === "done" && w.clock > 3 ? "hidden" : "visible";
        cursor.toggleAttribute("data-parked", driver === "person");

        const target = step && driver === "agents" && (w.phase === "work" || w.phase === "carry" || (w.phase === "move" && w.clock > 0.3)) ? find(el, step.to) : null;
        frame.style.opacity = target ? "1" : "0";
        if (target) {
          const box = el.getBoundingClientRect(), t = target.getBoundingClientRect();
          frame.style.transform = `translate(${t.left - box.left - 6}px, ${t.top - box.top - 6}px)`;
          frame.style.width = `${t.width + 12}px`;
          frame.style.height = `${t.height + 12}px`;
        }
      });
      setFinished(driver === "agents" && !working);
      // Nothing left to move once everyone has gone.
      return working > 0 || driver === "person" || workers.current.some((w) => w.clock < 3.2);
    });
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      mouse.x = e.clientX - box.left;
      mouse.y = e.clientY - box.top;
    };
    const leave = () => Object.assign(mouse, { x: -999, y: -999 });
    // The cursors never fire real events, so any press or key here is a person's.
    const take = () => setDriver("person");
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", take);
    el.addEventListener("keydown", take);
    loop.start();
    return () => {
      loop.stop();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", take);
      el.removeEventListener("keydown", take);
    };
  }, [inView, reduced, driver, ids, round]);

  const again = finished && driver === "agents" && !!onReset;
  const busy = driver === "agents" && !finished && !reduced;

  return (
    <div className={cn("w-full text-foreground", className)}>
      <div ref={root} className="relative">
        {children}
        <div ref={layer} aria-hidden className="pointer-events-none absolute -inset-x-3 -inset-y-2 z-20 overflow-clip motion-reduce:hidden">
          <div className="absolute inset-x-3 inset-y-2">
            {agents.map((a, i) => (
              <div key={a.id} className="sd-agent contents" style={{ "--turn": `${Math.round((i / agents.length) * 360)}` } as React.CSSProperties}>
                <div data-frame={i} className="absolute top-0 left-0 rounded-[calc(var(--radius)*0.7)] border-2 border-(--agent) opacity-0 transition-opacity motion-reduce:transition-none duration-200" />
                <div data-cursor={i} className="group/cursor absolute top-0 left-0 transition-opacity motion-reduce:transition-none duration-300 data-parked:opacity-45" style={{ transform: "translate(-80px, -80px)" }}>
                  <span data-ripple className="absolute -top-3 -left-3 size-6 rounded-full border-2 border-(--agent) opacity-0" />
                  <svg viewBox="0 0 24 24" className="size-6 origin-top-left fill-(--agent) stroke-background drop-shadow-md transition-[scale] motion-reduce:transition-none duration-100" style={{ rotate: "var(--lean)", scale: "var(--press)" }} strokeWidth={1.6} strokeLinejoin="round">
                    <path d="M3 2.5 20.5 10l-7.6 2.6L9.8 20z" />
                  </svg>
                  <span className="absolute top-5 left-4 flex transition-opacity motion-reduce:transition-none duration-200 group-data-parked/cursor:opacity-0 w-max max-w-52 flex-col rounded-[calc(var(--radius)*0.7)] rounded-tl-[3px] border-2 border-(--agent) bg-surface px-2 py-0.5 text-xs leading-snug shadow-ui group-data-flip/cursor:right-0 group-data-flip/cursor:left-auto group-data-flip/cursor:rounded-tl-[calc(var(--radius)*0.7)] group-data-flip/cursor:rounded-tr-[3px]">
                    <span className="font-semibold">{a.name}</span>
                    {says[a.id] && driver === "agents" && <span key={says[a.id]} className="sd-agent-say">{says[a.id]}</span>}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex min-h-10 flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm motion-reduce:hidden">
        <p role="status" className="text-muted">
          {driver === "person" ? "You have the page. The agents are waiting." : finished ? "All done. Try it yourself." : `${agents.length} agents at work`}
        </p>
        <button
          type="button"
          onClick={() => {
            if (again) {
              onReset?.();
              setRound((r) => r + 1);
              setFinished(false);
            } else setDriver(driver === "agents" ? "person" : "agents");
          }}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium transition-colors motion-reduce:transition-none hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {again ? <RotateCcw aria-hidden className="size-4" /> : busy ? <Hand aria-hidden className="size-4" /> : driver === "person" ? <Play aria-hidden className="size-4" /> : <MousePointer2 aria-hidden className="size-4" />}
          {again ? "Watch again" : driver === "agents" ? "Take over" : "Hand it back"}
        </button>
      </div>
      <style href="sd-agent-cursors" precedence="default">{`
        .sd-agent { --agent: var(--accent) }
        @supports (color: oklch(from red l c h)) { .sd-agent { --agent: oklch(from var(--accent) l c calc(h + var(--turn))) } }
        @keyframes sd-agent-say { from { transform: translateY(-4px) } }
        .sd-agent-say { animation: sd-agent-say .25s ease-out }
      `}</style>
    </div>
  );
}
