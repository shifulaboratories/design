"use client";
/**
 * PushButton: a chunky 3D key with a visible side wall. It rises a little on hover, travels down
 * when pressed, and tips toward the spot you press. Set `pressed` to make it a toggle that latches down.
 *
 * Use when: a button should feel physical and fun, like a game, a quiz answer, a big "Go" or a pad of toggles.
 *
 * Usage:
 * ```tsx
 * <PushButton tone="accent" size="lg" onClick={launch}>Launch</PushButton>
 * <PushButton tone="surface" pressed={muted} onClick={() => setMuted(!muted)}>Mute</PushButton>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type PushButtonTone = "primary" | "accent" | "surface" | "success" | "danger";
export type PushButtonSize = "sm" | "md" | "lg";

/** `--key` is the colour of the top. The side wall is a darker mix of it. */
const tones: Record<PushButtonTone, string> = {
  primary: "[--key:var(--primary)] text-primary-foreground",
  accent: "[--key:var(--accent)] text-accent-foreground",
  surface: "[--key:var(--surface-2)] text-foreground",
  success: "[--key:var(--success)] text-background",
  danger: "[--key:var(--danger)] text-background",
};

const sizes: Record<PushButtonSize, string> = {
  sm: "[--depth:4px] h-9 gap-1.5 px-3.5 text-[13px]",
  md: "[--depth:6px] h-11 gap-2 px-5 text-sm",
  lg: "[--depth:8px] h-14 gap-2.5 px-7 text-base",
};

export interface PushButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** @default "primary" */
  tone?: PushButtonTone;
  /** @default "md" */
  size?: PushButtonSize;
  /** Makes it a toggle: true holds the key down and sets aria-pressed. Leave out for a normal button. */
  pressed?: boolean;
}

export function PushButton({
  tone = "primary",
  size = "md",
  pressed,
  className,
  children,
  type = "button",
  onPointerDown,
  ...props
}: PushButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      onPointerDown={(e) => {
        // Where it was pressed, from -1 to 1 on each axis, so the key tips that way.
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--tip-x", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(2));
        e.currentTarget.style.setProperty("--tip-y", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(2));
        onPointerDown?.(e);
      }}
      className={cn(
        "group/key relative inline-flex shrink-0 select-none rounded-control font-medium",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-45",
        tones[tone],
        className,
      )}
      {...props}
    >
      {/* Shadow on the desk: spreads as the key rises, tightens as it goes down. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-1 bottom-0 top-1/3 rounded-[inherit] bg-black/35 blur-[6px] transition-transform duration-150 ease-out motion-reduce:transition-none",
          "translate-y-2.5 group-hover/key:translate-y-3.5 group-active/key:translate-y-1",
          pressed && "translate-y-1 group-hover/key:translate-y-1",
        )}
      />
      {/* Side wall */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(to_right,color-mix(in_oklab,var(--key)_50%,black),color-mix(in_oklab,var(--key)_72%,black)_12%,color-mix(in_oklab,var(--key)_72%,black)_88%,color-mix(in_oklab,var(--key)_50%,black))]"
      />
      {/* Top of the key. It sits --depth above the wall and moves down onto it. */}
      <span
        className={cn(
          "relative inline-flex w-full items-center justify-center whitespace-nowrap rounded-[inherit] bg-[var(--key)] [&_svg]:shrink-0",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_0_rgb(0_0_0/0.15)]",
          "transition-transform duration-200 ease-[cubic-bezier(0.3,1.8,0.5,1)] motion-reduce:transition-none",
          "transform-[translateY(calc(var(--depth)*-1))] group-active/key:duration-75 group-active/key:ease-out",
          "group-active/key:transform-[perspective(400px)_translateY(-1px)_rotateX(calc(var(--tip-y,0)*-9deg))_rotateY(calc(var(--tip-x,0)*7deg))]",
          "motion-reduce:group-active/key:transform-[translateY(-1px)]",
          pressed
            ? "transform-[translateY(-2px)] shadow-[inset_0_2px_5px_rgb(0_0_0/0.28)]"
            : "group-hover/key:transform-[translateY(calc(var(--depth)*-1_-_2px))]",
          sizes[size],
        )}
      >
        {children}
      </span>
    </button>
  );
}
