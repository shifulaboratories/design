"use client";

/**
 * Scene: the frame every 3D scene component draws in. No 3D library: a scene is a function that
 * gets a canvas and returns draw(frame), using Canvas 2D or WebGL 2.
 *
 * It handles the parts every scene needs:
 *  - nothing is set up until the scene is near the screen, and drawing stops when it leaves or the tab is hidden
 *  - with "reduce motion" on it draws one still frame, and a pause button lets anyone else stop it
 *  - drag, touch and arrow keys turn the scene
 *  - theme colours are read from the CSS variables and update when the theme changes
 *  - resolution drops on slow machines so motion stays smooth
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type SceneColor = { css: string; /** Red, green and blue, 0 to 1. */ rgb: [number, number, number] };
export type SceneColors = Record<"background" | "surface" | "foreground" | "muted" | "border" | "accent" | "primary", SceneColor>;

export type SceneFrame = {
  /** Size in CSS pixels. */
  width: number;
  height: number;
  /** Canvas pixels per CSS pixel. */
  dpr: number;
  /** Seconds of motion so far. Stops while paused. */
  time: number;
  /** Seconds since the last frame, at most 0.05. 0 on a still frame. */
  dt: number;
  /** True when drawing the still version: skip entrances and pointer effects. */
  still: boolean;
  colors: SceneColors;
  font: string;
  /** Pointer in CSS pixels from the top left, eased. `over` eases between 0 and 1. */
  pointer: { x: number; y: number; over: number; inside: boolean };
  /** Turn from dragging, arrow keys and the idle spin, in radians. */
  yaw: number;
  pitch: number;
};

export type SceneInstance = {
  draw: (frame: SceneFrame) => void;
  /** Called on click, tap, Enter or Space, but not after a drag. */
  press?: () => void;
  /** Handle a key before the scene does. Return true when it was used. */
  key?: (key: string) => boolean;
  dispose?: () => void;
};

/** Returns null when the scene can't run here, such as when WebGL 2 is missing; the fallback stays up.
 * Call `redraw` after something changes outside the loop, like a picture that finished loading. */
export type SceneSetup = (canvas: HTMLCanvasElement, root: HTMLElement, redraw: () => void) => SceneInstance | null;

type EngineOptions = {
  playing: boolean;
  spin: number;
  yaw: number;
  pitch: number;
  maxPitch: number;
  drag: boolean;
  stillTime: number;
  maxDpr: number;
  onReady: (ok: boolean) => void;
};

const names = ["background", "surface", "foreground", "muted", "border", "accent", "primary"] as const;

let swatch: CanvasRenderingContext2D | null = null;

/** Reads the theme's colours as painted, whatever format they were written in. */
function readColors(root: HTMLElement): SceneColors {
  const probe = root.appendChild(document.createElement("span"));
  probe.hidden = true;
  swatch ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  const out = {} as SceneColors;
  for (const name of names) {
    probe.style.color = `var(--${name})`;
    const css = getComputedStyle(probe).color;
    // Translucent tokens are read as they look on the page background.
    if (name === "background") swatch.clearRect(0, 0, 1, 1);
    else {
      swatch.fillStyle = out.background.css;
      swatch.fillRect(0, 0, 1, 1);
    }
    swatch.fillStyle = css;
    swatch.fillRect(0, 0, 1, 1);
    const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
    out[name] = { css: `rgb(${r} ${g} ${b})`, rgb: [r / 255, g / 255, b / 255] };
  }
  probe.remove();
  return out;
}

/** A theme colour at some opacity, for Canvas 2D. */
export function alpha({ rgb: [r, g, b] }: SceneColor, a: number) {
  return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

/** Mixes two theme colours, t from 0 to 1. */
export function mix(a: SceneColor, b: SceneColor, t: number): SceneColor {
  const rgb = a.rgb.map((v, i) => v + (b.rgb[i] - v) * t) as [number, number, number];
  return { css: alpha({ css: "", rgb }, 1), rgb };
}

/** Clears a 2D canvas and scales it so one unit is one CSS pixel. */
export function begin2d(ctx: CanvasRenderingContext2D, f: SceneFrame) {
  ctx.setTransform(f.dpr, 0, 0, f.dpr, 0, 0);
  ctx.clearRect(0, 0, f.width, f.height);
}

/** Turns a point by yaw (around the vertical axis), then pitch (towards the viewer). */
export function rotate(x: number, y: number, z: number, yaw: number, pitch: number): [number, number, number] {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x1 = x * cy + z * sy;
  const z1 = z * cy - x * sy;
  return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
}

/** A repeatable random number generator, so a scene looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draws a small label pill, centred on x with its bottom edge at y. Returns the box it covers. */
export function drawLabel(ctx: CanvasRenderingContext2D, f: SceneFrame, text: string, x: number, y: number, opacity = 1) {
  ctx.font = `500 12px ${f.font}`;
  const w = Math.ceil(ctx.measureText(text).width) + 16;
  const h = 24;
  const left = Math.round(Math.max(4, Math.min(f.width - w - 4, x - w / 2)));
  const top = Math.round(Math.max(4, y - h));
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, 6);
  ctx.fillStyle = f.colors.surface.css;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = f.colors.border.css;
  ctx.stroke();
  ctx.fillStyle = f.colors.foreground.css;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + 8, top + h / 2 + 0.5);
  ctx.globalAlpha = 1;
  return { left, top, right: left + w, bottom: top + h };
}

type UniformValue = number | readonly number[];

/** Compiles a WebGL 2 program. Returns null where WebGL 2 isn't available. */
export function createProgram(canvas: HTMLCanvasElement, vertex: string, fragment: string) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost())
      console.error("Scene shader failed:", gl.getProgramInfoLog(program), ...(gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(program);
  const locations = new Map<string, WebGLUniformLocation | null>();
  /** Sets a float, vec2, vec3 or vec4 by the number of values given. */
  const set = (name: string, value: UniformValue) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    const at = locations.get(name)!;
    if (typeof value === "number") gl.uniform1f(at, value);
    else if (value.length === 2) gl.uniform2fv(at, value);
    else if (value.length === 3) gl.uniform3fv(at, value);
    else gl.uniform4fv(at, value);
  };
  return { gl, program, set, dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

/** Vertex shader for scenes drawn entirely in the fragment shader. Draw 3 vertices as TRIANGLES. */
export const fullScreenVertex = `void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

function createEngine(root: HTMLElement, host: HTMLElement, setup: SceneSetup, turn: { yaw: number; pitch: number }, options: EngineOptions) {
  let { playing } = options;
  let canvas: HTMLCanvasElement | null = null;
  let instance: SceneInstance | null = null;
  let colors: SceneColors | null = null;
  let font = "sans-serif";
  let visible = false;
  let failed = false;
  let raf = 0;
  let last = 0;
  let time = 0;
  let quality = 1;
  let slow = 0;
  let width = 0;
  let height = 0;
  let spinSpeed = options.spin;
  let pitchSpeed = 0;
  let rebuilds = 0;
  const pointer = { x: 0, y: 0, over: 0, inside: false };
  const target = { x: 0, y: 0 };
  let moved = 0;
  let dragging: { id: number; x: number; y: number; at: number } | null = null;

  const resize = () => {
    width = root.clientWidth;
    height = root.clientHeight;
    // Hidden for a moment: keep the picture. Resizing wipes it, and a scene that sees nothing new when it's back wouldn't redraw.
    if (!canvas || !width || !height) return 1;
    const dpr = Math.min(window.devicePixelRatio || 1, options.maxDpr) * quality;
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    return dpr;
  };

  const start = () => {
    if (instance || failed) return;
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "absolute inset-0 size-full";
    host.replaceChildren(canvas);
    canvas.addEventListener("webglcontextlost", (e) => {
      // The browser took the context back (too many on the page, or the GPU reset): try again a few times.
      if (e.target !== canvas) return;
      stop();
      if (rebuilds++ < 3) setTimeout(() => visible && (start(), kick()), 500);
    });
    resize();
    instance = setup(canvas, root, () => !raf && kick());
    failed = !instance;
    if (failed) host.replaceChildren();
    options.onReady(!failed);
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    instance?.dispose?.();
    instance = null;
    canvas = null;
  };

  const render = (dt: number) => {
    if (!instance) return;
    if (!colors) {
      colors = readColors(root);
      font = getComputedStyle(root).fontFamily;
    }
    const dpr = resize();
    if (!width || !height) return;
    instance.draw({
      width, height, dpr, dt, colors, font, pointer,
      time: playing ? time : Math.max(time, options.stillTime),
      still: !playing,
      yaw: turn.yaw,
      pitch: turn.pitch,
    });
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const elapsed = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(elapsed, 0.05);
    time += dt;

    const ease = 1 - Math.exp(-dt * 9);
    pointer.x += (target.x - pointer.x) * ease;
    pointer.y += (target.y - pointer.y) * ease;
    pointer.over += ((pointer.inside ? 1 : 0) - pointer.over) * (1 - Math.exp(-dt * 5));
    if (!dragging) {
      // Coast after a flick, then settle back to the idle spin.
      spinSpeed += (options.spin - spinSpeed) * (1 - Math.exp(-dt * 1.8));
      pitchSpeed *= Math.exp(-dt * 4);
      turn.yaw += spinSpeed * dt;
      turn.pitch = clampPitch(turn.pitch + pitchSpeed * dt);
    }
    render(dt);

    // Draw fewer pixels if frames keep arriving late.
    slow = elapsed > 0.028 && elapsed < 0.5 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24 && quality > 0.45) {
      quality *= 0.8;
      slow = 0;
    }
  };

  const clampPitch = (v: number) => Math.max(-options.maxPitch, Math.min(options.maxPitch, v));

  /** Starts, stops or redraws, whichever the current state calls for. */
  const kick = () => {
    const run = playing && visible && !document.hidden && !!instance;
    if (run && !raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!run && visible) render(0);
  };

  const place = (e: PointerEvent) => {
    const box = root.getBoundingClientRect();
    target.x = e.clientX - box.left;
    target.y = e.clientY - box.top;
    // Arrive at the pointer rather than sliding in from wherever it last left.
    if (pointer.over < 0.02 || !playing) Object.assign(pointer, target);
  };

  const events = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
    root.addEventListener(type, fn, { signal: events.signal });
  const fromControl = (e: Event) => e.target instanceof Element && !!e.target.closest("a, button, input, select, textarea");

  on("pointermove", (e) => {
    if (e.pointerType !== "touch" || dragging) {
      place(e);
      pointer.inside = true;
    }
    if (dragging?.id === e.pointerId) {
      const dx = e.clientX - dragging.x;
      const dy = e.clientY - dragging.y;
      const dt = Math.max(0.008, (e.timeStamp - dragging.at) / 1000);
      moved += Math.hypot(dx, dy);
      const k = 3.4 / Math.max(240, Math.min(width, height));
      turn.yaw += dx * k;
      turn.pitch = clampPitch(turn.pitch + dy * k);
      spinSpeed = spinSpeed * 0.6 + Math.max(-6, Math.min(6, (dx * k) / dt)) * 0.4;
      pitchSpeed = pitchSpeed * 0.6 + Math.max(-4, Math.min(4, (dy * k) / dt)) * 0.4;
      dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
    }
    if (!raf) kick();
  });
  on("pointerleave", () => {
    pointer.inside = false;
    if (!playing) pointer.over = 0;
    if (!raf) kick();
  });
  if (options.drag) {
    on("pointerdown", (e) => {
      if (e.button !== 0 || fromControl(e)) return;
      dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
      spinSpeed = pitchSpeed = moved = 0;
      root.setPointerCapture(e.pointerId);
    });
    const release = (e: PointerEvent) => {
      if (dragging?.id !== e.pointerId) return;
      // Held still before letting go: no flick.
      if (e.timeStamp - dragging.at > 80) spinSpeed = pitchSpeed = 0;
      dragging = null;
      if (e.pointerType === "touch") pointer.inside = false;
    };
    on("pointerup", release);
    on("pointercancel", release);
  }
  on("click", (e) => {
    if (fromControl(e) || moved > 5) return;
    instance?.press?.();
    if (!raf) kick();
  });
  on("keydown", (e) => {
    if (e.target !== root || e.metaKey || e.ctrlKey || e.altKey) return;
    const step = 0.18;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (instance?.key?.(e.key)) {
      // The scene used it.
    } else if (options.drag && move) {
      turn.yaw += move[0];
      turn.pitch = clampPitch(turn.pitch + move[1]);
      spinSpeed = 0;
    } else if (instance?.press && (e.key === "Enter" || e.key === " ")) instance.press();
    else return;
    e.preventDefault();
    if (!raf) kick();
  });

  const seen = new IntersectionObserver(
    (entries) => {
      // Several can arrive at once, oldest first. Only the last one says where the scene is now.
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) start();
      kick();
    },
    // Early enough that a scene is drawn before it scrolls into view.
    { rootMargin: "50%" },
  );
  seen.observe(root);
  const sized = new ResizeObserver(() => !raf && kick());
  sized.observe(root);
  const recolor = () => {
    colors = null;
    if (!raf) kick();
  };
  // A theme can change on the page itself or on any wrapper marked data-theme.
  const themed = new MutationObserver(recolor);
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  const wrapper = root.closest("[data-theme]");
  if (wrapper && wrapper !== document.documentElement) themed.observe(wrapper, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  document.addEventListener("visibilitychange", kick, { signal: events.signal });
  // Labels drawn before the web font arrives are redrawn with it.
  document.fonts?.ready.then(() => !events.signal.aborted && recolor());

  return {
    setPlaying(next: boolean) {
      playing = next;
      if (!next) Object.assign(pointer, { over: 0, inside: false });
      kick();
    },
    destroy() {
      events.abort();
      seen.disconnect();
      sized.disconnect();
      themed.disconnect();
      stop();
      host.replaceChildren();
    },
  };
}

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (fn: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", fn);
  return () => media.removeEventListener("change", fn);
};

export type LiveValue<T> = { get: () => T; set: (next: T) => void };

/** A value the page sets and a scene reads as it draws, without restarting. Keep it in useState. */
export function liveValue<T>(value: T): LiveValue<T> {
  return { get: () => value, set: (next) => void (value = next) };
}

/** Redraws a paused scene when a number it follows, such as scroll progress, moves. Call `still` after each still frame. */
export function follow(value: React.RefObject<number>, redraw: () => void) {
  let frame = 0;
  const stop = () => cancelAnimationFrame(frame);
  return {
    stop,
    still() {
      stop();
      const drawn = value.current;
      const check = () => (value.current === drawn ? (frame = requestAnimationFrame(check)) : redraw());
      frame = requestAnimationFrame(check);
    },
  };
}

export type SceneProps = {
  /** What the scene shows, for screen readers. Leave out when it is only decoration. */
  label?: string;
  /** Draws the scene. Keep it stable (useMemo or module scope): a new function restarts the scene. */
  setup: SceneSetup;
  /** Let people turn the scene by dragging or with the arrow keys. */
  drag?: boolean;
  /** Idle turn, in radians per second. */
  spin?: number;
  yaw?: number;
  pitch?: number;
  /** Furthest the scene tips up or down, in radians. */
  maxPitch?: number;
  /** Moment of the animation shown when motion is off, in seconds. */
  stillTime?: number;
  /** Resolution cap. Lower it for heavy shaders. */
  maxDpr?: number;
  /** Turn off only when nothing moves by itself, or when the component has its own pause button. */
  pauseButton?: boolean;
  /** Shown until the scene starts, and instead of it where it can't run. */
  fallback?: React.ReactNode;
  /** Content on top of the scene. */
  children?: React.ReactNode;
  className?: string;
};

export function Scene({
  label,
  setup,
  drag = false,
  spin = 0,
  yaw = 0,
  pitch = 0,
  maxPitch = 1.2,
  stillTime = 4,
  maxDpr = 2,
  pauseButton = true,
  fallback,
  children,
  className,
}: SceneProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const host = React.useRef<HTMLDivElement>(null);
  const engine = React.useRef<ReturnType<typeof createEngine> | null>(null);
  const turn = React.useRef({ yaw, pitch });
  const [ready, setReady] = React.useState(false);
  // Still until we know the visitor is fine with motion.
  const reduced = React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => true);
  const [choice, setChoice] = React.useState<boolean | null>(null);
  const playing = choice ?? !reduced;

  React.useEffect(() => {
    const e = createEngine(root.current!, host.current!, setup, turn.current, {
      playing: false, spin, yaw, pitch, maxPitch, drag, stillTime, maxDpr, onReady: setReady,
    });
    engine.current = e;
    return () => e.destroy();
  }, [setup, spin, yaw, pitch, maxPitch, drag, stillTime, maxDpr]);

  // Runs after the effect above, so a rebuilt scene picks up the current choice too.
  React.useEffect(() => {
    engine.current?.setPlaying(playing);
  }, [playing, setup, spin, yaw, pitch, maxPitch, drag, stillTime, maxDpr]);

  return (
    <div
      ref={root}
      role={label ? "group" : undefined}
      aria-label={label}
      tabIndex={drag ? 0 : undefined}
      className={cn(
        "group/scene relative isolate overflow-clip rounded-ui outline-none",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
        drag && "cursor-grab touch-pan-y select-none active:cursor-grabbing",
        className,
      )}
    >
      {fallback && <div aria-hidden className={cn("absolute inset-0 -z-10", ready && "hidden")}>{fallback}</div>}
      <div ref={host} aria-hidden className="absolute inset-0 -z-10" />
      {children}
      {pauseButton && (
        <button
          type="button"
          onClick={() => setChoice(!playing)}
          aria-label={playing ? "Pause motion" : "Play motion"}
          title={playing ? "Pause motion" : "Play motion"}
          className={cn(
            "absolute right-3 bottom-3 z-20 grid size-8 cursor-pointer place-items-center rounded-control border border-border bg-surface text-muted transition-opacity duration-150 hover:text-foreground motion-reduce:transition-none",
            "focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            "opacity-0 group-focus-within/scene:opacity-100 group-hover/scene:opacity-100 pointer-coarse:opacity-100",
          )}
        >
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
            {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M5 3l8 5-8 5z" />}
          </svg>
        </button>
      )}
    </div>
  );
}
