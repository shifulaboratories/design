"use client";
/**
 * ParticleText: words made of drifting dots in 3D. They fly together on arrival, scatter from the
 * pointer, and re-form when the text changes.
 *
 * Use when: a hero, launch or empty page needs one short word or number as its centrepiece.
 *
 * Usage:
 * ```tsx
 * <ParticleText text="Shifu" height={260} />
 * ```
 */
import * as React from "react";
import { useInView, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ParticleTextProps = {
  /** One to three short words. Changing it sends the dots to the new letters. */
  text: string;
  /** Height in px. The text scales to fit the width. */
  height?: number;
  /** Most dots to draw. Fewer is lighter on phones. */
  maxParticles?: number;
  className?: string;
};

type Dot = { x: number; y: number; z: number; vx: number; vy: number; vz: number; tx: number; ty: number; tz: number; accent: boolean };

const CAMERA = 620; // px from the eye to the text
const REACH = 70; // px the pointer pushes dots away
const STEP = 1000 / 60;

/** Finds evenly spaced points inside the letters, measured from the centre of the canvas. */
function sampleText(text: string, width: number, height: number, style: CSSStyleDeclaration, max: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const font = (px: number) => `${style.fontWeight} ${px}px ${style.fontFamily}`;
  ctx.font = font(100);
  const size = Math.min(height * 0.72, (100 * width * 0.88) / Math.max(1, ctx.measureText(text).width));
  ctx.font = font(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  let points: [number, number][] = [];
  // Widen the grid until the dots fit the budget.
  for (let gap = 3; ; gap += 0.5) {
    points = [];
    for (let y = gap / 2; y < canvas.height; y += gap)
      for (let x = gap / 2; x < canvas.width; x += gap)
        if (data[(Math.floor(y) * canvas.width + Math.floor(x)) * 4 + 3] > 128) points.push([x - canvas.width / 2, y - canvas.height / 2]);
    if (points.length <= max) return { points, gap };
  }
}

function createScene(canvas: HTMLCanvasElement, still: boolean, max: number) {
  const ctx = canvas.getContext("2d")!;
  // Seeded, so the same word always gets the same dots.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let text = "";
  let width = 0;
  let height = 0;
  let gap = 3;
  let dots: Dot[] = [];
  let frame = 0;
  let last = 0;
  let visible = false;
  let pointer: { x: number; y: number } | null = null;
  let yaw = 0;
  let pitch = 0;

  const scatter = (dot: Dot, force: number) => {
    const a = random() * Math.PI * 2;
    const f = force * (0.4 + random());
    dot.vx += Math.cos(a) * f;
    dot.vy += Math.sin(a) * f;
    dot.vz += (random() - 0.3) * f * 2;
  };

  const layout = () => {
    if (!width || !text) return;
    if (still) seed = 7;
    const sampled = sampleText(text, width, height, getComputedStyle(canvas), max);
    gap = sampled.gap;
    // Shuffled, so dots cross over each other on their way to the new letters.
    const points = sampled.points;
    for (let i = points.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [points[i], points[j]] = [points[j], points[i]];
    }
    const first = !dots.length;
    dots = points.map(([tx, ty], i) => {
      const tz = (random() - 0.5) * 36;
      const old = dots[i] ?? dots[Math.floor(random() * dots.length)];
      const dot: Dot = old
        ? { ...old, tx, ty, tz }
        : { x: (random() - 0.5) * width * 1.4, y: (random() - 0.5) * height * 2.4, z: (random() - 0.6) * 900, vx: 0, vy: 0, vz: 0, tx, ty, tz, accent: random() < 0.16 };
      if (still) Object.assign(dot, { x: tx, y: ty, z: tz, vx: 0, vy: 0, vz: 0 });
      else if (!first) scatter(dot, 7);
      return dot;
    });
  };

  const draw = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const style = getComputedStyle(canvas);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const [sy, cy, sx, cx] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    for (const accent of [false, true]) {
      ctx.fillStyle = accent ? style.outlineColor : style.color;
      for (const d of dots) {
        if (d.accent !== accent) continue;
        // Turn around the vertical axis, then the horizontal one, then project.
        const x = d.x * cy + d.z * sy;
        const z1 = d.z * cy - d.x * sy;
        const y = d.y * cx - z1 * sx;
        const z = z1 * cx + d.y * sx;
        if (z > CAMERA - 40) continue;
        const scale = CAMERA / (CAMERA - z);
        const size = gap * 0.72 * scale;
        ctx.globalAlpha = Math.max(0.12, Math.min(1, 0.85 + z / 260));
        ctx.fillRect(width / 2 + x * scale - size / 2, height / 2 + y * scale - size / 2, size, size);
      }
    }
    ctx.globalAlpha = 1;
  };

  /** Moves everything on by one 60th of a second. Returns whether anything is still moving. */
  const step = () => {
    const aimYaw = pointer ? (pointer.x / width - 0.5) * 0.7 : 0;
    const aimPitch = pointer ? (pointer.y / height - 0.5) * -0.5 : 0;
    yaw += (aimYaw - yaw) * 0.07;
    pitch += (aimPitch - pitch) * 0.07;
    let energy = Math.abs(aimYaw - yaw) + Math.abs(aimPitch - pitch);
    const px = pointer ? pointer.x - width / 2 : 0;
    const py = pointer ? pointer.y - height / 2 : 0;
    for (const d of dots) {
      d.vx += (d.tx - d.x) * 0.022;
      d.vy += (d.ty - d.y) * 0.022;
      d.vz += (d.tz - d.z) * 0.022;
      if (pointer) {
        const dx = d.x - px;
        const dy = d.y - py;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < REACH) {
          const push = (1 - dist / REACH) * 2.2;
          d.vx += (dx / dist) * push;
          d.vy += (dy / dist) * push;
          d.vz += push * 1.6;
        }
      }
      d.vx *= 0.86;
      d.vy *= 0.86;
      d.vz *= 0.86;
      d.x += d.vx;
      d.y += d.vy;
      d.z += d.vz;
      energy = Math.max(energy, Math.abs(d.vx), Math.abs(d.vy), Math.abs(d.vz));
    }
    return energy > 0.02;
  };

  const tick = (now: number) => {
    // Fixed steps, so it moves at the same speed on a 60 Hz and a 120 Hz screen.
    if (!last) last = now - STEP;
    let moving = true;
    for (let n = 0; now - last >= STEP && n < 4; n++) {
      last += STEP;
      moving = step();
    }
    if (now - last > STEP * 4) last = now;
    draw();
    // Nothing runs once the dots are home and the pointer has gone.
    frame = moving && visible ? requestAnimationFrame(tick) : 0;
    if (!frame) last = 0;
  };
  const wake = () => {
    if (still) draw();
    else if (visible && !frame) frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width || (box.width === width && box.height === height)) return;
    width = box.width;
    height = box.height;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    layout();
    draw();
    wake();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  let gone = false;
  // Sample again once the web font is in, or the dots keep the fallback's shapes.
  document.fonts.ready.then(() => {
    if (gone) return;
    layout();
    wake();
  });

  const move = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
    wake();
  };
  const leave = () => {
    pointer = null;
    wake();
  };
  const burst = () => {
    dots.forEach((d) => scatter(d, 26));
    wake();
  };
  if (!still) {
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointercancel", leave);
    canvas.addEventListener("click", burst);
  }
  // A theme change fades the canvas's text colour, which is the cue to redraw in the new one.
  canvas.addEventListener("transitionend", wake);

  return {
    setText(next: string) {
      if (next === text) return;
      text = next;
      layout();
      wake();
    },
    setVisible(next: boolean) {
      visible = next;
      if (next) wake();
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointercancel", leave);
      canvas.removeEventListener("click", burst);
      canvas.removeEventListener("transitionend", wake);
    },
  };
}

export function ParticleText({ text, height = 240, maxParticles = 3200, className }: ParticleTextProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const scene = React.useRef<ReturnType<typeof createScene> | null>(null);
  const inView = useInView(canvas, { amount: 0.1 });
  const reduced = useReducedMotion();

  React.useEffect(() => {
    if (!canvas.current) return;
    const made = createScene(canvas.current, reduced, maxParticles);
    scene.current = made;
    return () => made.destroy();
  }, [reduced, maxParticles]);
  React.useEffect(() => scene.current?.setText(text), [text, reduced, maxParticles]);
  React.useEffect(() => scene.current?.setVisible(inView), [inView, reduced, maxParticles]);

  return (
    <div className={cn("relative w-full", className)}>
      <span className="sr-only">{text}</span>
      <canvas
        ref={canvas}
        aria-hidden
        className="display block w-full text-foreground outline-accent transition-colors duration-1"
        style={{ height }}
      />
    </div>
  );
}
