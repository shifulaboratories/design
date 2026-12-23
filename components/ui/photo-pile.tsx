"use client";
/**
 * PhotoPile: instant photos scattered on a table. Pick one up, throw it, and it slides, spins and bumps off the edges. Turn it over to read the back.
 *
 * Use when: a team page, event recap, about section or invitation should feel personal and playful.
 *
 * Usage:
 * ```tsx
 * <PhotoPile
 *   label="Offsite 2026"
 *   photos={[
 *     { src: "/offsite/01.jpg", alt: "The team on a dune at sunset", caption: "Day one", note: "Ana got us lost. Worth it." },
 *     { src: "/offsite/02.jpg", alt: "Moonrise over the bay", caption: "Night swim" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop, damp, useReducedMotion } from "@/lib/motion";

export type PilePhoto = {
  src: string;
  alt: string;
  /** Written on the white border. */
  caption?: string;
  /** Written on the back. Photos without one don't turn over. */
  note?: string;
};

export type PhotoPileProps = {
  /** Name of the pile for screen readers. */
  label: string;
  photos: PilePhoto[];
  /** Width of a photo, in pixels. */
  size?: number;
  className?: string;
};

type Body = { x: number; y: number; angle: number; vx: number; vy: number; spin: number; lift: number; leanX: number; leanY: number; z: number };
type Spot = { x: number; y: number; angle: number };

/** A repeatable scatter: round `n` gives a new layout, the same for everyone. */
function scatter(i: number, count: number, round: number): Spot {
  const noise = (k: number) => {
    const v = Math.sin((i + 1) * 127.1 + (round + 1) * 311.7 + k * 74.7) * 43758.5453;
    return v - Math.floor(v) - 0.5;
  };
  // Spread by the golden angle so the pile has no holes, then nudge each one.
  const turn = i * 2.39996 + round * 1.7;
  const out = Math.sqrt((i + 0.35) / count);
  return { x: clamp(Math.cos(turn) * out * 0.92 + noise(1) * 0.22, -1, 1), y: clamp(Math.sin(turn) * out * 0.92 + noise(2) * 0.22, -1, 1), angle: noise(3) * 34 };
}

export function PhotoPile({ label, photos, size = 210, className }: PhotoPileProps) {
  const table = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [round, setRound] = React.useState(0);
  const [turned, setTurned] = React.useState<number | null>(null);
  const bodies = React.useRef<Body[]>([]);
  const count = photos.length;

  React.useEffect(() => {
    const el = table.current;
    if (!el) return;
    const cards = [...el.querySelectorAll<HTMLElement>("[data-photo]")];
    const tall = size * 1.2;
    const reach = () => ({ x: Math.max(0, (el.clientWidth - size) / 2 - 8), y: Math.max(0, (el.clientHeight - tall) / 2 - 8) });
    const spots = cards.map((_, i) => scatter(i, count, round));
    let top = count;
    let clock = 0;
    /** Photos being dealt out glide to their spot, one after the other. */
    let dealing: (Spot | null)[] = spots.map(() => null);
    let held: { id: number; body: Body; pointer: number; x: number; y: number; at: number; gx: number; gy: number; moved: number } | null = null;

    const area = reach();
    if (bodies.current.length !== count || reduced) {
      bodies.current = spots.map((s, i) => ({ x: s.x * area.x, y: s.y * area.y, angle: s.angle, vx: 0, vy: 0, spin: 0, lift: 0, leanX: 0, leanY: 0, z: i + 1 }));
    } else dealing = spots.map((s) => ({ x: s.x * area.x, y: s.y * area.y, angle: s.angle }));
    const all = bodies.current;

    const paint = () => {
      all.forEach((b, i) => {
        const card = cards[i];
        card.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, ${(b.lift * 90).toFixed(1)}px) rotateX(${b.leanX.toFixed(2)}deg) rotateY(${b.leanY.toFixed(2)}deg) rotate(${b.angle.toFixed(2)}deg)`;
        card.style.zIndex = String(b.z);
        card.style.setProperty("--lift", b.lift.toFixed(3));
      });
    };

    const loop = createLoop((dt) => {
      clock += dt;
      const edge = reach();
      let busy = !!held;
      all.forEach((b, i) => {
        const mine = held?.body === b;
        const to = dealing[i];
        if (to) {
          // Gather to the middle first, then deal.
          const wait = 0.35 + i * 0.045;
          const goal = clock < wait ? { x: 0, y: 0, angle: (i % 5) * 2 - 4 } : to;
          const speed = clock < wait ? 11 : 8;
          b.x = damp(b.x, goal.x, speed, dt);
          b.y = damp(b.y, goal.y, speed, dt);
          b.angle = damp(b.angle, goal.angle, speed, dt);
          b.lift = damp(b.lift, clock < wait ? 0.25 : Math.min(1, Math.hypot(goal.x - b.x, goal.y - b.y) / 220), 10, dt);
          if (clock > wait && Math.hypot(goal.x - b.x, goal.y - b.y) < 0.5) dealing[i] = null;
          busy = true;
          return;
        }
        if (!mine) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.angle += b.spin * dt;
          // Paper on wood: drag while it is fast, then friction brings it to a stop.
          const speed = Math.hypot(b.vx, b.vy);
          const slow = Math.max(0, speed - (speed * 2.1 + 190) * dt) / (speed || 1);
          b.vx *= slow;
          b.vy *= slow;
          b.spin = Math.sign(b.spin) * Math.max(0, Math.abs(b.spin) - (Math.abs(b.spin) * 2.1 + 40) * dt);
          for (const [p, v, limit] of [["x", "vx", edge.x], ["y", "vy", edge.y]] as const)
            if (Math.abs(b[p]) > limit) {
              // Off the edge of the table: bounce back, and the knock turns it.
              const side = Math.sign(b[p]);
              b[p] = side * limit;
              if (b[v] * side > 0) {
                b.spin += (p === "x" ? b.vy : -b.vx) * side * 0.12;
                b[v] *= -0.5;
              }
            }
        }
        const lift = mine ? 1 : 0;
        b.lift = damp(b.lift, lift, mine ? 14 : 9, dt);
        b.leanX = damp(b.leanX, mine ? clamp(-b.vy * 0.016, -26, 26) : 0, 10, dt);
        b.leanY = damp(b.leanY, mine ? clamp(b.vx * 0.016, -26, 26) : 0, 10, dt);
        if (mine) {
          // The hand slows between moves, so the lean settles while it holds still.
          b.vx *= Math.exp(-dt * 9);
          b.vy *= Math.exp(-dt * 9);
        }
        if (Math.hypot(b.vx, b.vy) > 1 || Math.abs(b.spin) > 0.5 || b.lift > 0.002 || Math.abs(b.leanX) + Math.abs(b.leanY) > 0.05) busy = true;
      });
      paint();
      return busy;
    });
    paint();
    if (dealing.some(Boolean)) loop.start();

    const raise = (i: number) => {
      const b = all[i];
      if (b.z !== top) b.z = ++top;
      return b;
    };
    const down = (e: PointerEvent) => {
      const card = (e.target as Element).closest<HTMLElement>("[data-photo]");
      if (!card || e.button !== 0) return;
      const i = cards.indexOf(card);
      const body = raise(i);
      const box = el.getBoundingClientRect();
      const x = e.clientX - box.left - box.width / 2;
      const y = e.clientY - box.top - box.height / 2;
      dealing[i] = null;
      held = { id: i, body, pointer: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, gx: x - body.x, gy: y - body.y, moved: 0 };
      body.vx = body.vy = body.spin = 0;
      if (reduced) paint();
      else loop.start();
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.pointer) return;
      const dx = e.clientX - held.x;
      const dy = e.clientY - held.y;
      const dt = Math.max((e.timeStamp - held.at) / 1000, 1 / 240);
      const { body: b } = held;
      held.moved += Math.hypot(dx, dy);
      if (held.moved > 5 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      b.x += dx;
      b.y += dy;
      b.vx += (dx / dt - b.vx) * 0.4;
      b.vy += (dy / dt - b.vy) * 0.4;
      if (!reduced) {
        // Holding it by a corner lets it swing round as it is pulled.
        const swing = ((held.gx * dy - held.gy * dx) / (size * size)) * 40;
        b.angle += clamp(swing, -8, 8);
        b.spin += (clamp(swing / dt, -420, 420) - b.spin) * 0.35;
        const a = (clamp(swing, -8, 8) * Math.PI) / 180;
        const gx = held.gx * Math.cos(a) - held.gy * Math.sin(a);
        const gy = held.gx * Math.sin(a) + held.gy * Math.cos(a);
        b.x += held.gx - gx;
        b.y += held.gy - gy;
        held.gx = gx;
        held.gy = gy;
      } else {
        const edge = reach();
        Object.assign(b, { x: clamp(b.x, -edge.x, edge.x), y: clamp(b.y, -edge.y, edge.y), vx: 0, vy: 0 });
        paint();
      }
      Object.assign(held, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    };
    const up = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.pointer) return;
      const { body, moved, at } = held;
      if (reduced || moved < 5 || e.timeStamp - at > 90) Object.assign(body, { vx: 0, vy: 0, spin: 0 });
      // A drag isn't a click: don't turn the photo over.
      if (moved >= 5) {
        const stop = (c: Event) => {
          c.stopPropagation();
          c.preventDefault();
        };
        el.addEventListener("click", stop, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0);
      }
      held = null;
      if (!reduced) loop.start();
    };
    const key = (e: KeyboardEvent) => {
      const card = (e.target as Element).closest<HTMLElement>("[data-photo]");
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!card || !step || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      const b = raise(cards.indexOf(card));
      const edge = reach();
      if (reduced) {
        b.x = clamp(b.x + step[0] * 40, -edge.x, edge.x);
        b.y = clamp(b.y + step[1] * 40, -edge.y, edge.y);
        paint();
      } else {
        b.vx = step[0] * 420;
        b.vy = step[1] * 420;
        loop.start();
      }
    };
    const focus = (e: FocusEvent) => {
      const card = (e.target as Element).closest<HTMLElement>("[data-photo]");
      if (!card || !(e.target as Element).matches(":focus-visible")) return;
      raise(cards.indexOf(card));
      paint();
    };
    // Keep every photo on the table when it changes size.
    const sized = new ResizeObserver(() => {
      if (dealing.some(Boolean)) return;
      const edge = reach();
      for (const b of all) Object.assign(b, { x: clamp(b.x, -edge.x, edge.x), y: clamp(b.y, -edge.y, edge.y) });
      paint();
    });
    sized.observe(el);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("keydown", key);
    el.addEventListener("focusin", focus);
    return () => {
      loop.stop();
      sized.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("keydown", key);
      el.removeEventListener("focusin", focus);
    };
  }, [count, round, size, reduced]);

  return (
    <section aria-label={label} className={cn("relative h-[36rem] w-full overflow-clip bg-surface-2", className)}>
      <div ref={table} className="absolute inset-x-0 top-0 bottom-14 perspective-[1200px] select-none">
        {photos.map((photo, i) => {
          const start = scatter(i, count, 0);
          const front = (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.src} alt={photo.alt} draggable={false} className="aspect-square w-full rounded-[2px] bg-black/10 object-cover" />
              <span className="mt-2 block truncate text-center font-medium">{photo.caption}</span>
            </>
          );
          const paper = "absolute inset-0 rounded-[4px] bg-[linear-gradient(135deg,white,rgb(244_242_238))] p-[5.5%] text-sm text-neutral-800 backface-hidden";
          return (
            <div
              key={photo.src + i}
              data-photo=""
              // The first layout, roughly, until the table is measured.
              style={{ width: size, height: size * 1.2, marginLeft: -size / 2, marginTop: size * -0.6, transform: `translate(${(start.x * 50).toFixed(1)}%, ${(start.y * 40).toFixed(1)}%) rotate(${start.angle.toFixed(1)}deg)` }}
              className="absolute top-1/2 left-1/2 cursor-grab touch-none transform-3d will-change-transform active:cursor-grabbing"
            >
              {/* The shadow spreads and drifts away as the photo is lifted. */}
              <div
                aria-hidden
                className="absolute inset-0 rounded-[4px] bg-black opacity-[calc(0.34-var(--lift,0)*0.16)] blur-[calc(5px+var(--lift,0)*18px)] [transform:translate3d(0,calc(4px+var(--lift,0)*46px),calc(var(--lift,0)*-80px))]"
              />
              {photo.note ? (
                <button
                  type="button"
                  aria-pressed={turned === i}
                  onClick={() => setTurned(turned === i ? null : i)}
                  className={cn(
                    "absolute inset-0 cursor-[inherit] rounded-[4px] text-left transition-transform duration-500 ease-[cubic-bezier(.3,1.4,.5,1)] transform-3d focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent motion-reduce:transition-none",
                    turned === i && "rotate-y-180",
                  )}
                >
                  <span aria-hidden={turned === i} className={paper}>{front}</span>
                  <span className="sr-only">Turn over</span>
                  <span aria-hidden={turned !== i} className={cn(paper, "grid rotate-y-180 place-items-center p-6 text-center text-base leading-relaxed italic")}>{photo.note}</span>
                </button>
              ) : (
                <div className={paper}>{front}</div>
              )}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => {
          setTurned(null);
          setRound(round + 1);
        }}
        className="absolute bottom-4 left-1/2 z-10 h-10 -translate-x-1/2 cursor-pointer rounded-control border border-border bg-surface px-4 text-sm font-medium text-foreground shadow-ui transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
      >
        Shuffle
      </button>
    </section>
  );
}
