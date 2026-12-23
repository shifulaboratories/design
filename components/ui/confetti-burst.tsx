"use client";
/**
 * ConfettiBurst: paper confetti that pops out of whatever it wraps. Each piece tumbles in real 3D,
 * catches the light as it turns, and flutters down. Fires each time `trigger` changes to a new number.
 *
 * Use when: someone finishes something worth celebrating, like a first sale, a paid invoice or a completed setup.
 * Keep it for real wins. On every save it gets old fast.
 *
 * Usage:
 * ```tsx
 * const [wins, setWins] = useState(0);
 * <ConfettiBurst trigger={wins}>
 *   <Button onClick={() => setWins(wins + 1)}>Mark as paid</Button>
 * </ConfettiBurst>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type ConfettiBurstProps = {
  /** Fires when this changes. 0 means not yet, so start there and add 1 for each success. */
  trigger: number;
  /** What the confetti comes out of, usually the button that was pressed. */
  children?: React.ReactNode;
  /**
   * Number of pieces.
   * @default 90
   */
  count?: number;
  /**
   * How hard it pops. 1 throws pieces about 300 pixels up.
   * @default 1
   */
  power?: number;
  /** CSS colours for the paper. Defaults to the theme's accent, success, warning and danger, with extra accent. */
  colors?: string[];
  className?: string;
};

type Piece = {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Rotation around each axis, and how fast it turns. */
  rx: number; ry: number; rz: number;
  sx: number; sy: number; sz: number;
  w: number; h: number;
  round: boolean;
  /** Index into the colours, which are read again on each frame so a theme switch shows at once. */
  color: number;
  sway: number;
  life: number;
};

const FOCAL = 700;
const LIFE = 2.8;
/** With motion turned off, a still burst shows for this long instead. */
const STILL_MS = 4000;

/** Small seeded random generator, so a given trigger always makes the same burst. */
function random(seed: number) {
  let s = (seed * 0x9e3779b1) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePieces(seed: number, count: number, power: number): Piece[] {
  const rnd = random(seed);
  const spin = () => (rnd() - 0.5) * 18;
  return Array.from({ length: count }, (_, i) => {
    // A cone that opens upward and also toward the viewer.
    const angle = -Math.PI / 2 + (rnd() - 0.5) * 2.1;
    const speed = (480 + rnd() * 820) * power;
    const strip = rnd() < 0.25;
    return {
      x: (rnd() - 0.5) * 40, y: 0, z: 0,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, vz: (rnd() - 0.35) * 620 * power,
      rx: rnd() * 6.3, ry: rnd() * 6.3, rz: rnd() * 6.3,
      sx: spin(), sy: spin(), sz: spin() * 0.4,
      w: strip ? 5 : 9 + rnd() * 6, h: strip ? 18 + rnd() * 10 : 9 + rnd() * 7,
      round: !strip && rnd() < 0.25,
      color: i,
      sway: rnd() * 6.3,
      life: LIFE * (0.7 + rnd() * 0.3),
    };
  });
}

function advance(p: Piece, t: number, dt: number) {
  // Paper loses speed quickly, then drifts down, rocking side to side.
  const drag = Math.exp(-2.6 * dt);
  p.vx *= drag;
  p.vz *= drag;
  p.vy = p.vy * drag + 620 * dt;
  p.x += (p.vx + Math.sin(t * 5 + p.sway) * 38) * dt;
  p.y += p.vy * dt;
  p.z += p.vz * dt;
  p.rx += p.sx * dt;
  p.ry += p.sy * dt;
  p.rz += p.sz * dt;
}

function draw(ctx: CanvasRenderingContext2D, p: Piece, ox: number, oy: number, color: string, alpha: number) {
  const scale = FOCAL / Math.max(120, FOCAL - p.z);
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(p.rx), Math.sin(p.rx), Math.cos(p.ry), Math.sin(p.ry), Math.cos(p.rz), Math.sin(p.rz)];
  // The first two columns of the rotation matrix are the paper's width and height as seen from the front.
  ctx.save();
  ctx.translate(ox + p.x * scale, oy + p.y * scale);
  ctx.transform(cy * cz * scale, cy * sz * scale, (sx * sy * cz - cx * sz) * scale, (sx * sy * sz + cx * cz) * scale, 0, 0);
  ctx.beginPath();
  if (p.round) ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
  else ctx.rect(-p.w / 2, -p.h / 2, p.w, p.h);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill();
  // Facing the light it brightens, edge on it darkens.
  const facing = cx * cy;
  ctx.globalAlpha = alpha * (facing > 0 ? 0.08 + facing * 0.34 : -facing * 0.16);
  ctx.fillStyle = facing > 0 ? "#fff" : "#000";
  ctx.fill();
  ctx.restore();
}

export function ConfettiBurst({ trigger, children, count = 90, power = 1, colors, className }: ConfettiBurstProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  // Read when it fires, so changing one of these doesn't set off another burst.
  const options = React.useRef({ count, power, colors });
  React.useEffect(() => {
    options.current = { count, power, colors };
  });

  React.useEffect(() => {
    const el = ref.current;
    if (!trigger || !el) return;
    const { count, power, colors } = options.current;
    const theme = getComputedStyle(el);
    const paper = () =>
      colors?.length
        ? colors
        : ["--accent", "--success", "--accent", "--warning", "--danger"].map((v) => theme.getPropertyValue(v).trim() || theme.color);
    const pieces = makePieces(trigger, count, power);

    // One canvas over the page, there only while the confetti is.
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60";
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    document.body.append(canvas);

    const render = (time: number) => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(window.innerWidth * ratio);
      const h = Math.round(window.innerHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const r = el.getBoundingClientRect();
      const ink = paper();
      for (const p of pieces) {
        const alpha = Math.min(1, (p.life - time) / 0.5);
        if (alpha > 0) draw(ctx, p, r.left + r.width / 2, r.top + r.height / 2, ink[p.color % ink.length], alpha);
      }
    };

    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const still = () => render(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (let t = 0; t < 0.42; t += 0.016) pieces.forEach((p) => advance(p, t, 0.016));
      still();
      window.addEventListener("resize", still);
      window.addEventListener("scroll", still, { passive: true, capture: true });
      timer = setTimeout(() => canvas.remove(), STILL_MS);
    } else {
      let time = 0;
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(0.032, Math.max(0, now - last) / 1000);
        last = now;
        time += dt;
        for (const p of pieces) advance(p, time, dt);
        render(time);
        if (time < LIFE) frame = requestAnimationFrame(step);
        else canvas.remove();
      };
      frame = requestAnimationFrame(step);
    }
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("resize", still);
      window.removeEventListener("scroll", still, { capture: true });
      canvas.remove();
    };
  }, [trigger]);

  return (
    <span ref={ref} className={cn("inline-flex", className)}>
      {children}
    </span>
  );
}
