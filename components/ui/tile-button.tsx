/**
 * A primary call-to-action with a small light icon tile holding an arrow, a soft glow ring and an inner highlight.
 *
 * Use when: a page needs one confident main action ("Book a demo", "Start free") in a hero, nav or CTA band.
 *
 * Usage:
 * ```tsx
 * <TileButton>Book a demo</TileButton>
 * <a href="/start" className={tileButtonClassName({ size: "lg" })}>
 *   Start free <TileButtonIcon size="lg" />
 * </a>
 * ```
 */
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type TileButtonSize = "sm" | "md" | "lg";

const sizes: Record<TileButtonSize, string> = {
  sm: "h-8 gap-2 pl-3 pr-1 text-[13px] ring-[3px]",
  md: "h-11 gap-3 pl-5 pr-1.5 text-sm ring-4",
  lg: "h-14 gap-4 pl-6 pr-2 text-[17px] ring-[5px]",
};

const tileSizes: Record<TileButtonSize, string> = {
  sm: "size-6 rounded-[7px] [&_svg]:size-3.5",
  md: "size-8 rounded-[9px] [&_svg]:size-4",
  lg: "size-10 rounded-[11px] [&_svg]:size-5",
};

export type TileButtonOptions = { size?: TileButtonSize; className?: string };

/** Class string for the button shell. Apply it to an <a> or a router Link and put <TileButtonIcon /> inside. */
export function tileButtonClassName({ size = "md", className }: TileButtonOptions = {}) {
  return cn(
    "group/tile relative inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-control bg-primary font-medium text-primary-foreground",
    "ring-primary/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_8px_20px_-8px_var(--color-primary)]",
    "transition-[transform,box-shadow,opacity] duration-150 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_10px_26px_-8px_var(--color-primary)] active:translate-y-px",
    "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50",
    sizes[size],
    className,
  );
}

/** The small square tile with the arrow. Pass a different lucide icon as children to override it. */
export function TileButtonIcon({
  size = "md",
  children,
  className,
}: {
  size?: TileButtonSize;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-primary-foreground text-primary shadow-[0_1px_2px_rgb(0_0_0/0.12)]",
        "[&_svg]:transition-transform [&_svg]:duration-150 group-hover/tile:[&_svg]:translate-x-0.5 motion-reduce:[&_svg]:transition-none",
        tileSizes[size],
        className,
      )}
    >
      {children ?? <ArrowRight strokeWidth={2.25} />}
    </span>
  );
}

export interface TileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: TileButtonSize;
  /** Icon inside the tile. Defaults to an arrow. */
  icon?: React.ReactNode;
}

export function TileButton({ size = "md", icon, className, children, type = "button", ...props }: TileButtonProps) {
  return (
    <button type={type} className={tileButtonClassName({ size, className })} {...props}>
      <span>{children}</span>
      <TileButtonIcon size={size}>{icon}</TileButtonIcon>
    </button>
  );
}
