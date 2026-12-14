/**
 * AppFrame: a product-window shell with a header (icon tile, title, subtitle, step dots, pill) and a grey tray body.
 *
 * Use when: you need to show a product screenshot-like panel on a landing page or wrap a dashboard view in a window.
 *
 * Usage:
 * ```tsx
 * <AppFrame icon={<FolderOpen />} title="All jobs" subtitle="Brightline Solar · Installs" steps={5} step={2} pill="Tue, Jun 9">
 *   <div className="rounded-ui bg-surface p-4 shadow-ui">…</div>
 * </AppFrame>
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type AppFrameProps = {
  /** An icon element (e.g. a lucide icon). Sized automatically. */
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  /** Number of step dots to show on the right. */
  steps?: number;
  /** Zero-based index of the highlighted step. */
  step?: number;
  /** Right-most pill, e.g. a date or status. */
  pill?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
};

export function StepDots({ steps, step = 0, className }: { steps: number; step?: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-1", className)} role="img" aria-label={`Step ${step + 1} of ${steps}`}>
      {Array.from({ length: steps }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 w-3.5 rounded-pill transition-colors",
            i === step ? "bg-accent" : i < step ? "bg-accent/35" : "bg-foreground/12",
          )}
        />
      ))}
    </div>
  );
}

export function AppFrame({ icon, title, subtitle, steps, step = 0, pill, children, className }: AppFrameProps) {
  return (
    <section
      aria-label={title}
      className={cn("w-full overflow-hidden rounded-[calc(var(--radius)+6px)] border border-border bg-surface-2 shadow-ui", className)}
    >
      <header className="flex items-center gap-3 px-3.5 pt-3 pb-2.5 sm:px-4">
        {icon && (
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-accent text-accent-foreground shadow-ui [&>svg]:size-4"
          >
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13px] font-semibold leading-tight text-foreground">{title}</h3>
          {subtitle && <p className="truncate text-xs leading-tight text-muted">{subtitle}</p>}
        </div>
        {steps !== undefined && steps > 0 && <StepDots steps={steps} step={step} className="hidden sm:flex" />}
        {pill && (
          <span className="shrink-0 rounded-control border border-border bg-surface px-2.5 py-1 text-xs font-medium text-foreground tabular-nums shadow-ui">
            {pill}
          </span>
        )}
      </header>
      <div className="flex flex-col gap-1.5 p-1.5 pt-0">{children}</div>
    </section>
  );
}
