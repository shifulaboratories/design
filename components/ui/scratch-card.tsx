"use client";
/**
 * ScratchCard: a card under metal foil. Rub it with a finger or the mouse: the foil comes away in
 * ragged strokes, crumbs fall off, and once enough is gone the rest breaks up and drops.
 *
 * Use when: a reward should be earned with a gesture, like a discount, a prize, a code or a launch date.
 *
 * Usage:
 * ```tsx
 * <ScratchCard message="Scratch to win" onReveal={claim}>
 *   <p>20% off your next order</p>
 * </ScratchCard>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, damp } from "@/lib/motion";

/** Dark, middle and light of each metal, then the colour of its lettering. */
const foils = {
  silver: ["150 154 163", "196 200 208", "243 245 249", "62 66 76"],
  gold: ["176 130 50", "219 178 92", "255 239 190", "84 56 10"],
  graphite: ["40 42 50", "70 73 84", "150 155 170", "222 225 233"],
} as const;

export type ScratchCardProps = {
  /** What is hidden under the foil. */
  children: React.ReactNode;
  /** Printed on the foil. */
  message?: string;
  /** @default "silver" */
  foil?: keyof typeof foils;
  /** Share of the foil to rub off before the rest falls, from 0 to 1. */
  threshold?: number;
  /** Width of the scratch, in pixels. */
  brush?: number;
  onReveal?: () => void;
  /** Text of the button that reveals it without scratching. */
  revealLabel?: string;
  className?: string;
};

type Crumb = { x: number; y: number; vx: number; vy: number; size: number; turn: number; spin: number; life: number };

/** Room above and below the card for crumbs to fall into, in pixels. Less at the sides, so a phone doesn't scroll. */
const ROOM = 48;
const SIDE = 16;
const CELL = 10;

export function ScratchCard({
  children,
  message = "Scratch here",
  foil = "silver",
  threshold = 0.42,
  brush = 42,
  onReveal,
  revealLabel = "Reveal without scratching",
  className,
}: ScratchCardProps) {
  const card = React.useRef<HTMLDivElement>(null);
  const prize = React.useRef<HTMLDivElement>(null);
  const layer = React.useRef<HTMLCanvasElement>(null);
  const cover = React.useRef<HTMLDivElement>(null);
  const finish = React.useRef(() => {});
  const [revealed, setRevealed] = React.useState(false);
  const tell = React.useRef(onReveal);
  React.useEffect(() => {
    tell.current = onReveal;
  });

  React.useEffect(() => {
    const [el, canvas] = [card.current, layer.current];
    const pen = canvas?.getContext("2d");
    if (!el || !canvas || !pen) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [dark, middle, light, ink] = foils[foil];
    // A fixed sequence, so the metal looks the same on every visit.
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    const metal = document.createElement("canvas");
    const holes = document.createElement("canvas");
    let [width, height, scale] = [0, 0, 1];
    let round = 0;
    let gone = new Uint8Array(0);
    let columns = 0;
    let rubbed = 0;
    let started = false;
    let over = false;
    let fade = 1;
    let crumbs: Crumb[] = [];
    let frame = 0;
    let last = 0;
    let shine = 0.3;
    let shineTo = 0.3;
    let stroke: { x: number; y: number } | null = null;

    const paintMetal = () => {
      seed = 7;
      const m = metal.getContext("2d")!;
      m.setTransform(scale, 0, 0, scale, 0, 0);
      const base = m.createLinearGradient(0, 0, width, height);
      [middle, light, middle, dark, middle, light, middle].forEach((c, i) => base.addColorStop(i / 6, `rgb(${c})`));
      m.fillStyle = base;
      m.fillRect(0, 0, width, height);
      // Brushed grain: thousands of faint streaks.
      for (let i = 0; i < (width * height) / 60; i++) {
        m.fillStyle = `rgb(${random() > 0.5 ? light : dark} / ${0.05 + random() * 0.14})`;
        m.fillRect(random() * width - 20, random() * height, 12 + random() * 60, 0.7);
      }
      // The message, printed small and slanted all over, then once large.
      m.fillStyle = `rgb(${ink} / 0.13)`;
      const { fontFamily } = getComputedStyle(el);
      m.font = `600 11px ${fontFamily}`;
      m.save();
      m.rotate(-0.32);
      const step = m.measureText(message).width + 26;
      for (let y = -20; y < height + width * 0.4; y += 24) for (let x = -height - ((y / 24) % 2) * (step / 2); x < width + 20; x += step) m.fillText(message, x, y);
      m.restore();
      let font = 30;
      m.font = `700 ${font}px ${fontFamily}`;
      font = Math.min(font, (font * width * 0.8) / m.measureText(message).width);
      m.font = `700 ${font}px ${fontFamily}`;
      m.textAlign = "center";
      m.textBaseline = "middle";
      m.fillStyle = `rgb(${light} / 0.7)`;
      m.fillText(message, width / 2, height / 2 + 1.2);
      m.fillStyle = `rgb(${ink})`;
      m.fillText(message, width / 2, height / 2);
      m.textAlign = "start";
    };

    const paint = () => {
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, width + SIDE * 2, height + ROOM * 2);
      if (fade > 0) {
        pen.save();
        pen.translate(SIDE, ROOM);
        pen.globalAlpha = fade;
        pen.beginPath();
        pen.roundRect(0, 0, width, height, round);
        pen.clip();
        pen.drawImage(metal, 0, 0, width, height);
        // A band of light slides across the metal with the pointer.
        const at = shine * width * 1.4 - width * 0.2;
        const band = pen.createLinearGradient(at - width * 0.28, 0, at + width * 0.28, height * 0.5);
        band.addColorStop(0, "rgb(255 255 255 / 0)");
        band.addColorStop(0.5, "rgb(255 255 255 / 0.6)");
        band.addColorStop(1, "rgb(255 255 255 / 0)");
        pen.fillStyle = band;
        pen.fillRect(0, 0, width, height);
        pen.globalAlpha = 1;
        pen.globalCompositeOperation = "destination-out";
        pen.drawImage(holes, 0, 0, width, height);
        pen.restore();
      }
      for (const c of crumbs) {
        pen.save();
        pen.translate(c.x + SIDE, c.y + ROOM);
        pen.rotate(c.turn);
        // Squeezing one side as it turns makes a flat flake tumble.
        pen.scale(1, Math.cos(c.turn * 2.3));
        pen.globalAlpha = clamp(c.life * 2.5);
        pen.fillStyle = `rgb(${c.spin > 0 ? light : dark})`;
        pen.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.66);
        pen.restore();
      }
    };

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      shine = damp(shine, shineTo, 7, dt);
      if (over) fade = Math.max(0, fade - dt * 2.4);
      for (const c of crumbs) {
        c.vy += 900 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.turn += c.spin * dt;
        c.life -= dt;
      }
      crumbs = crumbs.filter((c) => c.life > 0);
      paint();
      if (crumbs.length || (over && fade > 0) || Math.abs(shine - shineTo) > 0.002) frame = requestAnimationFrame(tick);
      else frame = last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const crumble = (x: number, y: number, count: number, force: number) => {
      if (calm) return;
      for (let i = 0; i < count && crumbs.length < 260; i++)
        crumbs.push({
          x: x + (random() - 0.5) * brush * 0.8,
          y: y + (random() - 0.5) * brush * 0.8,
          vx: (random() - 0.5) * force,
          vy: -random() * force * 0.8,
          size: 2 + random() * 5,
          turn: random() * 6,
          spin: (random() - 0.5) * 22,
          life: 0.4 + random() * 0.5,
        });
    };

    const reveal = () => {
      if (over) return;
      over = true;
      if (calm) fade = 0;
      // What is left breaks up where it is.
      for (let i = 0; i < gone.length; i += 3) if (!gone[i]) crumble((i % columns) * CELL, Math.floor(i / columns) * CELL, 1, 260);
      setRevealed(true);
      tell.current?.();
      wake();
    };
    finish.current = reveal;

    const rub = (x: number, y: number) => {
      const h = holes.getContext("2d")!;
      h.setTransform(scale, 0, 0, scale, 0, 0);
      const from = stroke ?? { x: x - 0.1, y };
      const length = Math.hypot(x - from.x, y - from.y);
      // Many small ragged dabs along the way, rather than one smooth line.
      for (let at = 0; at <= length; at += 3) {
        const [cx, cy] = [from.x + ((x - from.x) * at) / (length || 1), from.y + ((y - from.y) * at) / (length || 1)];
        h.beginPath();
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * Math.PI * 2;
          const r = (brush / 2) * (0.72 + random() * 0.32);
          h.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        h.fill();
        const reach = Math.ceil(brush / 2 / CELL);
        const [col, row] = [Math.floor(cx / CELL), Math.floor(cy / CELL)];
        for (let dy = -reach; dy <= reach; dy++)
          for (let dx = -reach; dx <= reach; dx++) {
            const [c, r] = [col + dx, row + dy];
            const i = r * columns + c;
            if (c < 0 || r < 0 || c >= columns || i >= gone.length || gone[i]) continue;
            if (Math.hypot((c + 0.5) * CELL - cx, (r + 0.5) * CELL - cy) > brush / 2) continue;
            gone[i] = 1;
            rubbed++;
          }
      }
      crumble(x, y, Math.min(5, 1 + Math.floor(length / 7)), 170);
      stroke = { x, y };
      started = true;
      if (rubbed / gone.length >= threshold) reveal();
      else wake();
    };

    const fit = () => {
      // Keep a half-scratched card as it is when the window or the theme changes.
      if (started) return;
      [width, height] = [el.offsetWidth, el.offsetHeight];
      if (!width || !height) return;
      scale = Math.min(window.devicePixelRatio || 1, 2);
      round = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      for (const c of [metal, holes]) [c.width, c.height] = [width * scale, height * scale];
      [canvas.width, canvas.height] = [(width + SIDE * 2) * scale, (height + ROOM * 2) * scale];
      columns = Math.ceil(width / CELL);
      gone = new Uint8Array(columns * Math.ceil(height / CELL));
      paintMetal();
      paint();
      if (cover.current) cover.current.style.display = "none";
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    // The lettering and the corners come from the theme, which can change on any wrapper marked data-theme.
    const themed = new MutationObserver(fit);
    const wrapper = el.closest("[data-theme]");
    for (const target of [document.documentElement, wrapper])
      if (target) themed.observe(target, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    let alive = true;
    document.fonts.ready.then(() => alive && fit());

    const place = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      return [e.clientX - box.left, e.clientY - box.top] as const;
    };
    const down = (e: PointerEvent) => {
      if (over || e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      stroke = null;
      rub(...place(e));
    };
    const move = (e: PointerEvent) => {
      const [x, y] = place(e);
      if (!calm && !over) {
        shineTo = clamp(x / (width || 1));
        wake();
      }
      if (stroke && !over) rub(x, y);
    };
    const up = () => {
      stroke = null;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      alive = false;
      watch.disconnect();
      themed.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [foil, message, threshold, brush]);

  return (
    <div className={cn("w-full max-w-sm text-foreground", className)}>
      <div
        ref={card}
        className={cn("relative isolate rounded-ui border border-border bg-surface shadow-ui", !revealed && "cursor-grab touch-none select-none active:cursor-grabbing")}
      >
        <div
          ref={prize}
          tabIndex={-1}
          inert={!revealed}
          className={cn("outline-none transition-transform duration-500 ease-[cubic-bezier(0.3,1.8,0.5,1)] motion-reduce:transition-none", !revealed && "scale-[0.96]")}
        >
          {children}
        </div>
        {/* Plain metal until the canvas is ready, so the prize never flashes. */}
        <div ref={cover} aria-hidden className="absolute inset-0 rounded-[inherit]" style={{ background: `rgb(${foils[foil][1]})` }} />
        <canvas ref={layer} aria-hidden className="pointer-events-none absolute z-10" style={{ inset: `${-ROOM}px ${-SIDE}px`, width: `calc(100% + ${SIDE * 2}px)`, height: `calc(100% + ${ROOM * 2}px)` }} />
      </div>
      <p className={cn("mt-4 text-center text-sm", revealed && "invisible")}>
        <button
          type="button"
          onClick={() => {
            finish.current();
            // After the prize stops being inert.
            requestAnimationFrame(() => prize.current?.focus({ preventScroll: true }));
          }}
          className="rounded-[calc(var(--radius)*0.4)] px-2 py-1 text-muted underline decoration-border underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {revealLabel}
        </button>
      </p>
    </div>
  );
}
