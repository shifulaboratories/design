"use client";
/**
 * LiquidGlass: a panel of thick, clear glass. Its curved edge bends and splits the light of whatever
 * is behind it, live, and the panel stretches a little like a droplet when it is moved.
 *
 * Use when: a panel floats over a photo, video or busy artwork, like a player, a caption or a toolbar.
 *
 * Usage:
 * ```tsx
 * <LiquidGlass className="p-5" drag label="Now playing">
 *   <p>Night Swim</p>
 * </LiquidGlass>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { glassRim, useGlass, type GlassOptions } from "@/lib/glass";
import { clamp, usePointer } from "@/lib/motion";
import { useSpring } from "@/lib/spring";

export type LiquidGlassProps = GlassOptions &
  Omit<React.HTMLAttributes<HTMLDivElement>, "onDrag"> & {
    /**
     * How solid the middle is, from 0 to 1. At 0.6 text stays readable over anything. Go lower only over calm or dark artwork.
     * @default 0.6
     */
    tint?: number;
    /** Lets people move the panel around inside its parent, by dragging or with the arrow keys. */
    drag?: boolean;
    /** Names the panel for screen readers. Set it when `drag` is on. */
    label?: string;
  };

export function LiquidGlass({
  edge = 26,
  bend = 46,
  blur = 1,
  dispersion = 0.3,
  tint = 0.6,
  drag = false,
  label,
  className,
  style,
  children,
  ...props
}: LiquidGlassProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const glint = React.useRef<HTMLDivElement>(null);
  const goal = React.useRef({ x: 0, y: 0 });
  useGlass(root, { edge, bend, blur, dispersion });

  const spring = useSpring(
    { x: 0, y: 0 },
    ({ x, y }, speed) => {
      const el = root.current;
      if (!el || !drag) return;
      // Stretch along the way it is moving, and thin out across it.
      const pull = clamp(Math.hypot(speed.x, speed.y) / 9000, 0, 0.12);
      const flat = Math.abs(speed.x) > Math.abs(speed.y);
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${1 + (flat ? pull : -pull)}, ${1 + (flat ? -pull : pull)})`;
    },
    { stiffness: 260, damping: 17 },
  );

  // The light on the rim turns to face the pointer.
  usePointer(root, ({ x, y, active }) => {
    const el = glint.current;
    if (!el) return;
    el.style.setProperty("--glint", `${(Math.atan2(y - 0.5, x - 0.5) * 180) / Math.PI + 90}deg`);
    el.style.opacity = String(0.55 + active * 0.45);
  });

  /** Moves the panel, but never outside its parent. */
  const moveTo = (x: number, y: number) => {
    const el = root.current;
    const parent = el?.offsetParent as HTMLElement | null;
    if (!el || !parent) return;
    goal.current = {
      x: clamp(x, -el.offsetLeft, Math.max(-el.offsetLeft, parent.clientWidth - el.offsetWidth - el.offsetLeft)),
      y: clamp(y, -el.offsetTop, Math.max(-el.offsetTop, parent.clientHeight - el.offsetHeight - el.offsetTop)),
    };
    spring.to(goal.current);
  };

  const press = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || event.button !== 0 || (event.target as Element).closest("a, button, input, select, textarea")) return;
    const el = event.currentTarget;
    const from = { x: event.clientX - goal.current.x, y: event.clientY - goal.current.y };
    el.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent) => e.pointerId === event.pointerId && moveTo(e.clientX - from.x, e.clientY - from.y);
    const end = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("lostpointercapture", end);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("lostpointercapture", end);
  };

  const keys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!drag || event.target !== event.currentTarget) return;
    const by = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
    if (!by) return;
    event.preventDefault();
    moveTo(goal.current.x + by[0], goal.current.y + by[1]);
  };

  return (
    <div
      {...(drag && { role: "group", tabIndex: 0, "aria-roledescription": "movable panel", onPointerDown: press, onKeyDown: keys })}
      aria-label={label}
      {...props}
      ref={root}
      className={cn(
        "relative isolate rounded-[calc(var(--radius)*0.6+20px)] text-foreground",
        drag && "cursor-grab touch-none select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
        className,
      )}
      style={{ boxShadow: "0 18px 40px -16px rgb(0 0 0 / 0.45), 0 4px 12px -6px rgb(0 0 0 / 0.3)", ...style }}
    >
      {/* Solid in the middle where the text is, clear at the edge where the bending happens. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -z-10 rounded-[calc(var(--radius)*0.6+10px)] bg-background blur-[5px] [@media(prefers-reduced-transparency:reduce)]:opacity-100!"
        style={{ inset: Math.min(edge * 0.42, 14), opacity: tint }}
      />
      <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 rounded-[inherit]", glassRim)} />
      <div
        ref={glint}
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] p-[1.5px] opacity-55"
        style={{
          // Shows only the padding, which leaves a thin line of light along the rim.
          mask: "linear-gradient(black, black) content-box exclude, linear-gradient(black, black)",
          background: "conic-gradient(from calc(var(--glint, -45deg) - 60deg), transparent, white 60deg, transparent 120deg, transparent 200deg, rgb(255 255 255 / 0.7) 240deg, transparent 280deg)",
        }}
      />
      {children}
    </div>
  );
}
