"use client";
/**
 * LanyardBadge: a pass hanging from a woven strap. Grab it, fling it, turn it over: it swings, twists and settles like the real thing.
 *
 * Use when: an event, team or membership page should hand people something that feels like theirs, like a speaker pass or a welcome badge.
 *
 * Usage:
 * ```tsx
 * <LanyardBadge label="Ana Ruiz's pass" strap="FORM 27" back={<img src="/map.png" alt="Venue map" />}>
 *   <p>Speaker</p>
 *   <h3>Ana Ruiz</h3>
 * </LanyardBadge>
 * ```
 */
import * as React from "react";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, useInView, useReducedMotion } from "@/lib/motion";
import { createRope } from "@/lib/rope";

export type LanyardBadgeProps = {
  /** Whose or what pass it is, for screen readers. */
  label: string;
  /** Front of the pass. */
  children: React.ReactNode;
  /** Back of the pass. Leave out for a blank back with the strap text on it. */
  back?: React.ReactNode;
  /** Words woven into the strap. */
  strap?: string;
  className?: string;
};

const CARD = { width: 232, height: 324 };
/** From the clip down to the middle of the card. */
const DROP = CARD.height / 2 + 34;
const STRIDE = 1 / 180;

export function LanyardBadge({ label, children, back, strap = "", className }: LanyardBadgeProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const card = React.useRef<HTMLDivElement>(null);
  const shade = React.useRef<HTMLDivElement>(null);
  const [turned, setTurned] = React.useState(false);
  const reduced = useReducedMotion();
  const inView = useInView(root);
  const swing = React.useRef<{ flip: (to: boolean) => void; nudge: (x: number, y: number) => void }>({ flip: () => {}, nudge: () => {} });

  React.useEffect(() => {
    const box = root.current!, el = card.current!, ctx = canvas.current!.getContext("2d")!;
    let width = 0, height = 0, dpr = 1, length = 0, scale = 1;
    let rope = createRope({ points: 14, length: 100 });
    // The card: its middle, where it was, and how far it is turned and tipped.
    const mid = { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0 };
    const twist = { at: 0, speed: 0, goal: 0 };
    const tip = { at: 0, speed: 0 };
    let held: { id: number; dx: number; dy: number; x: number; y: number; moved: number; side: number; up: number } | null = null;
    let calm = 0, spare = 0, colors = { a: "", b: "", ink: "", metal: "" };

    const measure = () => {
      width = box.clientWidth;
      height = box.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      Object.assign(canvas.current!, { width: Math.round(width * dpr), height: Math.round(height * dpr) });
      scale = clamp(Math.min(width / 300, height / 560), 0.6, 1.25);
      length = Math.max(60, height - (CARD.height + 34) * scale - 34);
    };
    const place = (still: boolean) => {
      // It starts off to one side and swings in.
      const lean = still ? 0 : 0.5;
      rope = createRope({ points: 14, length, from: [width / 2, -10, 0], along: [Math.sin(lean), Math.cos(lean), 0] });
      rope.pin(0, width / 2, -10, 0);
      const [x, y] = rope.point(13);
      Object.assign(mid, { x: x + Math.sin(lean) * DROP * scale, y: y + Math.cos(lean) * DROP * scale, z: 0 });
      Object.assign(mid, { px: mid.x, py: mid.y, pz: 0 });
      twist.at = still ? twist.goal : twist.goal - 50;
      calm = 0;
    };
    const readColors = () => {
      const css = getComputedStyle(el);
      colors = { a: css.getPropertyValue("--strap-a"), b: css.getPropertyValue("--strap-b"), ink: css.getPropertyValue("--strap-ink"), metal: css.getPropertyValue("--strap-metal") };
      const probe = document.createElement("span");
      box.append(probe);
      for (const [key, value] of [["a", "var(--accent)"], ["b", "color-mix(in oklab, var(--accent) 72%, black)"], ["ink", "var(--accent-foreground)"], ["metal", "color-mix(in oklab, var(--foreground) 45%, var(--background))"]] as const) {
        probe.style.color = value;
        colors[key] = getComputedStyle(probe).color;
      }
      probe.remove();
    };

    const step = () => {
      const drop = DROP * scale, end = 13 * 3;
      if (held) {
        // Pulling further than the strap reaches gets stiff rather than stopping dead.
        const tx = held.x - held.dx, ty = held.y - held.dy;
        const far = Math.hypot(tx - width / 2, ty + 10) || 1, reach = length + drop;
        const k = far > reach ? (reach + (far - reach) * 0.12) / far : 1;
        const gx = width / 2 + (tx - width / 2) * k, gy = -10 + (ty + 10) * k;
        mid.px = mid.x;
        mid.py = mid.y;
        mid.pz = mid.z;
        mid.x += (gx - mid.x) * 0.14;
        mid.y += (gy - mid.y) * 0.14;
        mid.z += (40 - mid.z) * 0.04;
      } else {
        const keep = 0.9955;
        for (const [k, p, g] of [["x", "px", 0], ["y", "py", 3000], ["z", "pz", -mid.z * 9]] as const) {
          const v = (mid[k] - mid[p]) * keep;
          mid[p] = mid[k];
          mid[k] += v + g * STRIDE * STRIDE;
        }
      }
      rope.step(STRIDE + 1e-9, { gravity: [0, 3000, 0], keep: 0.3, stiff: 0.05 });
      // The card is far heavier than the strap, so the strap's end does most of the giving.
      for (let i = 0; i < 6; i++) {
        const dx = mid.x - rope.at[end], dy = mid.y - rope.at[end + 1], dz = mid.z - rope.at[end + 2];
        const far = Math.hypot(dx, dy, dz) || 1, off = (far - drop) / far;
        rope.at[end] += dx * off * 0.9;
        rope.at[end + 1] += dy * off * 0.9;
        rope.at[end + 2] += dz * off * 0.9;
        if (!held) {
          mid.x -= dx * off * 0.1;
          mid.y -= dy * off * 0.1;
          mid.z -= dz * off * 0.1;
        }
        // Nor can it hang lower than strap and card together.
        const hx = rope.at[end] - width / 2, hy = rope.at[end + 1] + 10, hz = rope.at[end + 2], hang = Math.hypot(hx, hy, hz);
        if (hang > length * 1.015) {
          const pull = (hang - length * 1.015) / hang;
          rope.at[end] -= hx * pull;
          rope.at[end + 1] -= hy * pull;
          rope.at[end + 2] -= hz * pull;
          if (!held) {
            mid.x -= hx * pull;
            mid.y -= hy * pull;
            mid.z -= hz * pull;
          }
        }
      }
      const vx = (mid.x - mid.px) / STRIDE, vy = (mid.y - mid.py) / STRIDE;
      // Sideways speed catches the air on one edge; a hand off centre turns it.
      const push = vx * 0.55 + (held ? held.side * (Math.abs(vx) + Math.abs(vy)) * 0.6 : 0);
      twist.speed += ((twist.goal - twist.at) * 34 - twist.speed * 2.6 + push * 2.4) * STRIDE;
      twist.at += twist.speed * STRIDE;
      tip.speed += (((held ? held.up * -14 : 0) + clamp(-vy * 0.012, -24, 24) - tip.at) * 90 - tip.speed * 9) * STRIDE;
      tip.at += tip.speed * STRIDE;
      const busy = Math.abs(vx) + Math.abs(vy) > 3 || Math.abs(twist.speed) > 1.5 || Math.abs(twist.at - twist.goal) > 0.4 || Math.abs(tip.speed) > 1;
      calm = held || busy ? 0 : calm + STRIDE;
    };

    const paint = () => {
      const x = rope.at[39], y = rope.at[40];
      const lean = Math.atan2(mid.x - x, mid.y - y);
      el.style.transform = `translate(${(mid.x - CARD.width / 2).toFixed(2)}px, ${(mid.y - CARD.height / 2).toFixed(2)}px) translateZ(${mid.z.toFixed(1)}px) rotateZ(${((-lean * 180) / Math.PI).toFixed(2)}deg) rotateY(${twist.at.toFixed(2)}deg) rotateX(${tip.at.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      const face = ((twist.at % 360) + 360) % 360;
      shade.current!.style.setProperty("--glare", `${(50 + Math.sin((face * Math.PI) / 180) * 160 + lean * 60).toFixed(1)}%`);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const n = 14, wide = 21 * scale;
      // Smooth line down the middle of the strap.
      const line: { x: number; y: number }[] = [];
      for (let i = 0; i < n - 1; i++) {
        const p = (k: number) => rope.point(clamp(k, 0, n - 1));
        const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
        for (let s = 0; s < 6; s++) {
          const t = s / 6, t2 = t * t, t3 = t2 * t;
          const mix = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
          line.push({ x: mix(0), y: mix(1) });
        }
      }
      line.push({ x, y });
      const last = line.length - 1;
      // Both halves of the loop come down from the neck and meet at the clip, turning with the card.
      const half = (side: number) => {
        const edge = line.map((p, i) => {
          const q = line[Math.min(last, i + 1)], o = line[Math.max(0, i - 1)];
          const long = Math.hypot(q.x - o.x, q.y - o.y) || 1, nx = -(q.y - o.y) / long, ny = (q.x - o.x) / long;
          const t = i / last, turn = ((twist.at - (Math.round(twist.at / 180) * 180)) * Math.PI) / 180;
          const apart = side * (1 - t) ** 1.3 * 46 * scale;
          const w = (wide / 2) * Math.max(0.16, Math.abs(Math.cos(turn * t * t)));
          return { x: p.x + nx * apart, y: p.y + ny * apart, nx, ny, w };
        });
        ctx.beginPath();
        edge.forEach((e, i) => (i ? ctx.lineTo(e.x + e.nx * e.w, e.y + e.ny * e.w) : ctx.moveTo(e.x + e.nx * e.w, e.y + e.ny * e.w)));
        for (let i = last; i >= 0; i--) ctx.lineTo(edge[i].x - edge[i].nx * edge[i].w, edge[i].y - edge[i].ny * edge[i].w);
        ctx.closePath();
        ctx.fillStyle = side > 0 ? colors.b : colors.a;
        ctx.fill();
        ctx.save();
        ctx.clip();
        // Woven edge, and the stitching just inside it.
        ctx.strokeStyle = "rgb(0 0 0 / 0.16)";
        ctx.lineWidth = 2.5 * scale;
        ctx.stroke();
        ctx.setLineDash([3 * scale, 3 * scale]);
        ctx.strokeStyle = "rgb(255 255 255 / 0.4)";
        ctx.lineWidth = scale;
        for (const s of [-0.68, 0.68]) {
          ctx.beginPath();
          edge.forEach((e, i) => (i ? ctx.lineTo(e.x + e.nx * e.w * s, e.y + e.ny * e.w * s) : ctx.moveTo(e.x + e.nx * e.w * s, e.y + e.ny * e.w * s)));
          ctx.stroke();
        }
        ctx.restore();
        if (side > 0 || !strap) return;
        ctx.fillStyle = colors.ink;
        ctx.font = `700 ${11 * scale}px ${getComputedStyle(box).fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const words = `${strap.toUpperCase()}   `;
        let walked = 0, next = 14 * scale, k = 0;
        for (let i = 1; i < last - 3; i++) {
          const a = edge[i - 1], b = edge[i], long = Math.hypot(b.x - a.x, b.y - a.y);
          while (next < walked + long) {
            const t = (next - walked) / long, ch = words[k++ % words.length], w = ctx.measureText(ch).width + 1.4 * scale;
            ctx.save();
            ctx.translate(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
            ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
            ctx.scale(1, b.w / (wide / 2));
            ctx.fillText(ch, 0, 0.5);
            ctx.restore();
            next += Math.max(4, w);
          }
          walked += long;
        }
      };
      half(1);
      half(-1);

      // Metal: a crimp over the strap and a hook down to the slot in the card.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-lean);
      const flat = Math.max(0.3, Math.abs(Math.cos((twist.at * Math.PI) / 180)));
      ctx.scale(scale * flat, scale);
      const metal = ctx.createLinearGradient(-14, 0, 14, 0);
      for (const [stop, a] of [[0, 0.35], [0.3, 0.95], [0.5, 0.45], [0.75, 0.8], [1, 0.25]] as const) metal.addColorStop(stop, `rgb(255 255 255 / ${a})`);
      const part = (draw: () => void, stroke = 0) => {
        ctx.beginPath();
        draw();
        for (const paint of [colors.metal, metal]) {
          ctx.lineWidth = stroke;
          if (stroke) ctx.strokeStyle = paint;
          else ctx.fillStyle = paint;
          if (stroke) ctx.stroke();
          else ctx.fill();
        }
      };
      part(() => ctx.ellipse(0, 25, 7, 13, 0, 0, Math.PI * 2), 3.6);
      part(() => ctx.roundRect(-13, -9, 26, 15, 3));
      part(() => ctx.roundRect(-5, 4, 10, 11, 3));
      ctx.restore();
    };

    const loop = createLoop((dt) => {
      spare = Math.min(spare + dt, 0.04);
      for (; spare >= STRIDE; spare -= STRIDE) step();
      paint();
      return calm < 0.4;
    });
    const still = () => {
      place(true);
      for (let i = 0; i < 240; i++) step();
      twist.at = twist.goal;
      twist.speed = 0;
      paint();
    };
    const start = () => {
      calm = 0;
      if (reduced && !held) still();
      else if (inView) loop.start();
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target instanceof Element && e.target.closest("a, button, input"))) return;
      const b = box.getBoundingClientRect();
      const x = e.clientX - b.left, y = e.clientY - b.top;
      held = { id: e.pointerId, x, y, dx: x - mid.x, dy: y - mid.y, moved: 0, side: clamp((x - mid.x) / (CARD.width * 0.5 * scale), -1, 1), up: clamp((y - mid.y) / (CARD.height * 0.5 * scale), -1, 1) };
      el.setPointerCapture(e.pointerId);
      if (!reduced) start();
    };
    const move = (e: PointerEvent) => {
      if (held?.id !== e.pointerId) return;
      const b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      held.moved += Math.hypot(x - held.x, y - held.y);
      Object.assign(held, { x, y });
      if (!reduced) start();
    };
    const up = (e: PointerEvent) => {
      if (held?.id !== e.pointerId) return;
      const tapped = held.moved < 6 && e.type === "pointerup";
      held = null;
      if (tapped) setTurned((t) => !t);
      start();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    swing.current = {
      flip(to) {
        // Keep turning the same way each time.
        const goal = to ? 180 : 0;
        while (twist.goal % 360 !== goal) twist.goal += 180;
        if (!reduced) twist.speed += 120;
        start();
      },
      nudge(x, y) {
        mid.px -= x * STRIDE;
        mid.py -= y * STRIDE;
        start();
      },
    };
    measure();
    readColors();
    twist.goal = el.dataset.turned === "true" ? 180 : 0;
    if (reduced) still();
    else {
      place(false);
      paint();
      if (inView) loop.start();
    }
    const resize = new ResizeObserver(() => {
      if (box.clientWidth === width && box.clientHeight === height) return;
      measure();
      still();
    });
    resize.observe(box);
    const themed = new MutationObserver(() => {
      readColors();
      paint();
    });
    for (const target of new Set([document.documentElement, box.closest("[data-theme]")])) if (target) themed.observe(target, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    return () => {
      loop.stop();
      resize.disconnect();
      themed.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [reduced, inView, strap]);

  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) first.current = false;
    else swing.current.flip(turned);
  }, [turned]);

  const side = "absolute inset-0 overflow-hidden rounded-[18px] border border-border bg-surface text-foreground backface-hidden";
  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        const push = { ArrowLeft: [-1500, 0], ArrowRight: [1500, 0], ArrowUp: [0, -1500], ArrowDown: [0, 900] }[e.key];
        if (e.target !== e.currentTarget || !push) return;
        e.preventDefault();
        swing.current.nudge(push[0], push[1]);
      }}
      className={cn("relative h-[600px] w-full overflow-x-clip rounded-ui outline-none [perspective:1100px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent", className)}
    >
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      <div
        ref={card}
        data-turned={turned}
        style={{ width: CARD.width, height: CARD.height }}
        className="absolute top-0 left-0 cursor-grab touch-none select-none will-change-transform transform-3d active:cursor-grabbing"
      >
        {/* The edge: a few copies of the card's outline, close enough together to read as thickness. */}
        {[-1.5, -0.75, 0, 0.75, 1.5].map((z) => (
          <div key={z} aria-hidden style={{ transform: `translateZ(${z}px)` }} className="absolute inset-0 rounded-[18px] bg-[color-mix(in_oklab,var(--foreground)_22%,var(--surface))]" />
        ))}
        <div style={{ transform: "translateZ(2.2px)" }} className={cn(side, "shadow-ui")} inert={turned}>
          {children}
          <div ref={shade} aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(105deg,transparent_30%,rgb(255_255_255/0.34)_48%,transparent_62%)] bg-[length:300%_100%] bg-no-repeat [background-position:var(--glare,50%)_0] mix-blend-soft-light" />
        </div>
        <div style={{ transform: "rotateY(180deg) translateZ(2.2px)" }} className={side} inert={!turned}>
          {back ?? <div className="grid size-full place-items-center p-6 text-center text-2xl font-semibold tracking-tight">{strap || label}</div>}
        </div>
        {/* The slot the hook goes through. */}
        {[2.6, -2.6].map((z) => (
          <div key={z} aria-hidden style={{ transform: `translate(-50%) translateZ(${z}px)` }} className="absolute top-2.5 left-1/2 h-2.5 w-14 rounded-full bg-background shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)]" />
        ))}
      </div>
      <button
        type="button"
        onClick={() => setTurned((t) => !t)}
        className="absolute right-3 bottom-3 inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border border-border bg-surface px-3.5 text-sm font-medium text-foreground shadow-ui transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
      >
        <RotateCw aria-hidden className="size-4" />
        Turn over
      </button>
    </div>
  );
}
