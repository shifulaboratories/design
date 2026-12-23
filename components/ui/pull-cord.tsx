"use client";
/**
 * PullCord: a hanging lamp with a cord to pull. Tug it and the light flickers on over whatever you put
 * underneath, while the cord whips back and the lamp swings.
 *
 * Use when: one on or off setting is the star of the section, like open or closed, live or draft, or focus mode.
 *
 * Usage:
 * ```tsx
 * <PullCord label="Open for new work" onCheckedChange={setOpen}>
 *   {(on) => (on ? "Come on in" : "Closed for today")}
 * </PullCord>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

/** The drawing is 480 wide with the lamp hung from the top middle. */
const WIDE = 480;
const TALL = 400;
const LAMP = 118;
/** Where the cord leaves the lamp, measured from the ceiling hook, and its links. */
const HOLE = { x: 40, y: LAMP - 6 };
const LINKS = 11;
const LINK = 7.4;
const LENGTH = LINKS * LINK;
/** How far to pull before it clicks. */
const CLICK = 24;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type PullCordProps = {
  /** What the light stands for. Read out as the name of the switch. */
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** What stands under the lamp. Pass a function to say something different when it is off. */
  children?: React.ReactNode | ((on: boolean) => React.ReactNode);
  /** Field name, to send "on" with a form like a checkbox does. */
  name?: string;
  disabled?: boolean;
  className?: string;
};

export function PullCord({ label, checked, defaultChecked = false, onCheckedChange, children, name, disabled, className }: PullCordProps) {
  const uid = React.useId();
  const [inner, setInner] = React.useState(defaultChecked);
  const on = checked ?? inner;

  const lamp = React.useRef<SVGGElement>(null);
  const beam = React.useRef<HTMLDivElement>(null);
  const light = React.useRef<HTMLDivElement>(null);
  const cord = React.useRef<SVGPathElement>(null);
  const knob = React.useRef<HTMLButtonElement>(null);

  const lean = React.useRef(0);
  const rope = React.useRef<{ wake: () => void; grab: (x: number, y: number) => void; drop: () => void; tug: () => void } | null>(null);
  const swing = useSpring(
    { turn: 0 },
    ({ turn }) => {
      lean.current = turn;
      lamp.current?.setAttribute("transform", `rotate(${turn.toFixed(3)})`);
      if (beam.current) beam.current.style.transform = `rotate(${turn.toFixed(3)}deg)`;
      rope.current?.wake();
    },
    { stiffness: 34, damping: 1.9 },
  );

  const flip = () => {
    const next = !on;
    navigator.vibrate?.(12);
    setInner(next);
    onCheckedChange?.(next);
    // A cold bulb stutters before it catches.
    if (next && !calm()) light.current?.animate([{ opacity: 0 }, { opacity: 0.85 }, { opacity: 0.15 }, { opacity: 0.95 }, { opacity: 0.55 }, { opacity: 1 }], { duration: 420, easing: "steps(6, end)" });
  };
  const flipRef = React.useRef(flip);
  React.useEffect(() => {
    flipRef.current = flip;
  });

  React.useEffect(() => {
    const n = LINKS + 1;
    const p = Array.from({ length: n }, (_, i) => ({ x: HOLE.x, y: HOLE.y + i * LINK, px: HOLE.x, py: HOLE.y + i * LINK }));
    let hand: { x: number; y: number } | null = null;
    let spare = 0;

    const hook = () => {
      const a = (lean.current * Math.PI) / 180;
      return { x: HOLE.x * Math.cos(a) - HOLE.y * Math.sin(a), y: HOLE.x * Math.sin(a) + HOLE.y * Math.cos(a) };
    };
    const draw = () => {
      let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
      for (let i = 1; i < n - 1; i++) d += `Q${p[i].x.toFixed(1)} ${p[i].y.toFixed(1)} ${((p[i].x + p[i + 1].x) / 2).toFixed(1)} ${((p[i].y + p[i + 1].y) / 2).toFixed(1)}`;
      const end = p[n - 1];
      cord.current?.setAttribute("d", `${d}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
      const tilt = Math.atan2(p[n - 3].x - end.x, end.y - p[n - 3].y);
      if (knob.current) knob.current.style.transform = `translate(${end.x.toFixed(1)}px, ${end.y.toFixed(1)}px) rotate(${tilt.toFixed(3)}rad)`;
    };

    const loop = createLoop((dt) => {
      let moving = 0;
      const top = hook();
      spare = Math.min(spare + dt, 0.05);
      for (; spare >= 1 / 240; spare -= 1 / 240) {
        for (let i = 1; i < n; i++) {
          const q = p[i];
          // The air slows it, and a snapped cord never moves faster than a real one would.
          const pace = Math.min(0.988, 1.5 / (Math.hypot(q.x - q.px, q.y - q.py) || 1));
          const [vx, vy] = [(q.x - q.px) * pace, (q.y - q.py) * pace];
          q.px = q.x;
          q.py = q.y;
          q.x += vx;
          // The knob at the end is heavy, which keeps the cord straight.
          q.y += vy + 2400 / 240 / 240;
          moving = Math.max(moving, Math.abs(vx) + Math.abs(vy));
        }
        for (let pass = 0; pass < 14; pass++) {
          Object.assign(p[0], top);
          if (hand) Object.assign(p[n - 1], hand);
          for (let i = 0; i < n - 1; i++) {
            const [a, b] = [p[i], p[i + 1]];
            const [dx, dy] = [b.x - a.x, b.y - a.y];
            const far = Math.hypot(dx, dy) || 1;
            // Slack is free, stretch isn't. The last link's weight counts for more.
            const off = ((far - LINK) / far) * (hand ? 0.5 : 0.92);
            const share = i === n - 2 && !hand ? 0.82 : 0.5;
            a.x += dx * off * share;
            a.y += dy * off * share;
            b.x -= dx * off * (1 - share);
            b.y -= dy * off * (1 - share);
          }
          Object.assign(p[0], top);
        }
      }
      draw();
      const settled = Math.hypot(p[n - 1].x - top.x, p[n - 1].y - top.y - LENGTH) < 1.2;
      return !!hand || moving > 0.012 || !settled;
    });

    const straighten = () => {
      const top = hook();
      p.forEach((q, i) => Object.assign(q, { x: top.x, y: top.y + i * LINK, px: top.x, py: top.y + i * LINK }));
      draw();
    };
    let timer = 0;
    rope.current = {
      wake: () => (calm() ? straighten() : loop.start()),
      grab(x, y) {
        const top = hook();
        // It gives a little when pulled hard, then holds.
        const [dx, dy] = [x - top.x, y - top.y];
        const far = Math.hypot(dx, dy) || 1;
        const most = far > LENGTH ? LENGTH + 46 * Math.tanh((far - LENGTH) / 46) : far;
        hand = { x: top.x + (dx / far) * most, y: top.y + (dy / far) * most };
        swing.to({ turn: clamp((-dx / 60) * clamp((far - LENGTH) / 30), -7, 7) });
        if (calm()) {
          Object.assign(p[n - 1], hand);
          p.forEach((q, i) => Object.assign(q, { x: top.x + ((hand!.x - top.x) * i) / LINKS, y: top.y + ((hand!.y - top.y) * i) / LINKS }));
          draw();
        } else loop.start();
      },
      drop() {
        hand = null;
        swing.to({ turn: 0 });
        if (calm()) straighten();
        else loop.start();
      },
      tug() {
        if (calm()) return flipRef.current();
        const top = hook();
        hand = { x: top.x + 7, y: top.y + LENGTH + CLICK };
        loop.start();
        swing.kick({ turn: -16 });
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          flipRef.current();
          hand = null;
        }, 110);
      },
    };
    straighten();
    return () => {
      loop.stop();
      clearTimeout(timer);
    };
  }, [swing]);

  /** Where the pointer grabbed the knob, and whether this pull has already clicked. */
  const drag = React.useRef<{ id: number; x: number; y: number; moved: boolean; clicked: boolean } | null>(null);
  const settled = React.useRef(false);
  const release = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    settled.current = drag.current.moved;
    drag.current = null;
    if (settled.current) rope.current?.drop();
  };

  return (
    <div
      data-on={on || undefined}
      className={cn("group/lamp relative isolate flex min-h-104 w-full flex-col justify-end overflow-hidden rounded-ui bg-[#16151a] text-white", className)}
    >
      {/* The room, dark and lit. Light is two layers that fade in, so switching costs nothing. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_50%_100%,#2a2832,transparent_70%)]" />
      <div aria-hidden className={cn("absolute inset-0 -z-10 transition-opacity duration-200 motion-reduce:transition-none", on ? "opacity-100" : "opacity-0")}>
        <div ref={light} className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(75%_60%_at_50%_30%,rgb(255_190_110/0.3),transparent_75%)]" />
          <div ref={beam} className="absolute inset-0" style={{ transformOrigin: "50% 0" }}>
            {/* The cone of light, softer towards its sides. */}
            <div
              className="absolute left-1/2 h-[135%] w-[1100px] -translate-x-1/2 bg-[conic-gradient(from_180deg_at_50%_0%,rgb(255_214_150/0.34),rgb(255_206_140/0.27)_24deg,rgb(255_196_120/0)_47deg,transparent_313deg,rgb(255_206_140/0.27)_336deg,rgb(255_214_150/0.34))]"
              style={{ top: LAMP - 62, maskImage: "linear-gradient(transparent 58px, #000 66px, rgb(0 0 0 / 0.75) 45%, transparent 96%)" }}
            />
            <div className="absolute left-1/2 size-56 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgb(255_228_180/0.75),rgb(255_190_110/0.22)_35%,transparent_68%)]" style={{ top: LAMP - 104 }} />
          </div>
          <div className="absolute inset-x-0 -bottom-16 mx-auto h-44 max-w-md bg-[radial-gradient(50%_50%_at_50%_50%,rgb(255_205_140/0.4),transparent)]" />
        </div>
      </div>

      <svg aria-hidden viewBox={`${-WIDE / 2} 0 ${WIDE} ${TALL}`} className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 overflow-visible" width={WIDE} height={TALL}>
        <defs>
          <linearGradient id={`${uid}-shade`} x1="0" x2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.55" />
            <stop offset="0.28" stopColor="#fff" stopOpacity="0.38" />
            <stop offset="0.42" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.6" />
          </linearGradient>
          <radialGradient id={`${uid}-bulb`}>
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.55" stopColor="#fff3d6" />
            <stop offset="1" stopColor="#ffc46b" />
          </radialGradient>
        </defs>
        <path ref={cord} d={`M${HOLE.x} ${HOLE.y}V${HOLE.y + LENGTH}`} fill="none" stroke="#d9d2c4" strokeWidth="1.8" strokeLinecap="round" />
        <g ref={lamp}>
          <path d="M0 -10V40" stroke="#0b0a0d" strokeWidth="3" />
          <rect x="-9" y="36" width="18" height="16" rx="4" fill="#3b3943" />
          <rect x="-9" y="36" width="6" height="16" rx="3" fill="#6c6975" />
          {/* Inside of the shade, seen past its rim. */}
          <ellipse cx="0" cy={LAMP - 8} rx="66" ry="11" className={cn("transition-[fill] duration-200 motion-reduce:transition-none", on ? "fill-[#ffe2ad]" : "fill-[#2b2933]")} />
          <circle cx="0" cy={LAMP - 5} r="14" fill={on ? `url(#${uid}-bulb)` : "#8f8c98"} />
          <path d={`M-13 50H13C40 56 64 80 66 ${LAMP - 8}A66 11 0 0 0 -66 ${LAMP - 8}C-64 80 -40 56 -13 50Z`} className="fill-accent" />
          <path d={`M-13 50H13C40 56 64 80 66 ${LAMP - 8}A66 11 0 0 0 -66 ${LAMP - 8}C-64 80 -40 56 -13 50Z`} fill={`url(#${uid}-shade)`} />
          <path d={`M-66 ${LAMP - 8}A66 11 0 0 1 66 ${LAMP - 8}`} fill="none" stroke="#fff" strokeOpacity={on ? 0.75 : 0.25} strokeWidth="1.4" />
        </g>
      </svg>

      {children !== undefined && (
        <div className={cn("relative px-6 pt-64 pb-8 text-center transition-[opacity] duration-300 motion-reduce:transition-none", !on && "opacity-75")}>
          {typeof children === "function" ? children(on) : children}
        </div>
      )}

      {/* A point that sits on the ceiling hook. The button rides on the end of the cord. */}
      <div className="absolute top-0 left-1/2">
        <button
          ref={knob}
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={label}
          disabled={disabled}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            settled.current = false;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, clicked: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const held = drag.current;
            if (held?.id !== e.pointerId) return;
            const [dx, dy] = [e.clientX - held.x, e.clientY - held.y];
            if (!held.moved && Math.hypot(dx, dy) < 5) return;
            held.moved = true;
            rope.current?.grab(HOLE.x + dx, HOLE.y + LENGTH + dy);
            if (!held.clicked && Math.hypot(dx, LENGTH + dy) > LENGTH + CLICK) {
              held.clicked = true;
              flip();
            }
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onClick={() => {
            if (settled.current) settled.current = false;
            else rope.current?.tug();
          }}
          className="absolute -top-5 -left-6 grid h-16 w-12 origin-[50%_20px] cursor-grab touch-none justify-items-center rounded-control pt-4 select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed"
          style={{ transform: `translate(${HOLE.x}px, ${HOLE.y + LENGTH}px)` }}
        >
          {/* A turned wooden acorn on the end of the cord. */}
          <span aria-hidden className="block h-7 w-4 rounded-[45%_45%_50%_50%/28%_28%_72%_72%] bg-[linear-gradient(100deg,#7d4a22,#f0b26d_34%,#b8733a_55%,#5a3114)] shadow-[0_6px_10px_-2px_rgb(0_0_0/0.6),inset_0_5px_0_-1px_rgb(70_36_12/0.55)]" />
        </button>
      </div>
      {name && on && <input type="hidden" name={name} value="on" disabled={disabled} />}
    </div>
  );
}
