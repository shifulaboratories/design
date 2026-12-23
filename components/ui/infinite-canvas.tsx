"use client";
/**
 * InfiniteCanvas: a curved wall of pictures you can throw in any direction and never reach the end of.
 *
 * Use when: an archive, portfolio or mood board has many pictures and exploring matters more than finding one.
 *
 * Usage:
 * ```tsx
 * <InfiniteCanvas
 *   label="Archive"
 *   items={[
 *     { src: "/work/harbour.jpg", alt: "A harbour at dusk", title: "Harbour House", href: "/work/harbour" },
 *     { src: "/work/alder.jpg", alt: "Alder trees in fog", title: "Alder & Co", href: "/work/alder" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, damp, useInView, useReducedMotion } from "@/lib/motion";

export type InfiniteCanvasItem = {
  src: string;
  alt: string;
  /** Shown on hover and focus. */
  title?: string;
  href?: string;
};

export type InfiniteCanvasProps = {
  /** Name of the wall for screen readers. */
  label: string;
  /** Six or more pictures look best. They repeat to fill the wall. */
  items: InfiniteCanvasItem[];
  /** Width of a picture, in pixels. */
  size?: number;
  gap?: number;
  /** How far the wall curves around you, 0 to 1. */
  curve?: number;
  /** Pixels per second it drifts until someone touches it. */
  drift?: number;
  className?: string;
};

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** How far along the list each row starts, so a picture doesn't end up next to itself, not even where the wall repeats. */
function bestShift(count: number, columns: number, rows: number) {
  const pick = (column: number, row: number, shift: number) => (wrap(column, columns) + wrap(row, rows) * shift) % count;
  let best = 1;
  let fewest = Infinity;
  for (let shift = 1; shift < count; shift++) {
    let clashes = 0;
    for (let row = 0; row < rows; row++)
      for (let column = 0; column < columns; column++) {
        const own = pick(column, row, shift);
        const lower = column % 2 ? 1 : -1;
        for (const other of [pick(column, row + 1, shift), pick(column + 1, row, shift), pick(column + 1, row + lower, shift)]) if (own === other) clashes++;
      }
    if (clashes < fewest) [best, fewest] = [shift, clashes];
  }
  return best;
}

export function InfiniteCanvas({ label, items, size = 220, gap = 24, curve = 0.6, drift = 22, className }: InfiniteCanvasProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const wall = React.useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root);
  const [grid, setGrid] = React.useState({ columns: 8, rows: 5 });
  const cellW = size + gap;
  const cellH = size * 1.25 + gap;

  // Enough pictures to cover the box with one spare on every side.
  React.useEffect(() => {
    const el = root.current;
    if (!el) return;
    const sized = new ResizeObserver(() => {
      // An even number, so the half step between columns still fits where the wall repeats.
      const columns = Math.ceil((el.clientWidth / cellW + 3) / 2) * 2;
      const rows = Math.ceil(el.clientHeight / cellH) + 3;
      setGrid((g) => (g.columns === columns && g.rows === rows ? g : { columns, rows }));
    });
    sized.observe(el);
    return () => sized.disconnect();
  }, [cellW, cellH]);

  const at = React.useRef({ x: 0, y: 0, vx: 0, vy: 0, touched: false });
  React.useEffect(() => {
    const el = root.current;
    const list = wall.current;
    if (!el || !list) return;
    const now = at.current;
    const wide = grid.columns * cellW;
    const high = grid.rows * cellH;
    let goal: { x: number; y: number } | null = null;
    let drag: { id: number; x: number; y: number; at: number; moved: number } | null = null;
    let zoom = 1;
    let held = false;

    const paint = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const reach = Math.max(w, h * 1.4) / 2;
      for (let i = 0; i < list.children.length; i++) {
        const tile = list.children[i] as HTMLElement;
        const column = i % grid.columns;
        const row = Math.floor(i / grid.columns);
        // Every other column sits half a step lower, like bricks on their side.
        const x = wrap(column * cellW + now.x + wide / 2, wide) - wide / 2;
        const y = wrap(row * cellH + (column % 2 ? cellH / 2 : 0) + now.y + high / 2, high) - high / 2;
        const dx = x / reach;
        const dy = y / reach;
        const far = dx * dx + dy * dy;
        // Pictures towards the edge come forward and turn to face the middle, like the inside of a dome.
        tile.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${(far * curve * 260).toFixed(1)}px) rotateY(${(-dx * curve * 48).toFixed(2)}deg) rotateX(${(dy * curve * 48).toFixed(2)}deg)`;
      }
      list.style.transform = `translateZ(${((zoom - 1) * 900).toFixed(1)}px)`;
    };

    const loop = createLoop((dt) => {
      const idle = !reduced && !now.touched && !held && inView ? drift : 0;
      if (goal) {
        const speed = reduced ? Infinity : 7;
        now.x = damp(now.x, goal.x, speed, dt);
        now.y = damp(now.y, goal.y, speed, dt);
        now.vx = now.vy = 0;
        if (Math.hypot(goal.x - now.x, goal.y - now.y) < 0.4) goal = null;
      } else if (!drag) {
        now.vx = damp(now.vx, -idle, 2.6, dt);
        now.vy = damp(now.vy, -idle * 0.55, 2.6, dt);
        now.x += now.vx * dt;
        now.y += now.vy * dt;
      }
      // Stand back while it is moving fast.
      const speed = reduced || goal ? 0 : Math.hypot(now.vx, now.vy);
      zoom = damp(zoom, 1 - clamp(speed / 2600) * 0.42, 6, dt);
      paint();
      return !!goal || !!drag || idle !== 0 || Math.hypot(now.vx, now.vy) > 2 || Math.abs(zoom - 1) > 0.001;
    });
    paint();
    if (inView) loop.start();

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, moved: 0 };
      goal = null;
      now.touched = true;
      now.vx = now.vy = 0;
      loop.start();
    };
    const move = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      const dt = Math.max((e.timeStamp - drag.at) / 1000, 1 / 240);
      now.x += dx;
      now.y += dy;
      now.vx += (dx / dt - now.vx) * 0.35;
      now.vy += (dy / dt - now.vy) * 0.35;
      Object.assign(drag, { x: e.clientX, y: e.clientY, at: e.timeStamp, moved: drag.moved + Math.hypot(dx, dy) });
      // Capture only once it is a drag, so a plain click still reaches the link.
      if (drag.moved > 4 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
    };
    const up = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      if (reduced || e.timeStamp - drag.at > 80) now.vx = now.vy = 0;
      if (drag.moved > 4) el.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0);
      drag = null;
      loop.start();
    };
    const stop = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const pan = (x: number, y: number) => {
      const from = goal ?? now;
      goal = { x: from.x + x, y: from.y + y };
      now.touched = true;
      loop.start();
    };
    const key = (e: KeyboardEvent) => {
      const step = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!step || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      pan(step[0] * cellW, step[1] * cellH);
    };
    const focus = (e: FocusEvent) => {
      held = true;
      const tile = (e.target as Element).closest("li");
      if (!tile || !(e.target as Element).matches(":focus-visible")) return;
      // Bring the picture that has focus to the middle.
      const [x, y] = tile.style.transform.match(/-?[\d.]+/g)!.slice(1).map(Number);
      el.scrollTo(0, 0);
      goal = { x: now.x - x, y: now.y - y };
      now.touched = true;
      loop.start();
    };
    const enter = () => void (held = true);
    const leave = () => {
      held = el.contains(document.activeElement);
      loop.start();
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("keydown", key);
    el.addEventListener("focusin", focus);
    el.addEventListener("focusout", leave);
    return () => {
      loop.stop();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("keydown", key);
      el.removeEventListener("focusin", focus);
      el.removeEventListener("focusout", leave);
    };
  }, [grid, cellW, cellH, curve, drift, reduced, inView]);

  const shift = React.useMemo(() => bestShift(items.length, grid.columns, grid.rows), [items.length, grid]);
  const pick = (i: number) => ((i % grid.columns) + Math.floor(i / grid.columns) * shift) % items.length;

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "relative h-[36rem] w-full cursor-grab touch-pan-y overflow-clip bg-background perspective-[900px] select-none active:cursor-grabbing",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
        className,
      )}
    >
      <ul ref={wall} className="absolute top-1/2 left-1/2 transform-3d">
        {Array.from({ length: grid.columns * grid.rows }, (_, i) => {
          const index = pick(i);
          const item = items[index];
          // The first copy of each picture is real; the rest are scenery.
          const copy = i > 0 && Array.from({ length: i }, (_, k) => pick(k)).includes(index);
          const Tile = item.href ? "a" : "div";
          return (
            <li
              key={i}
              aria-hidden={copy || undefined}
              style={{ width: size, height: size * 1.25, marginLeft: -size / 2, marginTop: (-size * 1.25) / 2 }}
              className="absolute will-change-transform"
            >
              <Tile
                {...(item.href ? { href: item.href, tabIndex: copy ? -1 : undefined } : {})}
                draggable={false}
                className="group relative block size-full overflow-hidden rounded-ui bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.src}
                  alt={copy ? "" : item.alt}
                  draggable={false}
                  className="size-full scale-105 object-cover transition-transform duration-500 group-hover:scale-112 motion-reduce:transition-none"
                />
                {item.title && (
                  <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent px-4 pt-12 pb-3 text-sm font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100">
                    {item.title}
                  </span>
                )}
              </Tile>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
