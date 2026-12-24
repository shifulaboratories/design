"use client";
/**
 * TextWindow: huge letters cut out of the page with a picture behind them. Scrolling flies through one letter into the next section.
 *
 * Use when: a one or two word statement should lead straight into a full-screen picture or section.
 *
 * Usage:
 * ```tsx
 * <TextWindow text="Beyond" media={<img src="/valley.jpg" alt="" className="size-full object-cover" />}>
 *   <h3>A quieter place to work.</h3>
 * </TextWindow>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, lerp, phase, useScrollScene } from "@/lib/motion";

export type TextWindowProps = {
  /** One or two short words. A line break starts a new line. */
  text: string;
  /** The letter to fly through, counted from 0. By default the one with the thickest stroke near the middle. */
  letter?: number;
  /** Picture or video behind the letters. It should fill its box. */
  media: React.ReactNode;
  as?: "h1" | "h2" | "h3";
  /** Small text under the letters, before the flight. */
  description?: string;
  /** Shown over the media at the end. */
  children?: React.ReactNode;
  /** How long the flight lasts, in screen heights. */
  screens?: number;
  className?: string;
};

type Layout = {
  key: string;
  size: number;
  lines: { text: string; y: number }[];
  /** The spot inside a letter to fly through, and the widest circle of ink around it. */
  x: number;
  y: number;
  radius: number;
};

/** Finds the roomiest spot inside a letter's strokes: the pixel furthest from any edge. */
function roomiest(letter: string, font: string) {
  const size = 96;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * 2;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.font = font.replace("{size}", `${size}px`);
  pen.fillText(letter, size * 0.25, size * 1.4);
  const w = canvas.width;
  const ink = pen.getImageData(0, 0, w, w).data;
  const far = new Float32Array(w * w);
  // Two sweeps give each pixel its rough distance to the nearest edge.
  for (let y = 1; y < w - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (ink[i * 4 + 3] > 127) far[i] = Math.min(far[i - 1] + 1, far[i - w] + 1, far[i - w - 1] + 1.41, far[i - w + 1] + 1.41);
    }
  let best = 0, at = 0;
  for (let y = w - 2; y > 0; y--)
    for (let x = w - 2; x > 0; x--) {
      const i = y * w + x;
      if (far[i]) far[i] = Math.min(far[i], far[i + 1] + 1, far[i + w] + 1, far[i + w + 1] + 1.41, far[i + w - 1] + 1.41);
      if (far[i] > best) [best, at] = [far[i], i];
    }
  return { x: ((at % w) - size * 0.25) / size, y: (Math.floor(at / w) - size * 1.4) / size, radius: best / size };
}

export function TextWindow({ text, letter, media, as: Heading = "h2", description, children, screens = 3.2, className }: TextWindowProps) {
  const ref = React.useRef<HTMLElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const progress = React.useRef(0);
  const layout = React.useRef<Layout | null>(null);

  const draw = React.useCallback(() => {
    const el = canvas.current;
    const type = heading.current;
    const pen = el?.getContext("2d");
    if (!el || !type || !pen) return;
    const p = progress.current;
    const width = el.clientWidth, height = el.clientHeight;
    if (!width || !height) return;
    const style = getComputedStyle(type);
    const font = `${Math.max(700, Number(style.fontWeight) || 700)} {size} ${style.fontFamily}`;

    const key = [width, height, font, text, letter].join();
    if (layout.current?.key !== key) {
      const lines = text.split("\n");
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.font = font.replace("{size}", "100px");
      const widest = Math.max(...lines.map((line) => pen.measureText(line).width));
      const size = Math.min(((width * 0.92) / widest) * 100, (height * 0.62) / lines.length);
      pen.font = font.replace("{size}", `${size}px`);
      const leading = size * 0.88;
      let best = { x: 0, y: 0, radius: 0, score: -1 };
      let count = 0;
      const placed = lines.map((line, l) => {
        const y = height / 2 + size * 0.35 + (l - (lines.length - 1) / 2) * leading;
        const left = (width - pen.measureText(line).width) / 2;
        [...line].forEach((char, c) => {
          const index = count++;
          if (!char.trim() || (letter !== undefined && letter !== index)) return;
          const spot = roomiest(char, font);
          const x = left + pen.measureText(line.slice(0, c)).width + spot.x * size;
          const score = spot.radius * (1.2 - Math.abs(x / width - 0.5));
          if (score > best.score) best = { x, y: y + spot.y * size, radius: spot.radius * size, score };
        });
        return { text: line, y };
      });
      layout.current = { key, size, lines: placed, x: best.x, y: best.y, radius: Math.max(1, best.radius) };
    }
    const { size, lines, x, y, radius } = layout.current;

    // The same share of zoom per scroll step, so the flight keeps an even speed.
    const t = clamp(p / 0.78);
    const ease = t * t * (3 - 2 * t);
    const full = (Math.hypot(width, height) / 2 / radius) * 1.15;
    const zoom = full ** ease;
    el.style.visibility = t >= 1 ? "hidden" : "";
    if (t >= 1) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h });
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.globalCompositeOperation = "source-over";
    pen.fillStyle = getComputedStyle(el).color;
    pen.clearRect(0, 0, width, height);
    pen.fillRect(0, 0, width, height);
    pen.globalCompositeOperation = "destination-out";
    pen.translate(lerp(x, width / 2, ease), lerp(y, height / 2, ease));
    pen.rotate(Math.sin(ease * Math.PI) * -0.1);
    pen.scale(zoom, zoom);
    pen.translate(-x, -y);
    pen.font = font.replace("{size}", `${size}px`);
    pen.textAlign = "center";
    for (const line of lines) pen.fillText(line.text, width / 2, line.y);
  }, [text, letter]);

  const scrollTo = useScrollScene(ref, {
    rest: 0,
    onProgress: (p) => {
      progress.current = p;
      draw();
    },
  });

  React.useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = new ResizeObserver(draw);
    resize.observe(el);
    // The canvas wears the page colour with a 1ms transition, so a theme change ends in a transitionend.
    el.addEventListener("transitionend", draw);
    document.fonts.ready.then(draw);
    return () => {
      resize.disconnect();
      el.removeEventListener("transitionend", draw);
    };
  }, [draw]);

  return (
    <section
      ref={ref}
      style={{ "--p": 0, "--screens": screens, "--z": phase(0, 0.8), "--end": phase(0.76, 0.94) } as React.CSSProperties}
      className={cn("h-[calc(var(--scroll-view,100svh)*var(--screens))] motion-reduce:h-auto", className)}
    >
      <div className="@container sticky top-0 h-[var(--scroll-view,100svh)] overflow-clip motion-reduce:static motion-reduce:h-auto">
        <div className="absolute inset-0 overflow-clip motion-reduce:relative motion-reduce:h-[var(--scroll-view,100svh)]">
          <div style={{ transform: "scale(calc(1.35 - var(--z) * 0.35))" }} className="size-full motion-reduce:transform-none!">
            {media}
          </div>
          <canvas ref={canvas} aria-hidden style={{ transition: "color 1ms" }} className="absolute inset-0 size-full text-background" />
          <Heading ref={heading} className="display sr-only">
            {text.replaceAll("\n", " ")}
          </Heading>
          {description && (
            <p
              style={{ transform: "translateY(calc(var(--z) * 900px))" }}
              className="absolute inset-x-0 bottom-[8%] mx-auto max-w-md px-5 text-center leading-relaxed text-pretty text-muted motion-reduce:transform-none!"
            >
              {description}
            </p>
          )}
        </div>
        {children && (
          <div
            onFocus={() => scrollTo(1)}
            style={{ transform: "translateY(calc((1 - var(--end)) * 102%))" }}
            className="absolute inset-x-0 bottom-0 bg-linear-to-t from-background from-35% via-background/75 to-transparent px-5 pt-32 pb-10 motion-reduce:static motion-reduce:transform-none! motion-reduce:bg-none motion-reduce:pt-10 @3xl:px-12"
          >
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
