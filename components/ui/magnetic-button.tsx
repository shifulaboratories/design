"use client";
/**
 * MagneticButton: a button that leans out to meet the cursor, tilts toward it in 3D, and springs
 * back when the cursor leaves. The label moves a little further than the button, which gives it depth.
 * `Magnetic` puts the same pull on any element, like a link or an icon button.
 *
 * Use when: a page has one main action that should feel alive, like the call to action in a hero.
 * One or two per page: a whole row of them makes the page feel slippery.
 *
 * Usage:
 * ```tsx
 * <MagneticButton size="lg" onClick={start}>Start a project</MagneticButton>
 * <Magnetic strength={0.5}>
 *   <a href="/work" className={buttonVariants({ variant: "outline" })}>See the work</a>
 * </Magnetic>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motion";
import { buttonVariants, type ButtonProps } from "@/components/ui/button";

export type MagneticProps = {
  children: React.ReactNode;
  /**
   * How far it follows the cursor: 0 stays put, 1 goes all the way.
   * @default 0.35
   */
  strength?: number;
  /**
   * How close the cursor has to be, in pixels from the edge, before the pull starts.
   * @default 56
   */
  reach?: number;
  /**
   * Largest lean toward the cursor, in degrees. 0 keeps it flat.
   * @default 14
   */
  tilt?: number;
  className?: string;
};

const STIFFNESS = 210;
const DAMPING = 15;

/** Pulls whatever is inside it toward the cursor. The space it takes up in the layout never moves. */
export function Magnetic({ children, strength = 0.35, reach = 56, tilt = 14, className }: MagneticProps) {
  const zone = React.useRef<HTMLSpanElement>(null);
  const body = React.useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const zoneEl = zone.current;
    const bodyEl = body.current;
    if (!zoneEl || !bodyEl) return;

    const pos = { x: 0, y: 0, vx: 0, vy: 0 };
    let target = { x: 0, y: 0 };
    let size = { w: 1, h: 1 };
    let frame = 0;
    let last = 0;

    const paint = () => {
      const lean = (v: number, half: number) => Math.max(-1, Math.min(1, v / (half * strength || 1))) * tilt;
      bodyEl.style.transform = `perspective(600px) translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0) rotateX(${(-lean(pos.y, size.h / 2)).toFixed(2)}deg) rotateY(${lean(pos.x, size.w / 2).toFixed(2)}deg)`;
      // Children can use these for parallax, as MagneticButton's label does.
      bodyEl.style.setProperty("--pull-x", `${pos.x.toFixed(2)}px`);
      bodyEl.style.setProperty("--pull-y", `${pos.y.toFixed(2)}px`);
    };

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      pos.vx += ((target.x - pos.x) * STIFFNESS - pos.vx * DAMPING) * dt;
      pos.vy += ((target.y - pos.y) * STIFFNESS - pos.vy * DAMPING) * dt;
      pos.x += pos.vx * dt;
      pos.y += pos.vy * dt;
      const still = Math.hypot(target.x - pos.x, target.y - pos.y) < 0.05 && Math.hypot(pos.vx, pos.vy) < 0.5;
      if (still) Object.assign(pos, { ...target, vx: 0, vy: 0 });
      paint();
      if (still && !target.x && !target.y) bodyEl.style.transform = "";
      frame = still ? 0 : requestAnimationFrame(step);
    };

    const pullTo = (x: number, y: number) => {
      if (x === target.x && y === target.y) return;
      target = { x, y };
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || reduced) return pullTo(0, 0);
      const r = zoneEl.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      // Full pull over the element, fading to nothing at the end of its reach.
      const outside = Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2));
      const pull = outside < reach ? strength * (1 - outside / reach) : outside ? 0 : strength;
      size = { w: r.width, h: r.height };
      pullTo(dx * pull, dy * pull);
    };
    const release = () => pullTo(0, 0);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", release);
      cancelAnimationFrame(frame);
    };
  }, [strength, reach, tilt, reduced]);

  return (
    <span ref={zone} className={cn("inline-flex", className)}>
      <span ref={body} className="inline-flex">
        {children}
      </span>
    </span>
  );
}

export type MagneticButtonProps = ButtonProps & Omit<MagneticProps, "children" | "className">;

export function MagneticButton({ strength, reach, tilt, variant, size, className, children, type = "button", ...props }: MagneticButtonProps) {
  return (
    <Magnetic strength={strength} reach={reach} tilt={tilt}>
      <button
        type={type}
        className={buttonVariants({
          variant,
          size,
          className: cn("shadow-[0_10px_24px_-12px_rgb(0_0_0/0.55)] active:scale-[0.97] motion-reduce:active:scale-100", className),
        })}
        {...props}
      >
        <span className="inline-flex items-center gap-[inherit] transform-[translate(calc(var(--pull-x,0px)*0.2),calc(var(--pull-y,0px)*0.2))]">
          {children}
        </span>
      </button>
    </Magnetic>
  );
}
