"use client";
/**
 * Tooltip: a short label that appears on hover or keyboard focus, wired to its trigger with
 * aria-describedby. Stays open while the pointer is over it, hides on Escape, and waits a beat
 * before showing so it doesn't flicker as the pointer crosses a toolbar.
 *
 * Use when: an icon-only button or a truncated value needs a few words of explanation.
 * Don't put links or buttons inside; use a popover or dialog for that.
 *
 * Usage:
 * ```tsx
 * <Tooltip content="Archive (E)">
 *   <button aria-label="Archive"><Archive /></button>
 * </Tooltip>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type TooltipProps = {
  content: React.ReactNode;
  /** One focusable element. It gets aria-describedby pointing at the tooltip. */
  children: React.ReactElement<{ "aria-describedby"?: string }>;
  side?: "top" | "bottom" | "left" | "right";
  /** Milliseconds before showing on hover. Focus shows it straight away. Default 300. */
  delay?: number;
  /** Start shown (for previews). */
  defaultOpen?: boolean;
  className?: string;
};

const sides = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2 starting:translate-y-1",
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2 starting:-translate-y-1",
  left: "right-full top-1/2 mr-2 -translate-y-1/2 starting:translate-x-1",
  right: "left-full top-1/2 ml-2 -translate-y-1/2 starting:-translate-x-1",
};

export function Tooltip({ content, children, side = "top", delay = 300, defaultOpen = false, className }: TooltipProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = React.useId();

  const show = (wait: number) => {
    clearTimeout(timer.current);
    if (wait) timer.current = setTimeout(() => setOpen(true), wait);
    else setOpen(true);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setOpen(false);
  };
  React.useEffect(() => () => clearTimeout(timer.current), []);

  // Escape hides it from anywhere, as WCAG 1.4.13 asks, without moving focus.
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const describedBy = [children.props["aria-describedby"], id].filter(Boolean).join(" ");

  return (
    <span
      className="relative inline-flex"
      onPointerEnter={(e) => e.pointerType === "mouse" && show(delay)}
      onPointerLeave={hide}
      onFocus={(e) => (e.target as HTMLElement).matches(":focus-visible") && show(0)}
      onBlur={hide}
    >
      {React.cloneElement(children, { "aria-describedby": describedBy })}
      <span
        id={id}
        role="tooltip"
        hidden={!open}
        className={cn(
          "absolute z-50 w-max max-w-64 rounded-[calc(var(--radius)*0.6)] bg-foreground px-2.5 py-1.5 text-xs font-medium leading-snug text-background shadow-lg",
          "transition-[opacity,transform] duration-100 starting:opacity-0 motion-reduce:transition-none",
          sides[side],
          className,
        )}
      >
        {content}
      </span>
    </span>
  );
}
