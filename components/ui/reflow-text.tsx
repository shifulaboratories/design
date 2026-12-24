"use client";
/**
 * ReflowText: an article that makes way. Objects float over the text and every line re-wraps around
 * them as they move. Pick one up, throw it, and the words close in behind it.
 *
 * Use when: an about page, essay or manifesto should be fun to read, or a product needs to sit inside its own story.
 *
 * Usage:
 * ```tsx
 * <ReflowText
 *   text="We started with one desk and a bad idea."
 *   objects={[{ name: "Moon", size: 180, content: <img src="/moon.png" alt="" /> }]}
 * />
 * ```
 */
import * as React from "react";
import { Pause, Play } from "lucide-react";
import { clamp, createLoop, damp, useInView, useReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ReflowObject = {
  /** What it is, for screen readers: "Moon". */
  name: string;
  /** Diameter in px. Shrinks on narrow screens. */
  size: number;
  /** Fills a circle of that size. */
  content: React.ReactNode;
  /** Where it starts, from 0 to 1 across and down. */
  x?: number;
  y?: number;
};

export type ReflowTextProps = {
  /** The copy. An empty line starts a new paragraph. */
  text: string;
  /** One to four round things the text flows around. */
  objects: ReflowObject[];
  /** Space between an object and the words, in px. */
  gap?: number;
  /** Let the objects wander by themselves until someone picks one up. */
  drift?: boolean;
  className?: string;
};

type Body = { x: number; y: number; vx: number; vy: number; r: number; held: boolean; free: boolean; phase: number };
type Slot = { x: number; width: number };

/** The free stretches of one line, left and right of every object. */
function openSlots(top: number, height: number, width: number, bodies: Body[], gap: number, least: number): Slot[] {
  let slots: Slot[] = [{ x: 0, width }];
  for (const b of bodies) {
    // How far the circle reaches at the point of this line nearest its centre.
    const dy = Math.max(0, top - b.y, b.y - (top + height));
    const r = b.r + gap;
    if (dy >= r) continue;
    const half = Math.sqrt(r * r - dy * dy);
    const from = b.x - half, to = b.x + half;
    slots = slots.flatMap((s) => {
      const end = s.x + s.width;
      if (to <= s.x || from >= end) return [s];
      return [{ x: s.x, width: from - s.x }, { x: to, width: end - to }].filter((o) => o.width > 0);
    });
  }
  return slots.filter((s) => s.width >= least);
}

export function ReflowText({ text, objects, gap = 14, drift = true, className }: ReflowTextProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const page = React.useRef<HTMLDivElement>(null);
  const source = React.useRef<HTMLDivElement>(null);
  const things = React.useRef<(HTMLButtonElement | null)[]>([]);
  const bodies = React.useRef<Body[]>([]);
  const wake = React.useRef(() => {});
  const inView = useInView(root);
  const reduced = useReducedMotion();
  const [paused, setPaused] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const moves = drift && !reduced && !paused;
  const paragraphs = React.useMemo(() => text.trim().split(/\n\s*\n/).map((p) => p.trim().split(/\s+/)), [text]);
  const shape = objects.map((o) => `${o.size},${o.x},${o.y}`).join(";");

  React.useEffect(() => {
    const el = root.current!, sheet = page.current!, original = source.current!;
    const starts = shape.split(";").map((s) => s.split(",").map(Number));
    const pen = document.createElement("canvas").getContext("2d")!;
    const lines: { el: HTMLSpanElement; text: string; at: string }[] = [];
    let width = 0, height = 0, line = 0, space = 0;
    let words: { text: string; width: number }[][] = [];
    let time = 0;

    const put = (index: number, content: string, x: number, y: number, spread: number) => {
      let line = lines[index];
      if (!line) {
        const span = sheet.appendChild(document.createElement("span"));
        span.className = "absolute top-0 left-0 whitespace-pre will-change-transform";
        lines.push((line = { el: span, text: "", at: "" }));
      }
      const at = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      if (line.text !== content) line.el.textContent = line.text = content;
      if (line.at !== at + spread.toFixed(2)) {
        line.el.style.transform = at;
        line.el.style.wordSpacing = `${spread.toFixed(2)}px`;
        line.at = at + spread.toFixed(2);
      }
    };

    /** Pours the words into the gaps. Returns where the text ends. */
    const pour = (around: Body[], write: boolean) => {
      let y = 0, used = 0;
      for (const paragraph of words) {
        let next = 0;
        while (next < paragraph.length && y < 20000) {
          for (const slot of openSlots(y, line, width, around, gap, line * 2.4)) {
            const first = next;
            let filled = 0;
            while (next < paragraph.length) {
              const more = filled + (next > first ? space : 0) + paragraph[next].width;
              if (more > slot.width) break;
              filled = more;
              next++;
            }
            if (next === first) continue;
            const spaces = next - first - 1;
            // Stretch the spaces so both edges hug the shapes, but not into gappy lines.
            const loose = slot.width - filled;
            const spread = spaces && next < paragraph.length && loose < spaces * space * 1.1 ? loose / spaces : 0;
            if (write) put(used, paragraph.slice(first, next).map((w) => w.text).join(" "), slot.x, y, spread);
            used++;
            if (next >= paragraph.length) break;
          }
          y += line;
        }
        y += line * 0.7;
      }
      if (write) for (; used < lines.length; used++) if (lines[used].text) lines[used].el.textContent = lines[used].text = "";
      return y - line * 0.7;
    };

    const place = () => {
      bodies.current.forEach((b, i) => {
        const thing = things.current[i];
        if (thing) Object.assign(thing.style, { width: `${b.r * 2}px`, height: `${b.r * 2}px`, transform: `translate(${b.x - b.r}px,${b.y - b.r}px)` });
      });
      pour(bodies.current, true);
    };

    const measure = () => {
      const style = getComputedStyle(original);
      width = el.clientWidth;
      if (!width) return;
      pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const tracking = parseFloat(style.letterSpacing) || 0;
      const size = (s: string) => pen.measureText(s).width + tracking * s.length;
      line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.6;
      space = size(" ");
      words = paragraphs.map((p) => p.map((w) => ({ text: w, width: size(w) })));
      const old = bodies.current;
      const before = { width: sheet.clientWidth || width, height: height || 1 };
      const radius = starts.map(([size]) => Math.min(size, width * 0.42) / 2);
      const stand = (h: number): Body[] =>
        starts.map(([, x, y], i) => {
          const r = radius[i];
          const sx = old[i] ? old[i].x / before.width : Number.isFinite(x) ? x : 0.3 + ((i * 0.43) % 0.7);
          const sy = old[i] ? old[i].y / before.height : Number.isFinite(y) ? y : 0.3 + ((i * 0.37) % 0.6);
          const fresh = { vx: 0, vy: 0, held: false, free: false, phase: i * 2.3 };
          return { ...fresh, ...old[i], r, x: clamp(sx * width, r, width - r), y: clamp(sy * h, r, Math.max(r, h - r)) };
        });
      // Where the text ends depends on where the objects are, which depends on the height: go round until it holds.
      height = Math.max(pour([], false), ...radius.map((r) => r * 2));
      for (let i = 0; i < 8; i++) {
        bodies.current = stand(height);
        const end = pour(bodies.current, false);
        if (end <= height) break;
        height = end;
      }
      // A spare line, for when an object drifts somewhere the words fit less neatly.
      height = Math.ceil(height + line);
      el.style.height = `${height}px`;
      place();
      setReady(true);
    };

    const loop = createLoop((dt) => {
      time += dt;
      const all = bodies.current;
      let busy = false;
      all.forEach((b, i) => {
        if (b.held) return void (busy = true);
        if (moves && !b.free) {
          b.vx = damp(b.vx, Math.cos(time * 0.31 + b.phase) * width * 0.055, 1.5, dt);
          b.vy = damp(b.vy, Math.sin(time * 0.43 + b.phase * 1.7) * height * 0.06, 1.5, dt);
        } else {
          b.vx = damp(b.vx, 0, 1.6, dt);
          b.vy = damp(b.vy, 0, 1.6, dt);
          // Back to wandering once a throw has run out.
          if (Math.hypot(b.vx, b.vy) < 12) b.free = false;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        for (const other of all.slice(i + 1)) {
          const dx = other.x - b.x, dy = other.y - b.y, far = Math.hypot(dx, dy) || 1, over = b.r + other.r + gap - far;
          if (over <= 0) continue;
          const nx = dx / far, ny = dy / far;
          const share = other.held ? 1 : 0.5;
          b.x -= nx * over * share;
          b.y -= ny * over * share;
          if (!other.held) [other.x, other.y] = [other.x + nx * over * 0.5, other.y + ny * over * 0.5];
          const hit = (b.vx - other.vx) * nx + (b.vy - other.vy) * ny;
          if (hit > 0) {
            b.vx -= hit * nx * 0.9;
            b.vy -= hit * ny * 0.9;
            other.vx += hit * nx * 0.9;
            other.vy += hit * ny * 0.9;
          }
        }
        if (b.x < b.r || b.x > width - b.r) b.vx = Math.abs(b.vx) * (b.x < b.r ? 0.8 : -0.8);
        if (b.y < b.r || b.y > height - b.r) b.vy = Math.abs(b.vy) * (b.y < b.r ? 0.8 : -0.8);
        b.x = clamp(b.x, b.r, width - b.r);
        b.y = clamp(b.y, b.r, height - b.r);
        if (Math.hypot(b.vx, b.vy) > 1) busy = true;
      });
      place();
      return inView && (busy || moves);
    });
    wake.current = loop.start;
    measure();
    if (inView && moves) loop.start();
    // Only the width matters: the height is ours.
    const resize = new ResizeObserver(() => el.clientWidth !== width && measure());
    resize.observe(el);
    let gone = false;
    document.fonts.ready.then(() => !gone && measure());
    return () => {
      gone = true;
      loop.stop();
      resize.disconnect();
      sheet.replaceChildren();
    };
  }, [paragraphs, shape, gap, moves, inView]);

  const grab = (i: number) => (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    const thing = event.currentTarget, b = bodies.current[i];
    if (!b) return;
    thing.setPointerCapture(event.pointerId);
    const from = { x: event.clientX - b.x, y: event.clientY - b.y };
    let last = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    Object.assign(b, { held: true, free: true, vx: 0, vy: 0 });
    const box = root.current!;
    const move = (e: PointerEvent) => {
      const dt = Math.max(0.008, (e.timeStamp - last.at) / 1000);
      b.vx = b.vx * 0.5 + ((e.clientX - last.x) / dt) * 0.5;
      b.vy = b.vy * 0.5 + ((e.clientY - last.y) / dt) * 0.5;
      last = { x: e.clientX, y: e.clientY, at: e.timeStamp };
      b.x = clamp(e.clientX - from.x, b.r, box.clientWidth - b.r);
      b.y = clamp(e.clientY - from.y, b.r, box.clientHeight - b.r);
      wake.current();
    };
    const drop = (e: PointerEvent) => {
      b.held = false;
      if (reduced || e.timeStamp - last.at > 80) b.vx = b.vy = 0;
      b.vx = clamp(b.vx, -2400, 2400);
      b.vy = clamp(b.vy, -2400, 2400);
      thing.removeEventListener("pointermove", move);
      thing.removeEventListener("pointerup", drop);
      thing.removeEventListener("pointercancel", drop);
      wake.current();
    };
    thing.addEventListener("pointermove", move);
    thing.addEventListener("pointerup", drop);
    thing.addEventListener("pointercancel", drop);
    wake.current();
  };

  const nudge = (i: number) => (event: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const b = bodies.current[i];
    if (!step || !b) return;
    event.preventDefault();
    b.free = true;
    if (reduced) {
      b.x = clamp(b.x + step[0] * 24, b.r, root.current!.clientWidth - b.r);
      b.y = clamp(b.y + step[1] * 24, b.r, root.current!.clientHeight - b.r);
    } else {
      b.vx += step[0] * 130;
      b.vy += step[1] * 130;
    }
    wake.current();
  };

  return (
    <div className={cn("group/reflow relative w-full text-base leading-relaxed text-foreground", className)}>
      <div ref={root} className="relative">
        {/* The real text: read by screen readers and search, and shown until the lines are laid out. */}
        <div ref={source} className={cn("space-y-[0.7lh]", ready && "sr-only")}>
          {paragraphs.map((p, i) => (
            <p key={i}>{p.join(" ")}</p>
          ))}
        </div>
        <div ref={page} aria-hidden className="absolute inset-0" />
        {objects.map((o, i) => (
          <button
            key={o.name}
            ref={(el) => {
              things.current[i] = el;
            }}
            type="button"
            aria-label={`${o.name}. Drag it, or move it with the arrow keys`}
            onPointerDown={grab(i)}
            onKeyDown={nudge(i)}
            className={cn(
              "absolute top-0 left-0 cursor-grab touch-none rounded-full select-none active:cursor-grabbing",
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
              !ready && "invisible",
            )}
          >
            {o.content}
          </button>
        ))}
      </div>
      {drift && !reduced && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play motion" : "Pause motion"}
          className={cn(
            "absolute right-0 bottom-0 z-10 grid size-8 cursor-pointer place-items-center rounded-control border border-border bg-surface text-muted transition-opacity duration-150 hover:text-foreground",
            "opacity-0 group-focus-within/reflow:opacity-100 group-hover/reflow:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:opacity-100",
          )}
        >
          {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
        </button>
      )}
    </div>
  );
}
