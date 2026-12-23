"use client";
/**
 * JellyToggle: a switch with a soft, glossy knob. It stretches as it crosses, squashes against the
 * far wall and wobbles back into shape. Flick it, drag it or press it.
 *
 * Use when: one on or off setting deserves a bit of joy, like dark mode, sound or a launch switch.
 *
 * Usage:
 * ```tsx
 * <JellyToggle label="Sound" defaultChecked onCheckedChange={setSound} />
 * <JellyToggle label="Dark mode" size="lg" on={<Moon />} off={<Sun />} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { clamp } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

/** Track width, track height and the gap around the knob, in pixels. */
const sizes = { sm: [48, 28, 3], md: [72, 42, 4], lg: [120, 68, 6] } as const;

export type JellyToggleProps = {
  /** Accessible name. Always needed, even with visible text beside it. */
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** @default "md" */
  size?: "sm" | "md" | "lg";
  /** Icon on the knob while on. */
  on?: React.ReactNode;
  /** Icon on the knob while off. */
  off?: React.ReactNode;
  disabled?: boolean;
  className?: string;
};

export function JellyToggle({ label, checked, defaultChecked = false, onCheckedChange, size = "md", on, off, disabled, className }: JellyToggleProps) {
  const [inner, setInner] = React.useState(defaultChecked);
  const isOn = checked ?? inner;
  const [width, height, gap] = sizes[size];
  const knobSize = height - gap * 2;
  const travel = width - height;

  const track = React.useRef<HTMLSpanElement>(null);
  const lit = React.useRef<HTMLSpanElement>(null);
  const knob = React.useRef<HTMLSpanElement>(null);
  const drag = React.useRef<{ id: number; x: number; from: number; moved: boolean } | null>(null);
  /** Set when a drag already decided, so the click that follows it doesn't flip it back. */
  const settled = React.useRef(false);

  const spring = useSpring(
    { at: isOn ? 1 : 0, squeeze: 0 },
    (now, speed) => {
      if (!knob.current || !lit.current || !track.current) return;
      const at = clamp(now.at);
      // Past the wall it can't travel, so the extra goes into squashing the knob against it.
      const crush = clamp(Math.abs(now.at - at) * 1.5, 0, 0.34);
      const stretch = clamp(Math.abs(speed.at) / 26, 0, 0.42) * (1 - crush * 2) + now.squeeze * 0.2;
      const wide = 1 + stretch - crush;
      // Same amount of jelly either way: what it gains in width it loses in height.
      const tall = 1 / Math.sqrt(Math.max(wide, 0.5)) ** 1.2;
      const slack = (wide - 1) * knobSize;
      knob.current.style.transform = `translateX(${at * travel - (at - 0.5) * slack}px) scale(${wide}, ${tall})`;
      lit.current.style.opacity = String(at);
      const lean = clamp((now.at - at) * 1.4, -0.22, 0.22);
      track.current.style.transform = `translateX(${lean * height * 0.35}px) scale(${1 + Math.abs(lean) * 0.35}, ${1 - Math.abs(lean) * 0.3})`;
    },
    { stiffness: 420, damping: 15, perValue: { squeeze: { stiffness: 600, damping: 20 } } },
  );
  React.useEffect(() => spring.to({ at: isOn ? 1 : 0 }), [spring, isOn]);

  const set = (next: boolean) => {
    if (next === isOn) return spring.to({ at: next ? 1 : 0 });
    setInner(next);
    onCheckedChange?.(next);
  };

  const release = (event: React.PointerEvent) => {
    const held = drag.current;
    if (!held || held.id !== event.pointerId) return;
    drag.current = null;
    spring.to({ squeeze: 0 });
    if (!held.moved) return;
    settled.current = true;
    set(spring.values.at > 0.5);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        settled.current = false;
        drag.current = { id: e.pointerId, x: e.clientX, from: spring.values.at, moved: false };
        spring.to({ squeeze: 1 });
      }}
      onPointerMove={(e) => {
        const held = drag.current;
        if (!held || held.id !== e.pointerId) return;
        const by = e.clientX - held.x;
        if (!held.moved && Math.abs(by) < 5) return;
        if (!held.moved) e.currentTarget.setPointerCapture(e.pointerId);
        held.moved = true;
        spring.to({ at: clamp(held.from + by / travel, -0.08, 1.08) });
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onClick={() => {
        if (settled.current) settled.current = false;
        else set(!isOn);
      }}
      className={cn(
        "relative inline-block shrink-0 cursor-pointer touch-pan-y rounded-full select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      style={{ width, height }}
    >
      <span
        ref={track}
        aria-hidden
        className="absolute inset-0 overflow-hidden rounded-full bg-foreground/15 shadow-[inset_0_2px_6px_rgb(0_0_0/0.28),inset_0_-1px_1px_rgb(255_255_255/0.25),0_0_0_1px_var(--border)]"
      >
        <span ref={lit} className="absolute inset-0 bg-accent bg-linear-to-b from-black/15 to-white/15 shadow-[inset_0_2px_6px_rgb(0_0_0/0.3)]" style={{ opacity: isOn ? 1 : 0 }} />
      </span>
      <span
        ref={knob}
        aria-hidden
        className="absolute grid place-items-center rounded-full bg-linear-to-b from-white to-[#dcdce3] text-[#18181b] shadow-[0_4px_10px_-2px_rgb(0_0_0/0.45),inset_0_-3px_6px_rgb(0_0_0/0.14),inset_0_2px_2px_rgb(255_255_255)]"
        style={{ width: knobSize, height: knobSize, left: gap, top: gap }}
      >
        {/* The wet highlight. */}
        <span className="absolute top-[9%] left-[20%] h-[26%] w-[44%] -rotate-12 rounded-full bg-white blur-[1.5px]" />
        {[off, on].map((icon, i) => (
          <span
            key={i}
            className={cn(
              "relative col-start-1 row-start-1 transition-[opacity,scale,rotate] duration-300 motion-reduce:transition-none [&_svg]:size-[1em]",
              isOn !== Boolean(i) && "scale-50 -rotate-90 opacity-0",
            )}
            style={{ fontSize: knobSize * 0.42 }}
          >
            {icon}
          </span>
        ))}
      </span>
    </button>
  );
}
