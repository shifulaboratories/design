"use client";
/**
 * MetalDial: a heavy, machined knob. It turns under your finger with a click for every step, spins on
 * when you flick it, and lights a ring of marks as it goes. The metal keeps its shine still while the
 * knurled edge turns, like the real thing.
 *
 * Use when: a number deserves the biggest control on the screen, like temperature, volume, a goal or a budget.
 *
 * Usage:
 * ```tsx
 * <MetalDial label="Bedroom" min={16} max={28} step={0.5} defaultValue={21} unit="°C" onValueChange={setTemp} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp, createLoop } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

/** The dial turns from -135 to 135 degrees. */
const SWEEP = 270;
const MARKS = 61;

export type MetalDialProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Small text after the number, like "°C" or "%". */
  unit?: string;
  /** Turns the number into the text in the middle. */
  format?: (value: number) => string;
  /** Field name, to send the value with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
};

export function MetalDial({
  label,
  value,
  defaultValue = 50,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  format = String,
  name,
  disabled,
  className,
}: MetalDialProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultValue);
  const current = clamp(value ?? inner, min, max);
  const range = max - min || 1;
  const angleOf = (v: number) => ((v - min) / range) * SWEEP;

  const root = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  /** The turn in degrees, before it snaps to a step, and how fast it is going. */
  const turn = React.useRef({ raw: angleOf(current), speed: 0, held: false, last: 0, at: 0 });

  const spring = useSpring(
    { angle: angleOf(current), leanX: 0, leanY: 0, press: 0 },
    (now) => {
      const style = root.current?.style;
      if (!style) return;
      style.setProperty("--angle", `${(now.angle - SWEEP / 2).toFixed(2)}deg`);
      style.setProperty("--lit", ((clamp(now.angle, 0, SWEEP) / SWEEP) * (MARKS - 1)).toFixed(2));
      style.setProperty("--lean", `rotateX(${now.leanX.toFixed(2)}deg) rotateY(${now.leanY.toFixed(2)}deg) scale(${(1 - now.press * 0.015).toFixed(4)})`);
    },
    { stiffness: 620, damping: 26, perValue: { leanX: { stiffness: 220, damping: 16 }, leanY: { stiffness: 220, damping: 16 } } },
  );

  const latest = React.useRef({ current, set: (() => {}) as (v: number) => void, angleOf });
  React.useEffect(() => {
    latest.current = {
      current,
      angleOf,
      set(next) {
        const digits = (String(step).split(".")[1] ?? "").length;
        const snapped = Number(clamp(min + Math.round((next - min) / step) * step, min, max).toFixed(digits));
        if (snapped === current) return;
        // Remember it now, so several moves within one frame don't repeat the click.
        latest.current.current = snapped;
        navigator.vibrate?.(3);
        setInner(snapped);
        onValueChange?.(snapped);
      },
    };
  });

  /** Moves to a raw turn: picks the step, and leans the knob a little past it so each click is felt. */
  const follow = React.useCallback(
    (raw: number) => {
      const t = turn.current;
      t.raw = clamp(raw, -8, SWEEP + 8);
      latest.current.set(min + (clamp(t.raw, 0, SWEEP) / SWEEP) * range);
      const snap = latest.current.angleOf(latest.current.current);
      spring.to({ angle: snap + clamp(t.raw - snap, -9, 9) * 0.55 });
    },
    [spring, min, range],
  );
  const settle = React.useCallback(() => {
    turn.current.raw = latest.current.angleOf(latest.current.current);
    spring.to({ angle: turn.current.raw });
  }, [spring]);

  const [flywheel] = React.useState(() => ({ stop: () => {}, start: () => {} }));
  React.useEffect(() => {
    const loop = createLoop((dt) => {
      const t = turn.current;
      if (t.held) return false;
      t.speed *= Math.exp(-dt * 2.6);
      const next = t.raw + t.speed * dt;
      if (Math.abs(t.speed) < 26 || next < 0 || next > SWEEP) {
        follow(next);
        settle();
        return false;
      }
      follow(next);
      return true;
    });
    Object.assign(flywheel, loop);
    return loop.stop;
  }, [flywheel, follow, settle]);

  // Changes from outside, or from the keyboard, turn the knob too.
  React.useEffect(() => {
    if (!turn.current.held && Math.abs(turn.current.speed) < 26) settle();
  }, [current, settle]);

  React.useEffect(() => {
    const el = root.current!;
    const wheel = (e: WheelEvent) => {
      // Only once it has been picked, so scrolling past it never changes the value.
      if (document.activeElement !== input.current) return;
      e.preventDefault();
      follow(turn.current.raw - clamp(e.deltaY, -40, 40) * 0.12);
      clearTimeout(rest);
      rest = window.setTimeout(settle, 140);
    };
    let rest = 0;
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", wheel);
      clearTimeout(rest);
    };
  }, [follow, settle]);

  /** Where the pointer is around the middle: degrees clockwise from the top, and distance from 0 to 1. */
  const around = (e: React.PointerEvent) => {
    const box = root.current!.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2];
    return { angle: (Math.atan2(x, -y) * 180) / Math.PI, far: Math.hypot(x, y) / (box.width / 2), x: x / box.width, y: y / box.height };
  };
  const release = (e: React.PointerEvent) => {
    const t = turn.current;
    if (!t.held) return;
    t.held = false;
    if (e.timeStamp - t.at > 80 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) t.speed = 0;
    spring.to({ press: 0, leanX: 0, leanY: 0 });
    flywheel.start();
  };

  return (
    <div className={cn("w-full max-w-64 text-center text-foreground", disabled && "opacity-50", className)}>
      <div
        ref={root}
        onPointerDown={(e) => {
          if (e.button !== 0 || disabled) return;
          e.preventDefault();
          // Focusing from code always shows the ring, so say this came from a pointer.
          e.currentTarget.dataset.touched = "";
          input.current?.focus({ preventScroll: true });
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = around(e);
          const t = turn.current;
          flywheel.stop();
          Object.assign(t, { held: true, speed: 0, last: p.angle, at: e.timeStamp });
          // The ring of marks jumps to where it was pressed. The knob itself only turns.
          if (p.far > 0.8 && Math.abs(p.angle) <= SWEEP / 2 + 6) follow(p.angle + SWEEP / 2);
          spring.to({ press: 1 });
        }}
        onPointerMove={(e) => {
          const t = turn.current;
          if (!t.held) return;
          const p = around(e);
          const by = ((p.angle - t.last + 540) % 360) - 180;
          const dt = Math.max(e.timeStamp - t.at, 4) / 1000;
          t.speed = t.speed * 0.6 + clamp(by / dt, -1400, 1400) * 0.4;
          Object.assign(t, { last: p.angle, at: e.timeStamp });
          follow(t.raw + by);
          spring.to({ leanX: -p.y * 14, leanY: p.x * 14 });
        }}
        onKeyDown={(e) => delete e.currentTarget.dataset.touched}
        onPointerUp={release}
        onPointerCancel={release}
        className={cn(
          "relative aspect-square w-full touch-none rounded-full select-none perspective-[700px] has-focus-visible:not-data-touched:outline-2 has-focus-visible:not-data-touched:outline-offset-2 has-focus-visible:not-data-touched:outline-accent",
          disabled ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing",
        )}
        style={{ "--angle": `${angleOf(current) - SWEEP / 2}deg`, "--lit": (angleOf(current) / SWEEP) * (MARKS - 1) } as React.CSSProperties}
      >
        <input
          ref={input}
          id={id}
          name={name}
          type="range"
          min={min}
          max={max}
          step={step}
          value={current}
          disabled={disabled}
          aria-valuetext={`${format(current)}${unit}`}
          onChange={(e) => {
            turn.current.speed = 0;
            latest.current.set(Number(e.target.value));
          }}
          className="pointer-events-none absolute inset-[12%] size-[76%] opacity-0"
        />
        <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 size-full">
          {Array.from({ length: MARKS }, (_, i) => {
            const long = i % 10 === 0;
            return (
              <g key={i} transform={`rotate(${(i / (MARKS - 1)) * SWEEP - SWEEP / 2})`} strokeLinecap="round" strokeWidth={long ? 2.2 : 1.5}>
                <line y1={long ? -88 : -90} y2="-96" stroke="currentColor" opacity={0.24} />
                <line y1={long ? -88 : -90} y2="-96" className="stroke-accent" style={{ opacity: `clamp(0, calc(var(--lit) - ${i - 0.75}), 1)` }} />
              </g>
            );
          })}
        </svg>
        <div aria-hidden className="absolute inset-[13%] rounded-full" style={{ transform: "var(--lean, none)" }}>
          {/* Contact shadow, then the long soft one. */}
          <div className="absolute inset-0 rounded-full shadow-[0_3px_4px_rgb(0_0_0/0.4),0_22px_34px_-8px_rgb(0_0_0/0.5)]" />
          {/* The knurled edge turns; the light on it doesn't. */}
          <div
            className="absolute inset-0 rounded-full bg-[repeating-conic-gradient(#5c5d68_0deg_1.2deg,#c9cad3_1.6deg_2.4deg,#5c5d68_3deg)]"
            style={{ transform: "rotate(var(--angle))" }}
          />
          <div className="absolute inset-0 rounded-full bg-[linear-gradient(160deg,rgb(255_255_255/0.75),rgb(255_255_255/0)_38%,rgb(0_0_0/0.1)_55%,rgb(0_0_0/0.62))]" />
          {/* The bevel between edge and face. */}
          <div className="absolute inset-[5%] rounded-full bg-[linear-gradient(155deg,#fff,#d4d5dd_30%,#7d7e8a_70%,#53545e)]" />
          {/* Turned metal: bright fans of light that stay put. */}
          <div className="absolute inset-[7%] overflow-hidden rounded-full bg-[conic-gradient(from_-28deg,#fbfbfd,#c3c4ce_24deg,#a3a4b0_52deg,#dfe0e7_88deg,#b0b1bc_118deg,#8c8d99_150deg,#e9e9ef_184deg,#b4b5c0_214deg,#9798a4_248deg,#dcdde4_284deg,#adaeb9_318deg,#fbfbfd)]">
            <div className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,rgb(255_255_255/0.2)_0_0.6px,rgb(0_0_0/0.07)_1.1px_1.7px)]" />
            <div className="absolute inset-0 rounded-full shadow-[inset_0_0_10px_rgb(0_0_0/0.25)]" />
          </div>
          {/* The lit notch. */}
          <div className="absolute inset-[7%]" style={{ transform: "rotate(var(--angle))" }}>
            <div className="absolute top-[4.5%] left-1/2 h-[12%] w-[3.4%] -translate-x-1/2 rounded-full bg-[#2b2c34] p-px shadow-[0_1px_0_rgb(255_255_255/0.7)]">
              <div className="size-full rounded-full bg-accent shadow-[0_0_10px_1px_var(--accent)]" />
            </div>
          </div>
          {/* The dish in the middle holds the number. */}
          <div className="absolute inset-[25%] grid place-items-center rounded-full bg-background shadow-[inset_0_3px_9px_rgb(0_0_0/0.4),0_1px_0_rgb(255_255_255/0.85),0_0_0_1px_rgb(0_0_0/0.25)]">
            <span className="display text-3xl tabular-nums">
              {format(current)}
              {unit && <span className="align-super text-[0.45em] text-muted">{unit}</span>}
            </span>
          </div>
        </div>
      </div>
      <label htmlFor={id} className="-mt-3 inline-block text-sm font-medium">
        {label}
      </label>
    </div>
  );
}
