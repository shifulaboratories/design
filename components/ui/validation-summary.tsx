"use client";
/**
 * ValidationSummary: a "There's a problem" box listing every error in a form, each a link that
 * jumps to and focuses its field. It takes focus when it appears so keyboard and screen-reader
 * users hear what to fix, then the inline messages guide them field by field.
 *
 * Use when: a form is submitted with errors, especially a long or multi-step form where the
 * invalid fields may be off screen.
 *
 * Usage:
 * ```tsx
 * {errors.length > 0 && (
 *   <ValidationSummary errors={[{ field: "email-input-id", message: "Enter a work email" }]} />
 * )}
 * ```
 */
import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ValidationError = {
  /** The id of the control to focus. Omit for an error that is not about one field. */
  field?: string;
  message: React.ReactNode;
};

export type ValidationSummaryProps = {
  errors: ValidationError[];
  title?: React.ReactNode;
  /** Move focus to the summary when it mounts or the errors change. On by default. */
  autoFocus?: boolean;
  className?: string;
};

export function ValidationSummary({ errors, title, autoFocus = true, className }: ValidationSummaryProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const key = errors.map((e) => `${e.field}:${String(e.message)}`).join("|");
  React.useEffect(() => {
    if (autoFocus && errors.length) ref.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, autoFocus]);

  if (!errors.length) return null;
  const heading = title ?? (errors.length === 1 ? "There's 1 thing to fix" : `There are ${errors.length} things to fix`);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      className={cn(
        "rounded-[calc(var(--radius)*0.8)] border border-danger/30 bg-danger/5 p-4 focus:outline-2 focus:outline-offset-2 focus:outline-danger",
        className,
      )}
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-danger">
        <AlertTriangle aria-hidden className="size-4 shrink-0" />
        {heading}
      </p>
      <ul className="mt-2 flex flex-col gap-1 pl-6">
        {errors.map((e, i) => (
          <li key={i} className="list-disc text-[13px] text-danger marker:text-danger/60">
            {e.field ? (
              <a
                href={`#${e.field}`}
                onClick={(ev) => {
                  const el = document.getElementById(e.field!);
                  if (!el) return;
                  ev.preventDefault();
                  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                  el.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
                  el.focus({ preventScroll: true });
                }}
                className="font-medium underline underline-offset-2 hover:no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {e.message}
              </a>
            ) : (
              e.message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
