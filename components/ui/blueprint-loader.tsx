"use client";
/**
 * BlueprintLoader: drafts your real layout while it loads. A plotter draws every box, line of text and measurement of the content inside, and when the data is ready a bright edge sweeps across and turns the drawing into the real thing.
 *
 * Use when: a dashboard, card or page takes a second or more to load and a grey skeleton would be dull.
 *
 * Usage:
 * ```tsx
 * <BlueprintLoader loading={!data} placeholder={<Report data={sample} />}>
 *   <Report data={data} />
 * </BlueprintLoader>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, useInView, useReducedMotion } from "@/lib/motion";

export type BlueprintLoaderProps = {
  loading: boolean;
  /** The finished content. Its layout is what gets drawn. */
  children: React.ReactNode;
  /** Drawn instead while loading, when the children need data they don't have yet. Use the same component with sample data. */
  placeholder?: React.ReactNode;
  /** Read out while loading. */
  label?: string;
  /** Shows the size of the larger boxes in pixels. */
  measurements?: boolean;
  className?: string;
};

type Shape = { kind: "box" | "text" | "icon"; x: number; y: number; w: number; h: number; round: number; start: number; seconds: number };

const MOST = 90;
const SWEEP = 0.95;

/** Reads the layout: anything with a visible edge or fill, every line of text, and pictures. */
function survey(root: HTMLElement): Shape[] {
  const origin = root.getBoundingClientRect();
  // Previews can be scaled, so work in the element's own pixels.
  const k = root.offsetWidth / (origin.width || 1);
  const found: Omit<Shape, "start" | "seconds">[] = [];
  const add = (kind: Shape["kind"], r: DOMRect, round = 0) => {
    const [w, h] = [r.width * k, r.height * k];
    if (w < 5 || h < 5) return;
    found.push({ kind, x: (r.left - origin.left) * k, y: (r.top - origin.top) * k, w, h, round: Math.min(round, w / 2, h / 2) });
  };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node && found.length < MOST * 2; node = walker.nextNode()) {
    if (node instanceof Text) {
      if (!node.data.trim() || node.parentElement?.closest(".sr-only, style, script, svg")) continue;
      range.selectNodeContents(node);
      let line: DOMRect | null = null;
      for (const r of range.getClientRects()) {
        if (line && Math.abs(r.top - line.top) < 3) line = new DOMRect(line.left, line.top, r.right - line.left, Math.max(line.height, r.height));
        else {
          if (line) add("text", line);
          line = r;
        }
      }
      if (line) add("text", line);
    } else if (node instanceof SVGSVGElement || node instanceof HTMLImageElement || node instanceof HTMLCanvasElement || node instanceof HTMLVideoElement) {
      add("icon", node.getBoundingClientRect(), parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0);
    } else if (node instanceof HTMLElement && !node.classList.contains("sr-only")) {
      const style = getComputedStyle(node);
      const filled = !/^(transparent|rgba\(.*, 0\)|.*\/ 0\))$/.test(style.backgroundColor) || style.backgroundImage !== "none";
      if (filled || parseFloat(style.borderTopWidth) + parseFloat(style.borderLeftWidth) > 0) add("box", node.getBoundingClientRect(), parseFloat(style.borderTopLeftRadius) || 0);
    }
  }
  // Big boxes first, then everything else from the top down, the way someone would draft it.
  const rank = (s: { kind: string; w: number; h: number }) => (s.kind === "box" && s.w * s.h > 9000 ? 0 : 1);
  const sorted = found.sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? b.w * b.h - a.w * a.h : a.y - b.y || a.x - b.x)).slice(0, MOST);
  const total = clamp(sorted.length * 0.11, 1.8, 4.2);
  const weight = (s: (typeof sorted)[number]) => Math.sqrt(s.kind === "text" ? s.w : s.w + s.h) + 4;
  const sum = sorted.reduce((a, s) => a + weight(s), 0) || 1;
  let clock = 0;
  return sorted.map((s) => {
    const share = (weight(s) / sum) * total;
    const shape = { ...s, start: clock, seconds: Math.max(0.22, share * 1.9) };
    clock += share;
    return shape;
  });
}

type Pen = { x: number; y: number } | null;

function drawShape(ctx: CanvasRenderingContext2D, s: Shape, p: number): Pen {
  const { x, y, w, h, round } = s;
  if (s.kind === "text") {
    // Lettering guides, and a hand-drawn squiggle between them.
    const [top, base] = [y + h * 0.26, y + h * 0.76];
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (const at of [top, base]) {
      ctx.moveTo(x - 3, at);
      ctx.lineTo(x - 3 + (w + 6) * Math.min(1, p * 1.6), at);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = clamp(h * 0.055, 1.1, 2.6);
    const wave = clamp(h * 0.34, 5, 26);
    const end = w * clamp(p * 1.25 - 0.25);
    ctx.beginPath();
    let last: Pen = null;
    for (let at = 0; at <= end; at += 1.5) {
      const n = at / wave;
      // Two waves out of step read as joined-up handwriting.
      const tall = 0.5 + 0.22 * Math.sin(n * 1.7 + x) + 0.28 * Math.sin(n * Math.PI * 0.62 + s.y);
      const v = base - (base - top) * clamp(tall, 0.25, 1) * (0.5 - 0.5 * Math.cos(n * Math.PI * 2));
      const u = Math.min(x + w, x + at + Math.sin(n * Math.PI * 2) * wave * 0.06);
      if (at === 0) ctx.moveTo(u, v);
      else ctx.lineTo(u, v);
      last = { x: u, y: v };
    }
    ctx.stroke();
    return last;
  }
  // Construction lines run past the corners.
  const over = Math.min(12, 3 + Math.min(w, h) * 0.12);
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  const run = Math.min(1, p * 1.5);
  for (const at of [y, y + h]) {
    ctx.moveTo(x - over, at);
    ctx.lineTo(x - over + (w + over * 2) * run, at);
  }
  for (const at of [x, x + w]) {
    ctx.moveTo(at, y - over);
    ctx.lineTo(at, y - over + (h + over * 2) * run);
  }
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.lineWidth = 1.5;
  const around = 2 * (w + h) - (8 - Math.PI * 2) * round;
  const inked = around * clamp(p * 1.35 - 0.35);
  ctx.setLineDash([inked, around * 2]);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, round);
  ctx.stroke();
  ctx.setLineDash([]);
  if (s.kind === "icon" && p > 0.6) {
    // Pictures get the usual cross.
    const q = (p - 0.6) / 0.4;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, round);
    ctx.clip();
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * q, y + h * q);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w - w * q, y + h * q);
    ctx.stroke();
    ctx.restore();
  }
  const at = inked / around;
  const [long, tall] = [w / (2 * (w + h)), h / (2 * (w + h))];
  if (at < long) return { x: x + (at / long) * w, y };
  if (at < long + tall) return { x: x + w, y: y + ((at - long) / tall) * h };
  if (at < long * 2 + tall) return { x: x + w - ((at - long - tall) / long) * w, y: y + h };
  return { x, y: y + h - ((at - long * 2 - tall) / tall) * h };
}

/** A dimension line inside the bottom edge of a box, with its width. */
function drawMeasure(ctx: CanvasRenderingContext2D, s: Shape, p: number, paper: string, ink: string, font: string) {
  const y = s.y + s.h - 13;
  const [from, to] = [s.x + 5, s.x + s.w - 5];
  const middle = (from + to) / 2;
  const half = ((to - from) / 2) * p;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(middle - half, y);
  ctx.lineTo(middle + half, y);
  for (const [at, way] of [[middle - half, 1], [middle + half, -1]]) {
    ctx.moveTo(at + way * 6, y - 3.5);
    ctx.lineTo(at, y);
    ctx.lineTo(at + way * 6, y + 3.5);
  }
  ctx.stroke();
  const text = `${Math.round(s.w * p)}`;
  ctx.font = `500 10px ${font}`;
  const wide = ctx.measureText(text).width + 10;
  ctx.globalAlpha = 1;
  ctx.fillStyle = paper;
  ctx.fillRect(middle - wide / 2, y - 7, wide, 14);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, middle, y + 0.5);
}

export function BlueprintLoader({ loading, children, placeholder, label = "Loading", measurements = true, className }: BlueprintLoaderProps) {
  const content = React.useRef<HTMLDivElement>(null);
  const sheet = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const edge = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(sheet, { margin: "100px" });
  const busy = React.useRef(loading);
  React.useEffect(() => {
    busy.current = loading;
  }, [loading]);
  /** The drawing stays up through the sweep. */
  const [covered, setCovered] = React.useState(loading);
  if (loading && !covered) setCovered(true);

  // Drafting.
  React.useEffect(() => {
    const [el, view, page] = [canvas.current, content.current, sheet.current];
    if (!covered || !el || !view || !page) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let shapes: Shape[] = [];
    let time = 0;
    const measure = () => {
      shapes = survey(view);
    };
    const draw = () => {
      const [w, h] = [page.offsetWidth, page.offsetHeight];
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) Object.assign(el, { width: Math.round(w * ratio), height: Math.round(h * ratio) });
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const style = getComputedStyle(page);
      const ink = style.color;
      ctx.strokeStyle = ink;
      ctx.lineCap = "round";
      const last = shapes[shapes.length - 1];
      const drafted = last ? last.start + last.seconds + 0.4 : 0;
      // Draft, hold, rub out, start over, for as long as it takes.
      const cycle = drafted + 1.7;
      // Once loading ends the drawing is held complete, for the sweep to turn into the page.
      const now = reduced || !busy.current ? drafted + 0.6 : time % cycle;
      const fade = clamp((cycle - now) / 0.45);
      let pen: Pen = null;
      const large = shapes.filter((s) => s.kind === "box" && s.w > 90 && s.h > 64).slice(0, 5);
      el.style.opacity = `${fade}`;
      for (const s of shapes) {
        const p = clamp((now - s.start) / s.seconds);
        if (p <= 0) continue;
        const tip = drawShape(ctx, s, 1 - (1 - p) ** 2);
        if (p < 1 && tip) pen = tip;
      }
      if (measurements)
        for (const s of large) {
          const p = clamp((now - s.start - s.seconds) / 0.6);
          if (p > 0) drawMeasure(ctx, s, 1 - (1 - p) ** 3, style.backgroundColor, ink, style.fontFamily);
        }
      if (pen && !reduced) {
        // The plotter's arms cross where it is drawing.
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pen.x, 0);
        ctx.lineTo(pen.x, h);
        ctx.moveTo(0, pen.y);
        ctx.lineTo(w, pen.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(pen.x, pen.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(pen.x, pen.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };
    const loop = createLoop((dt) => {
      time += dt;
      draw();
      return true;
    });
    measure();
    draw();
    const resized = new ResizeObserver(() => {
      measure();
      draw();
    });
    resized.observe(view);
    // The short colour transition on the sheet is there to say when the theme has changed.
    page.addEventListener("transitionend", draw);
    if (inView && !reduced) loop.start();
    return () => {
      loop.stop();
      resized.disconnect();
      page.removeEventListener("transitionend", draw);
    };
  }, [covered, inView, reduced, measurements]);

  // The sweep, once loading ends.
  React.useEffect(() => {
    const [view, page, bar] = [content.current, sheet.current, edge.current];
    if (loading || !covered || !view || !page || !bar) return;
    let t = reduced ? 1 : 0;
    const loop = createLoop((dt) => {
      t = Math.min(1, t + dt / SWEEP);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      // Slanted, so it reads as a sheet being pulled away.
      const [top, bottom] = [eased * 118, eased * 118 - 18];
      view.style.clipPath = `polygon(-20% -20%, ${top}% -20%, ${bottom}% 120%, -20% 120%)`;
      page.style.clipPath = `polygon(${top}% -20%, 140% -20%, 140% 120%, ${bottom}% 120%)`;
      bar.style.clipPath = `polygon(${top - 0.8}% -20%, ${top}% -20%, ${bottom}% 120%, ${bottom - 0.8}% 120%)`;
      bar.style.opacity = "1";
      if (t < 1) return true;
      setCovered(false);
      return false;
    });
    loop.start();
    return () => {
      loop.stop();
      view.style.clipPath = page.style.clipPath = bar.style.clipPath = "";
      bar.style.opacity = "0";
    };
  }, [loading, covered, reduced]);

  return (
    <div aria-busy={loading} className={cn("relative isolate w-full overflow-clip", className)}>
      <div ref={content} inert={loading} className={cn(loading && "invisible")}>
        {loading && placeholder !== undefined ? placeholder : children}
      </div>
      {covered && (
        <>
          <div
            ref={sheet}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-ui bg-[color-mix(in_oklab,var(--accent)_9%,var(--background))] font-mono text-accent transition-colors duration-[10ms]"
            style={{
              backgroundImage: [80, 16]
                .flatMap((gap) => ["to right", "to bottom"].map((way) => `repeating-linear-gradient(${way}, color-mix(in oklab, var(--accent) ${gap === 80 ? 20 : 9}%, transparent) 0 1px, transparent 1px ${gap}px)`))
                .join(", "),
            }}
          >
            <canvas ref={canvas} className="absolute inset-0 size-full" />
          </div>
          <div ref={edge} aria-hidden className="pointer-events-none absolute inset-0 bg-accent opacity-0" />
        </>
      )}
      <span role="status" className="sr-only">{loading ? label : ""}</span>
    </div>
  );
}
