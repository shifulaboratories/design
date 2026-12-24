"use client";

/**
 * Backdrop helpers shared by the animated backgrounds: a section with a canvas behind its
 * content, theme colours the canvas can read, and the pause button that anything moving by
 * itself needs. The canvas redraws on resize and theme changes, and with reduced motion it
 * draws one still.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useFrame } from "@/lib/motion";

/** Red, green and blue from 0 to 255. */
export type Rgb = [number, number, number];

export type Scene = {
  /** Called with the size in CSS px, before the first draw and after every resize. */
  resize: (width: number, height: number, dpr: number) => void;
  /** Called with `colors` resolved, before the first draw and after a theme change. */
  recolor: (colors: Rgb[]) => void;
  /** Draws one frame. `dt` is seconds since the last one, and 0 redraws the frame that is showing. */
  draw: (dt: number) => void;
  dispose?: () => void;
};

/** Turns any CSS colours, `var(--accent)` included, into numbers, as they look inside `parent`. */
export function resolveColors(parent: Element, colors: string[]): Rgb[] {
  const probe = parent.appendChild(document.createElement("span"));
  probe.style.display = "none";
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const resolved = colors.map((color): Rgb => {
    probe.style.color = "";
    probe.style.color = color;
    if (!ctx) return [128, 128, 128];
    ctx.fillStyle = getComputedStyle(probe).color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  });
  probe.remove();
  return resolved;
}

/** The canvas wears the theme's colours with a 1ms transition, so a theme change ends in a `transitionend`. */
const themeWatch: React.CSSProperties = {
  color: "var(--accent)",
  outlineColor: "var(--background)",
  transition: "color 1ms, outline-color 1ms",
};

/** Pause or play, for anything that moves by itself for more than a few seconds. Hidden with reduced motion. */
export function PauseButton({ paused, onToggle, className }: { paused: boolean; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={paused ? "Play animation" : "Pause animation"}
      onClick={onToggle}
      className={cn(
        "grid size-8 place-items-center rounded-control border border-border bg-background text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:hidden",
        className,
      )}
    >
      <svg aria-hidden viewBox="0 0 12 12" fill="currentColor" className="size-3">
        <path d={paused ? "M3 1.5 10.5 6 3 10.5Z" : "M2.5 1.5h2.5v9H2.5ZM7 1.5h2.5v9H7Z"} />
      </svg>
    </button>
  );
}

export type BackdropProps = {
  /** Prepares the canvas and returns its scene, or null if the browser can't draw it. Keep it stable. */
  setup: (canvas: HTMLCanvasElement) => Scene | null;
  colors: string[];
  /** Show the pause button in the bottom corner. */
  pauseButton: boolean;
  children?: React.ReactNode;
  className?: string;
  canvasClassName?: string;
};

/** A section whose background is a live canvas. */
export function Backdrop({ setup, colors, pauseButton, children, className, canvasClassName }: BackdropProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const scene = React.useRef<Scene | null>(null);
  const [paused, setPaused] = React.useState(false);
  const palette = colors.join("|");

  React.useEffect(() => {
    const el = canvas.current;
    const made = el && setup(el);
    if (!el || !made) return;
    scene.current = made;
    const recolor = () => {
      made.recolor(resolveColors(el.parentElement ?? el, palette.split("|")));
      made.draw(0);
    };
    const resize = () => {
      made.resize(el.clientWidth, el.clientHeight, Math.min(window.devicePixelRatio || 1, 2));
      made.draw(0);
    };
    resize();
    recolor();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    el.addEventListener("transitionend", recolor);
    return () => {
      observer.disconnect();
      el.removeEventListener("transitionend", recolor);
      made.dispose?.();
      scene.current = null;
    };
  }, [setup, palette]);

  useFrame(canvas, (dt) => scene.current?.draw(dt), !paused);

  return (
    <section className={cn("@container relative isolate overflow-hidden bg-background text-foreground", className)}>
      <canvas ref={canvas} aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 size-full", canvasClassName)} style={themeWatch} />
      {children}
      {pauseButton && <PauseButton paused={paused} onToggle={() => setPaused((p) => !p)} className="absolute right-4 bottom-4" />}
    </section>
  );
}
