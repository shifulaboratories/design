"use client";
/**
 * ThreadStatus: a loop of yarn, tied in a knot that keeps turning while you wait. When the work is done it comes undone and snaps into a check. If it fails it pulls into a cross.
 *
 * Use when: saving, publishing, syncing or paying takes a moment and the same spot should show the wait and the result.
 *
 * Usage:
 * ```tsx
 * <ThreadStatus status={saving ? "loading" : failed ? "error" : "success"} labels={{ loading: "Saving", success: "Saved", error: "Not saved" }} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, useInView, useReducedMotion } from "@/lib/motion";

export type ThreadState = "loading" | "success" | "error";

export type ThreadStatusProps = {
  status: ThreadState;
  /** Width and height in pixels. It works from about 18, inside a button, up to 300. */
  size?: number;
  /** What each state says, shown beside or under the thread and read out. */
  labels?: Partial<Record<ThreadState, string>>;
  /** Where the label goes. "hidden" keeps it for screen readers only. */
  label?: "beside" | "below" | "hidden";
  className?: string;
};

const words: Record<ThreadState, string> = { loading: "Working", success: "Done", error: "Something went wrong" };
const tones: Record<ThreadState, string> = { loading: "text-accent", success: "text-success", error: "text-danger" };

const POINTS = 168;
type Point = [x: number, y: number, z: number];

/** Where a point sits along a path of corners, evenly spaced. */
function along(corners: [number, number][], share: number): Point {
  const legs = corners.slice(1).map((c, i) => Math.hypot(c[0] - corners[i][0], c[1] - corners[i][1]));
  let left = share * legs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < legs.length; i++) {
    if (left <= legs[i] || i === legs.length - 1) {
      const t = Math.min(1, left / legs[i]);
      return [corners[i][0] + (corners[i + 1][0] - corners[i][0]) * t, corners[i][1] + (corners[i + 1][1] - corners[i][1]) * t, 0];
    }
    left -= legs[i];
  }
  return [0, 0, 0];
}

const spread = (corners: [number, number][]) => Array.from({ length: POINTS }, (_, i) => along(corners, i / POINTS));
// The yarn is one closed loop, so each mark is a path that ends where it began: out and back along the same line.
const shapes = {
  success: spread([[-0.66, 0.06], [-0.2, 0.52], [0.7, -0.5], [-0.2, 0.52], [-0.66, 0.06]]),
  error: spread([[0, 0], [-0.52, -0.52], [0, 0], [0.52, -0.52], [0, 0], [0.52, 0.52], [0, 0], [-0.52, 0.52], [0, 0]]),
};

/** A trefoil knot, tumbling. */
function knot(i: number, time: number): Point {
  const a = (i / POINTS) * Math.PI * 2 + time * 0.55;
  const x = (Math.sin(a) + 2 * Math.sin(2 * a)) / 3.55;
  const y = (Math.cos(a) - 2 * Math.cos(2 * a)) / 3.55;
  const z = -Math.sin(3 * a) * 0.36;
  const [turn, tip] = [time * 1.5, 0.5 + Math.sin(time * 0.8) * 0.35];
  const [cy, sy, cx, sx] = [Math.cos(turn), Math.sin(turn), Math.cos(tip), Math.sin(tip)];
  const [x1, z1] = [x * cy + z * sy, z * cy - x * sy];
  return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
}

function createYarn() {
  const at = Array.from({ length: POINTS }, (_, i) => knot(i, 0.35));
  const speed = at.map((): Point => [0, 0, 0]);
  let status: ThreadState = "loading";
  let before: ThreadState = "loading";
  let since = 10;
  let time = 0.35;

  const goal = (i: number): Point => {
    // One end is pulled first and the rest follows.
    const order = Math.abs(1 - (2 * i) / POINTS);
    const now = since > order * 0.22 ? status : before;
    return now === "loading" ? knot(i, time) : shapes[now][i];
  };

  return {
    set(next: ThreadState, still: boolean) {
      if (next !== status) {
        before = status;
        status = next;
        since = 0;
      }
      if (still) {
        since = 10;
        time = 0.35;
        at.forEach((p, i) => Object.assign(p, goal(i)));
      }
    },
    /** Moves everything on. Returns false once it has come to rest. */
    step(dt: number) {
      time += dt;
      since += dt;
      const [pull, drag] = status === "loading" ? [260, 24] : [330, 17];
      let moving = status === "loading" || since < 0.8;
      for (let part = 0; part < 4; part++)
        for (let i = 0; i < POINTS; i++) {
          const to = goal(i);
          for (let k = 0; k < 3; k++) {
            speed[i][k] += ((to[k] - at[i][k]) * pull - speed[i][k] * drag) * (dt / 4);
            at[i][k] += speed[i][k] * (dt / 4);
          }
          if (Math.abs(speed[i][0]) + Math.abs(speed[i][1]) > 0.004) moving = true;
        }
      return moving;
    },
    draw(canvas: HTMLCanvasElement, size: number) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      const px = Math.round(size * ratio);
      if (canvas.width !== px) canvas.width = canvas.height = px;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const thick = Math.max(2, size * 0.085);
      const reach = size / 2 - thick * 0.75;
      const spots = at.map(([x, y, z]) => {
        const near = 1 / (1 - z * 0.22);
        return { x: size / 2 + x * reach * near, y: size / 2 + y * reach * near, z, w: thick * near };
      });
      const ink = getComputedStyle(canvas).color;

      // A ring goes out as it snaps tight.
      if (status !== "loading" && since < 0.75) {
        const t = clamp((since - 0.12) / 0.6);
        if (t > 0) {
          ctx.globalAlpha = (1 - t) * 0.5;
          ctx.strokeStyle = ink;
          ctx.lineWidth = thick * 0.5 * (1 - t);
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, (0.35 + 0.6 * (1 - (1 - t) ** 3)) * reach, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // Where each piece starts along the yarn, so the twist stays even however far it is stretched.
      const starts = [0];
      spots.forEach((p, i) => starts.push(starts[i] + Math.hypot(spots[(i + 1) % POINTS].x - p.x, spots[(i + 1) % POINTS].y - p.y)));
      const total = starts[POINTS];
      const gap = total / Math.max(1, Math.round(total / (thick * 0.55)));
      const tied = status === "loading" || since < 0.4;
      const order = spots.map((_, i) => i).sort((a, b) => spots[a].z - spots[b].z);
      for (const i of order) {
        const p = spots[i];
        const q = spots[(i + 1) % POINTS];
        const r = spots[(i + 2) % POINTS];
        const long = starts[i + 1] - starts[i];
        if (long < 0.01) continue;
        const [dx, dy] = [(q.x - p.x) / long, (q.y - p.y) / long];
        /** A line from one spot to another, measured along and across this piece. */
        const line = (s0: number, v0: number, s1: number, v1: number) => {
          ctx.beginPath();
          ctx.moveTo(p.x + dx * s0 - dy * v0, p.y + dy * s0 + dx * v0);
          ctx.lineTo(p.x + dx * s1 - dy * v1, p.y + dy * s1 + dx * v1);
          ctx.stroke();
        };
        // Shade whatever passes behind, so crossings read as over and under. When tiny, cut a gap instead.
        const crosses =
          tied &&
          spots.some((o, k) => {
            const apart = Math.abs(k - i);
            return Math.min(apart, POINTS - apart) > 12 && o.z < p.z && Math.abs(o.x - p.x) + Math.abs(o.y - p.y) < p.w * 1.7;
          });
        if (crosses) {
          const small = thick < 3.4;
          ctx.globalCompositeOperation = small ? "destination-out" : "source-atop";
          ctx.lineCap = "butt";
          ctx.strokeStyle = small ? "#000" : "rgb(0 0 0 / 0.2)";
          for (const wide of small ? [1.75] : [1.6, 1.3]) {
            ctx.lineWidth = p.w * wide;
            line(0, 0, long, 0);
          }
          ctx.globalCompositeOperation = "source-over";
        }
        // Round only where it bends, so a piece never paints over its neighbour's strands.
        const bend = Math.abs(Math.atan2(dx * (r.y - q.y) - dy * (r.x - q.x), dx * (r.x - q.x) + dy * (r.y - q.y)));
        ctx.lineCap = bend > 0.35 || thick < 3.4 ? "round" : "butt";
        ctx.strokeStyle = ink;
        ctx.lineWidth = p.w;
        const lap = ctx.lineCap === "butt" ? p.w * 0.06 + 0.4 : 0;
        line(-lap, 0, long + lap, 0);
        if (thick < 3.4) continue;
        // Darker further away.
        ctx.globalCompositeOperation = "source-atop";
        const shade = clamp(0.12 - p.z * 0.42, 0, 0.42);
        ctx.strokeStyle = `rgb(0 0 0 / ${shade.toFixed(3)})`;
        line(-lap, 0, long + lap, 0);
        ctx.lineCap = "butt";
        const reachOut = p.w * 0.42;
        for (let k = Math.floor((starts[i] - reachOut) / gap); k * gap < starts[i + 1] + reachOut; k++) {
          // Each strand slants across the yarn; draw the part that falls on this piece.
          const from = clamp(k * gap - reachOut - starts[i], 0, long);
          const to = clamp(k * gap + reachOut - starts[i], 0, long);
          if (to <= from) continue;
          const across = (at: number) => ((at + starts[i] - k * gap) / reachOut) * 0.5 * p.w;
          const [a, b] = [from - 0.2, to + 0.2];
          for (const [side, color] of [[0, "rgb(0 0 0 / 0.36)"], [0.15, "rgb(255 255 255 / 0.24)"]] as const) {
            ctx.fillStyle = color;
            // Square ends, so the parts of a strand on neighbouring pieces join up.
            const half = Math.max(0.45, p.w * 0.075);
            ctx.beginPath();
            for (const [s, v] of [[a, across(a) - half], [b, across(b) - half], [b, across(b) + half], [a, across(a) + half]]) {
              const w = v - side * p.w;
              ctx.lineTo(p.x + dx * s - dy * w, p.y + dy * s + dx * w);
            }
            ctx.fill();
          }
        }
        ctx.globalCompositeOperation = "source-over";
      }
    },
  };
}

export function ThreadStatus({ status, size = 48, labels, label = "beside", className }: ThreadStatusProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const [yarn] = React.useState(createYarn);
  const reduced = useReducedMotion();
  const inView = useInView(canvas, { margin: "80px" });
  const text = labels?.[status] ?? words[status];

  React.useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    yarn.set(status, reduced);
    const draw = () => yarn.draw(el, size);
    draw();
    // The colour fades in CSS, also when the theme changes, so draw again once it lands.
    el.addEventListener("transitionend", draw);
    const loop = createLoop((dt) => {
      const moving = yarn.step(dt);
      draw();
      return moving;
    });
    if (inView && !reduced) loop.start();
    return () => {
      el.removeEventListener("transitionend", draw);
      loop.stop();
    };
  }, [yarn, status, size, inView, reduced]);

  return (
    <span className={cn("inline-flex max-w-full items-center", label === "below" ? "flex-col gap-3 text-center" : "gap-2.5", className)}>
      <style href="sd-thread-status" precedence="default">{`
        @keyframes sd-thread-in { from { opacity: 0; transform: translateY(0.5em); } }
      `}</style>
      <canvas ref={canvas} aria-hidden width={size} height={size} style={{ width: size, height: size }} className={cn("shrink-0 transition-colors duration-200", tones[status])} />
      <span role="status" className={cn("min-w-0", label === "hidden" && "sr-only")}>
        <span key={text} className="inline-block motion-reduce:animate-none!" style={{ animation: "sd-thread-in 320ms cubic-bezier(0.2, 0.9, 0.3, 1) both" }}>
          {text}
        </span>
      </span>
    </span>
  );
}
