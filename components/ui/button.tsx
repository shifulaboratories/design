import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "accent" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:opacity-90",
  accent: "bg-accent text-accent-foreground hover:opacity-90",
  outline: "border border-border bg-transparent text-foreground hover:bg-surface-2",
  ghost: "bg-transparent text-foreground hover:bg-surface-2",
};

const sizes: Record<Size, string> = {
  // Heights (and, in roomier themes, text) follow --control-height: 2.5rem by default, so 32 / 40 / 48px.
  sm: "h-[calc(var(--control-height,2.5rem)*0.8)] gap-1.5 px-3 text-[max(11px,calc(var(--control-height,2.5rem)*0.275))]",
  md: "h-[var(--control-height,2.5rem)] gap-2 px-4 text-[max(0.75rem,calc(var(--control-height,2.5rem)*0.3))]",
  lg: "h-[calc(var(--control-height,2.5rem)*1.2)] gap-2.5 px-6 text-[max(13px,calc(var(--control-height,2.5rem)*0.325))]",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "label-case inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-control font-medium transition-[opacity,background-color] duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40",
    variants[variant],
    sizes[size],
    className,
  );
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** @default "primary" */
  variant?: Variant;
  /** @default "md" */
  size?: Size;
}

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return <button className={buttonVariants({ variant, size, className })} {...props} />;
}
