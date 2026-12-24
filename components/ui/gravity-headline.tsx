"use client";
/**
 * GravityHeadline: a headline whose letters drop, bounce, pile up and can be picked up and thrown.
 *
 * Use when: a playful brand wants its first screen to reward touching it, or a 404 page needs a joke.
 *
 * Usage:
 * ```tsx
 * <GravityHeadline text={"Rules are\nmeant to bend"}>
 *   <p>Pick up a letter and throw it.</p>
 * </GravityHeadline>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, useFrame, useInView, useReducedMotion } from "@/lib/motion";

export type GravityHeadlineProps = {
  /** Up to about 40 letters. A line break starts a new line. */
  text: string;
  as?: "h1" | "h2" | "h3";
  /** Seconds on screen before the letters fall. Set to null to wait for the button. */
  dropAfter?: number | null;
  /** 1 is Earth-like. 0.2 feels like the moon. */
  gravity?: number;
  /** How much letters bounce, from 0 to 0.8. */
  bounce?: number;
  /** Extra content under the headline. Letters fall in front of it. */
  children?: React.ReactNode;
  className?: string;
};

type Body = {
  el: HTMLElement;
  /** Centre where the letter started, and now. */
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  spin: number;
  /** Half width and half height of the ink. */
  hw: number;
  hh: number;
  invMass: number;
  invInertia: number;
  /** Seconds until it lets go of the headline. */
  wait: number;
};
type Contact = { a: Body; b: Body | null; x: number; y: number; nx: number; ny: number; depth: number; target: number; push: number; slide: number };
type Point = [number, number];

const corners = (b: Body): Point[] => {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => [
    b.x + i * b.hw * c - j * b.hh * s,
    b.y + i * b.hw * s + j * b.hh * c,
  ]);
};

/** Contact points between two tilted boxes, pushing `a` away from `b`. */
function collide(a: Body, b: Body, out: Contact[]) {
  const reach = Math.hypot(a.hw, a.hh) + Math.hypot(b.hw, b.hh);
  if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 > reach * reach) return;
  const pa = corners(a), pb = corners(b);
  // Find the side that overlaps least: that is the one they are touching with.
  let best = { depth: Infinity, nx: 0, ny: 0, fromA: true };
  for (const [owner, other, fromA] of [[pa, pb, true], [pb, pa, false]] as const) {
    for (let i = 0; i < 4; i++) {
      const [x1, y1] = owner[i], [x2, y2] = owner[(i + 1) % 4];
      const length = Math.hypot(x2 - x1, y2 - y1) || 1;
      const nx = (y2 - y1) / length, ny = -(x2 - x1) / length;
      let deepest = Infinity;
      for (const [x, y] of other) deepest = Math.min(deepest, (x - x1) * nx + (y - y1) * ny);
      if (deepest >= 0) return;
      if (-deepest < best.depth - 0.01) best = { depth: -deepest, nx, ny, fromA };
    }
  }
  const { nx, ny, fromA } = best;
  const [owner, other] = fromA ? [pa, pb] : [pb, pa];
  // The other box's most opposed side, cut to the width of the touching side.
  let side = 0, most = Infinity;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = other[i], [x2, y2] = other[(i + 1) % 4];
    const facing = ((y2 - y1) * nx - (x2 - x1) * ny) / (Math.hypot(x2 - x1, y2 - y1) || 1);
    if (facing < most) [most, side] = [facing, i];
  }
  let from = other[side], to = other[(side + 1) % 4];
  const tx = -ny, ty = nx;
  const along = owner.map(([x, y]) => x * tx + y * ty);
  const low = Math.min(...along), high = Math.max(...along);
  const cut = (p: Point, q: Point): Point => {
    const s = p[0] * tx + p[1] * ty, e = q[0] * tx + q[1] * ty;
    const t = Math.abs(e - s) < 1e-6 ? 0 : clamp((clamp(s, low, high) - s) / (e - s));
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  };
  [from, to] = [cut(from, to), cut(to, from)];
  const face = Math.max(...owner.map(([x, y]) => x * nx + y * ny));
  for (const [x, y] of [from, to]) {
    const depth = face - (x * nx + y * ny);
    if (depth > 0) out.push({ a, b, x, y, nx: fromA ? -nx : nx, ny: fromA ? -ny : ny, depth, target: 0, push: 0, slide: 0 });
  }
}

/** Speed of `a` relative to `b` at a contact, along a direction. */
const speedAt = ({ a, b, x, y }: Contact, nx: number, ny: number) => {
  let vx = a.vx - a.spin * (y - a.y), vy = a.vy + a.spin * (x - a.x);
  if (b) {
    vx -= b.vx - b.spin * (y - b.y);
    vy -= b.vy + b.spin * (x - b.x);
  }
  return vx * nx + vy * ny;
};
const give = ({ a, b, x, y }: Contact, nx: number, ny: number, amount: number) => {
  a.vx += nx * amount * a.invMass;
  a.vy += ny * amount * a.invMass;
  a.spin += ((x - a.x) * ny - (y - a.y) * nx) * amount * a.invInertia;
  if (!b) return;
  b.vx -= nx * amount * b.invMass;
  b.vy -= ny * amount * b.invMass;
  b.spin -= ((x - b.x) * ny - (y - b.y) * nx) * amount * b.invInertia;
};
const resistance = ({ a, b, x, y }: Contact, nx: number, ny: number) => {
  const ra = (x - a.x) * ny - (y - a.y) * nx;
  let sum = a.invMass + ra * ra * a.invInertia;
  if (b) sum += b.invMass + ((x - b.x) * ny - (y - b.y) * nx) ** 2 * b.invInertia;
  return sum || 1;
};

function simulate(bodies: Body[], width: number, height: number, pull: number, bounce: number, dt: number) {
  for (const b of bodies) b.wait -= dt;
  const free = bodies.filter((b) => b.wait <= 0);
  const contacts: Contact[] = [];
  for (const b of free) {
    b.vy += pull * dt;
    for (const [x, y] of corners(b)) {
      const wall = { a: b, b: null, x, y, target: 0, push: 0, slide: 0 };
      if (y > height) contacts.push({ ...wall, nx: 0, ny: -1, depth: y - height });
      if (x < 0) contacts.push({ ...wall, nx: 1, ny: 0, depth: -x });
      if (x > width) contacts.push({ ...wall, nx: -1, ny: 0, depth: x - width });
    }
  }
  for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) collide(free[i], free[j], contacts);
  for (const c of contacts) {
    const closing = speedAt(c, c.nx, c.ny);
    c.target = (closing < -90 ? -closing * bounce : 0) + Math.min(260, (Math.max(0, c.depth - 0.6) * 0.18) / dt);
  }
  for (let round = 0; round < 10; round++) {
    for (const c of contacts) {
      const { nx, ny } = c;
      const push = Math.max(0, c.push + (c.target - speedAt(c, nx, ny)) / resistance(c, nx, ny));
      give(c, nx, ny, push - c.push);
      c.push = push;
      const grip = push * 0.5;
      const slide = clamp(c.slide - speedAt(c, -ny, nx) / resistance(c, -ny, nx), -grip, grip);
      give(c, -ny, nx, slide - c.slide);
      c.slide = slide;
    }
  }
  for (const b of free) {
    b.vx *= 1 - 0.12 * dt;
    b.spin = clamp(b.spin * (1 - 0.5 * dt), -14, 14);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.spin * dt;
  }
}

/** A held letter: where the pointer is, and which spot on the letter it holds. */
type Grab = { body: Body; id: number; x: number; y: number; dx: number; dy: number };

/** Pulls the held spot towards the pointer like a short, stiff spring. */
function pull({ body: b, x, y, dx, dy }: Grab, dt: number) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  b.vx = clamp((x - b.x - dx * c + dy * s) * 18, -2600, 2600);
  b.vy = clamp((y - b.y - dx * s - dy * c) * 18, -2600, 2600);
  b.spin *= 1 - 5 * dt;
}

/** Moves the letters on screen. True while any of them is still going. */
function paint(bodies: Body[]) {
  let moving = false;
  for (const b of bodies) {
    if (b.wait > 0 || Math.abs(b.vx) + Math.abs(b.vy) > 14 || Math.abs(b.spin) > 0.12) moving = true;
    b.el.style.transform = `translate(${(b.x - b.homeX).toFixed(1)}px, ${(b.y - b.homeY).toFixed(1)}px) rotate(${b.angle.toFixed(3)}rad)`;
  }
  return moving;
}

/** Physics steps per frame. More keeps the pile steadier. */
const STEPS = 3;

export function GravityHeadline({
  text,
  as: Heading = "h2",
  dropAfter = 0.9,
  gravity = 1,
  bounce = 0.36,
  children,
  className,
}: GravityHeadlineProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const letters = React.useRef<(HTMLSpanElement | null)[]>([]);
  const bodies = React.useRef<Body[]>([]);
  const grab = React.useRef<Grab | null>(null);
  const rest = React.useRef(0);
  const [fallen, setFallen] = React.useState(false);
  const [awake, setAwake] = React.useState(false);
  const seen = useInView(root, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();

  const drop = React.useCallback(() => {
    const box = root.current!.getBoundingClientRect();
    const pen = document.createElement("canvas").getContext("2d")!;
    bodies.current = letters.current.flatMap((el, i) => {
      if (!el) return [];
      for (const animation of el.getAnimations()) animation.cancel();
      // Collide with the ink rather than the line box, so letters touch each other and the floor.
      const style = getComputedStyle(el);
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const ink = pen.measureText(el.textContent ?? "");
      const at = el.getBoundingClientRect();
      const lineAscent = ink.fontBoundingBoxAscent, lineHeight = lineAscent + ink.fontBoundingBoxDescent;
      const baseline = at.top - box.top + (at.height - lineHeight) / 2 + lineAscent;
      const left = at.left - box.left - ink.actualBoundingBoxLeft;
      const right = at.left - box.left + ink.actualBoundingBoxRight;
      const top = baseline - ink.actualBoundingBoxAscent, bottom = baseline + ink.actualBoundingBoxDescent;
      const hw = Math.max(3, (right - left) / 2), hh = Math.max(3, (bottom - top) / 2);
      const mass = hw * hh;
      const x = (left + right) / 2, y = (top + bottom) / 2;
      el.style.transformOrigin = `${x - (at.left - box.left)}px ${y - (at.top - box.top)}px`;
      const luck = Math.sin(i * 91.7) * 0.5;
      return [{
        el, homeX: x, homeY: y, x, y, angle: 0, vx: luck * 60, vy: 0, spin: luck * 2.2, hw, hh,
        invMass: 1 / mass, invInertia: 3 / (mass * (hw * hw + hh * hh)), wait: ((i * 7) % 11) * 0.045,
      }];
    });
    rest.current = 0;
    setFallen(true);
    setAwake(true);
  }, []);

  const putBack = () => {
    setAwake(false);
    setFallen(false);
    bodies.current.forEach(({ el, x, y, homeX, homeY, angle }, i) => {
      el.style.transform = "";
      const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
      el.animate(
        [{ transform: `translate(${x - homeX}px, ${y - homeY}px) rotate(${turn}rad)` }, { transform: "none" }],
        { duration: 900, delay: i * 14, fill: "backwards", easing: "cubic-bezier(0.3, 1.45, 0.45, 1)" },
      );
    });
    bodies.current = [];
  };

  React.useEffect(() => {
    if (!seen || reduced || dropAfter === null) return;
    let live = true;
    const timer = setTimeout(() => document.fonts.ready.then(() => live && drop()), dropAfter * 1000);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [seen, reduced, dropAfter, drop]);

  // Someone turned reduced motion on: forget the fall. The letters' own class puts them back.
  React.useEffect(() => {
    if (!reduced) return;
    bodies.current = [];
  }, [reduced]);

  useFrame(
    root,
    (dt) => {
      const { clientWidth: width, clientHeight: height } = root.current!;
      const held = grab.current;
      for (let i = 0; i < STEPS; i++) {
        if (held) pull(held, dt / STEPS);
        simulate(bodies.current, width, height, 2300 * gravity, bounce, dt / STEPS);
      }
      const moving = paint(bodies.current) || !!held;
      rest.current = moving ? 0 : rest.current + dt;
      if (rest.current > 0.6) setAwake(false);
    },
    awake,
  );

  const local = (event: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const pick = (event: React.PointerEvent<HTMLElement>) => {
    const body = bodies.current.find((b) => b.el === event.target);
    if (!body || event.button !== 0) return;
    event.preventDefault();
    const at = local(event);
    const c = Math.cos(-body.angle), s = Math.sin(-body.angle);
    const x = at.x - body.x, y = at.y - body.y;
    grab.current = { body, id: event.pointerId, ...at, dx: x * c - y * s, dy: x * s + y * c };
    event.currentTarget.setPointerCapture(event.pointerId);
    rest.current = 0;
    setAwake(true);
  };
  const letGo = (event: React.PointerEvent) => {
    if (grab.current?.id === event.pointerId) grab.current = null;
  };

  let index = 0;
  return (
    <div ref={root} className={cn("@container relative isolate flex min-h-[34rem] w-full flex-col items-center gap-6 overflow-hidden px-5 pt-20 pb-6", className)}>
      <Heading
        onPointerDown={pick}
        onPointerMove={(event) => {
          if (grab.current?.id === event.pointerId) Object.assign(grab.current, local(event));
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        className="display z-10 text-center text-[clamp(2.75rem,10.5cqi,7.5rem)] select-none"
      >
        <span className="sr-only">{text.replaceAll("\n", " ")}</span>
        <span aria-hidden>
          {text.split("\n").map((line, l) => (
            <span key={l} className="block">
              {line.split(" ").map((word, w) => (
                <React.Fragment key={w}>
                  {w > 0 && " "}
                  <span className="inline-block whitespace-nowrap">
                    {[...word].map((letter) => {
                      const i = index++;
                      return (
                        <span
                          key={i}
                          ref={(el) => {
                            letters.current[i] = el;
                          }}
                          className={cn("inline-block motion-reduce:transform-none!", fallen && "cursor-grab touch-none will-change-transform active:cursor-grabbing")}
                        >
                          {letter}
                        </span>
                      );
                    })}
                  </span>
                </React.Fragment>
              ))}
            </span>
          ))}
        </span>
      </Heading>
      {children}
      <button
        type="button"
        onClick={fallen ? putBack : drop}
        className="absolute top-4 right-4 z-20 cursor-pointer rounded-control border border-border bg-background px-4 py-2 text-sm text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:hidden"
      >
        {fallen ? "Put it back" : "Let it fall"}
      </button>
    </div>
  );
}
