"use client";
/**
 * PagePeel: a stack of pages you turn by dragging the corner. The sheet folds where you pull it,
 * shows its back and casts a shadow on the page below. Buttons turn it too.
 *
 * Use when: a short sequence should feel like paper, such as a lookbook, proposal, menu or case study.
 *
 * Usage:
 * ```tsx
 * <PagePeel
 *   label="Autumn lookbook"
 *   pages={[
 *     { id: "cover", content: <Cover /> },
 *     { id: "coats", content: <Coats /> },
 *   ]}
 *   className="h-[480px]"
 * />
 * ```
 */
import * as React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";

export type PeelPage = {
  id: string;
  /** Fills the page. Give it its own padding and background. */
  content: React.ReactNode;
};

export type PagePeelProps = {
  pages: PeelPage[];
  /** Names the stack for screen readers. */
  label: string;
  /** Called with the new page's index after a turn. */
  onPageChange?: (index: number) => void;
  /** Milliseconds for a full turn. */
  duration?: number;
  /** Size of the paper. Set a height here. */
  className?: string;
};

type Point = { x: number; y: number };
type Turn = { direction: 1 | -1 };

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
/** How far the corner lifts at rest and when the cursor is near it, in px. */
const REST = 34;
const LIFT = 64;

const toPath = (points: Point[]) => (points.length > 2 ? `polygon(${points.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(",")})` : "polygon(0 0,0 0,0 0)");

/** The part of the sheet on one side of the fold. */
function clip(points: Point[], side: (p: Point) => number) {
  return points.flatMap((a, i) => {
    const b = points[(i + 1) % points.length];
    const [da, db] = [side(a), side(b)];
    const cut = da * db < 0 ? [{ x: a.x + ((b.x - a.x) * da) / (da - db), y: a.y + ((b.y - a.y) * da) / (da - db) }] : [];
    return da >= 0 ? [a, ...cut] : cut;
  });
}

/** Keeps the corner within reach of the spine, so the sheet never tears off the left edge. */
function tether(p: Point, w: number, h: number): Point {
  const pull = (q: Point, anchor: Point, reach: number) => {
    const far = Math.hypot(q.x - anchor.x, q.y - anchor.y);
    return far <= reach ? q : { x: anchor.x + ((q.x - anchor.x) * reach) / far, y: anchor.y + ((q.y - anchor.y) * reach) / far };
  };
  return pull(pull(p, { x: 0, y: h }, w), { x: 0, y: 0 }, Math.hypot(w, h));
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function PagePeel({ pages, label, onPageChange, duration = 1000, className }: PagePeelProps) {
  const reduced = useReducedMotion();
  const [index, setIndex] = React.useState(0);
  const [turn, setTurn] = React.useState<Turn | null>(null);
  const frame = React.useRef<HTMLDivElement>(null);
  const sheet = React.useRef<HTMLDivElement>(null);
  const flap = React.useRef<HTMLDivElement>(null);
  const shade = React.useRef<HTMLDivElement>(null);
  const corner = React.useRef<Point | null>(null);
  const raf = React.useRef(0);
  const drag = React.useRef<{ id: number; startX: number; moved: boolean } | null>(null);

  const top = turn?.direction === -1 ? index - 1 : index;
  const last = top >= pages.length - 1;

  /** Folds the sheet so its bottom-right corner sits at `to`. */
  const fold = React.useCallback((to: Point) => {
    const [box, page, back, under] = [frame.current, sheet.current, flap.current, shade.current];
    if (!box || !page || !back || !under) return;
    const [w, h] = [box.clientWidth, box.clientHeight];
    const p = tether(to, w, h);
    corner.current = p;
    const [dx, dy] = [w - p.x, h - p.y];
    const pulled = Math.hypot(dx, dy);
    if (pulled < 1) {
      page.style.clipPath = "none";
      back.style.clipPath = toPath([]);
      under.style.opacity = "0";
      return;
    }
    const n = { x: dx / pulled, y: dy / pulled };
    const mid = { x: (w + p.x) / 2, y: (h + p.y) / 2 };
    const side = (q: Point) => (q.x - mid.x) * n.x + (q.y - mid.y) * n.y;
    const rect = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
    page.style.clipPath = toPath(clip(rect, (q) => -side(q)));
    back.style.clipPath = toPath(
      clip(rect, side).map((q) => ({ x: q.x - 2 * side(q) * n.x, y: q.y - 2 * side(q) * n.y })),
    );

    // Gradient stops measured in px from the fold, along the direction of the pull.
    const angle = Math.atan2(n.x, -n.y);
    const zero = (Math.abs(w * n.x) + Math.abs(h * n.y)) / 2 + (mid.x - w / 2) * n.x + (mid.y - h / 2) * n.y;
    const at = (d: number) => `${(zero + d).toFixed(1)}px`;
    const reach = pulled / 2;
    const paper = (tone: string, amount: number) => `color-mix(in oklab,var(--peel-paper),${tone} ${amount}%)`;
    back.style.backgroundImage = `linear-gradient(${angle}rad,${paper("black", 3)} ${at(-reach)},${paper("white", 5)} ${at(-reach * 0.62)},${paper("white", 16)} ${at(-reach * 0.34)},${paper("black", 6)} ${at(-reach * 0.14)},${paper("black", 26)} ${at(0)})`;
    const spill = Math.min(reach * 0.9, 90);
    under.style.opacity = "1";
    under.style.backgroundImage = `linear-gradient(${angle}rad,rgb(0 0 0/.34) ${at(0)},rgb(0 0 0/.12) ${at(spill * 0.35)},transparent ${at(spill)})`;
  }, []);

  const rest = React.useCallback(
    (lift = REST): Point => {
      const box = frame.current;
      const [w, h] = [box?.clientWidth ?? 0, box?.clientHeight ?? 0];
      return last ? { x: w, y: h } : { x: w - lift, y: h - lift * 0.8 };
    },
    [last],
  );

  /** Moves the corner to a point along a shallow arc, or straight there with reduced motion. */
  const glide = React.useCallback(
    (to: Point, ms: number, arc: number, done?: () => void) => {
      cancelAnimationFrame(raf.current);
      if (reduced) {
        fold(to);
        done?.();
        return;
      }
      const from = corner.current ?? to;
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const t = Math.min(1, (now - start) / ms);
        const k = ease(t);
        fold({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k - Math.sin(Math.PI * k) * arc });
        if (t < 1) raf.current = requestAnimationFrame(step);
        else done?.();
      };
      raf.current = requestAnimationFrame(step);
    },
    [fold, reduced],
  );

  // Between turns the corner rests slightly lifted. Before paint, so a new top sheet never flashes flat.
  React.useLayoutEffect(() => {
    if (turn) return;
    const settle = () => fold(rest());
    settle();
    const ro = new ResizeObserver(settle);
    if (frame.current) ro.observe(frame.current);
    return () => ro.disconnect();
  }, [turn, index, fold, rest]);

  // Runs a turn once the right sheets are on the page.
  React.useLayoutEffect(() => {
    const box = frame.current;
    if (!turn || !box) return;
    const [w, h] = [box.clientWidth, box.clientHeight];
    const gone = { x: -w, y: h };
    const finish = () => {
      const next = index + turn.direction;
      setIndex(next);
      setTurn(null);
      onPageChange?.(next);
    };
    if (turn.direction === 1) {
      const left = ((corner.current?.x ?? w) + w) / (2 * w);
      glide(gone, Math.max(280, duration * left), h * 0.32 * left, finish);
    } else {
      fold(gone);
      glide(rest(), duration, h * 0.32, finish);
    }
    return () => cancelAnimationFrame(raf.current);
    // A turn starts once and runs to its end, whatever else changes meanwhile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  React.useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const go = (direction: 1 | -1) => {
    const next = index + direction;
    if (turn || next < 0 || next >= pages.length) return;
    if (reduced) {
      setIndex(next);
      onPageChange?.(next);
    } else setTurn({ direction });
  };

  const point = (e: React.PointerEvent): Point => {
    const box = frame.current!.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const release = (e: React.PointerEvent, cancelled = false) => {
    const held = drag.current;
    if (!held || held.id !== e.pointerId) return;
    drag.current = null;
    const w = frame.current!.clientWidth;
    if (!cancelled && (!held.moved || point(e).x < w * 0.55)) go(1);
    else glide(rest(), 320, 0);
  };

  const button = cn(
    "grid size-9 place-items-center rounded-control border border-border bg-surface text-foreground transition-colors hover:bg-surface-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-40",
    focus,
  );

  return (
    <section aria-label={label} className="flex w-full flex-col gap-4">
      <div
        ref={frame}
        className={cn("relative isolate h-[420px] w-full overflow-hidden rounded-ui border border-border bg-background shadow-ui", className)}
        style={{ "--peel-paper": "color-mix(in oklab, var(--surface-2), var(--background))" } as React.CSSProperties}
      >
        {[top + 1, top].map((i) => {
          const page = pages[i];
          if (!page) return null;
          const under = i !== top;
          return (
            <div
              key={page.id}
              ref={under ? undefined : sheet}
              inert={under || !!turn}
              className="absolute inset-0 overflow-hidden bg-background"
              style={{ zIndex: under ? 0 : 2, clipPath: under ? "none" : undefined }}
            >
              {page.content}
            </div>
          );
        })}
        <div ref={shade} aria-hidden className="pointer-events-none absolute inset-0 z-1 opacity-0" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-3 drop-shadow-[-3px_-2px_8px_rgb(0_0_0/0.28)]">
          <div ref={flap} className="absolute inset-0 [clip-path:polygon(0_0,0_0,0_0)]" />
        </div>
        {!last && !turn && (
          <div
            aria-hidden
            className="absolute right-0 bottom-0 z-4 size-20 cursor-grab touch-none active:cursor-grabbing"
            onPointerEnter={() => !drag.current && glide(rest(LIFT), 260, 0)}
            onPointerLeave={() => !drag.current && glide(rest(), 260, 0)}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              cancelAnimationFrame(raf.current);
              drag.current = { id: e.pointerId, startX: e.clientX, moved: false };
            }}
            onPointerMove={(e) => {
              const held = drag.current;
              if (!held || held.id !== e.pointerId) return;
              held.moved ||= Math.abs(e.clientX - held.startX) > 6;
              if (held.moved) fold(point(e));
            }}
            onPointerUp={release}
            onPointerCancel={(e) => release(e, true)}
          />
        )}
      </div>
      <div className="flex items-center justify-center gap-4">
        <button type="button" aria-label="Previous page" aria-disabled={index === 0} onClick={() => go(-1)} className={button}>
          <ArrowLeft aria-hidden className="size-4" />
        </button>
        <p aria-live="polite" className="min-w-20 text-center text-sm text-muted tabular-nums">
          Page {index + 1} of {pages.length}
        </p>
        <button type="button" aria-label="Next page" aria-disabled={index === pages.length - 1} onClick={() => go(1)} className={button}>
          <ArrowRight aria-hidden className="size-4" />
        </button>
      </div>
    </section>
  );
}
