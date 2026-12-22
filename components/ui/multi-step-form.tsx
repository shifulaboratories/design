"use client";
/**
 * MultiStepForm: a form split into steps with a numbered stepper, a progress bar, Back and Continue
 * buttons, per-step validation with an error summary, a submitting state, a recoverable submit
 * error and a success panel. Focus moves to each step's heading so keyboard and screen-reader
 * users always know where they are. You own the field values; each step validates them.
 *
 * Use when: a long form reads better in three to six short steps: onboarding, a quote or intake
 * request, an application or checkout. Keep single-screen forms on one page.
 *
 * Usage:
 * ```tsx
 * <MultiStepForm
 *   steps={[
 *     { id: "you", title: "About you", content: <YourFields />, validate: () => (email ? [] : [{ field: emailId, message: "Add your email" }]) },
 *     { id: "review", title: "Review", content: <Review /> },
 *   ]}
 *   onSubmit={async () => { await save(values); }}
 * />
 * ```
 */
import * as React from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";


export type FormStep = {
  id: string;
  title: string;
  description?: string;
  content: React.ReactNode;
  /** Return the errors that stop people moving on; an empty array or nothing lets them through. */
  validate?: () => ValidationError[] | void | Promise<ValidationError[] | void>;
};

export type MultiStepFormProps = {
  steps: FormStep[];
  /** Optional heading above the stepper. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Controlled step index. */
  step?: number;
  defaultStep?: number;
  onStepChange?: (index: number) => void;
  /** Runs after the last step validates. Throw to show the error banner and keep the values. */
  onSubmit?: () => void | Promise<unknown>;
  /** Called when "Start again" is pressed on the success panel. */
  onReset?: () => void;
  submitLabel?: string;
  successTitle?: React.ReactNode;
  successMessage?: React.ReactNode;
  /** Let people jump back to finished steps from the stepper. On by default. */
  allowStepJump?: boolean;
  className?: string;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function MultiStepForm({
  steps,
  title,
  description,
  step,
  defaultStep = 0,
  onStepChange,
  onSubmit,
  onReset,
  submitLabel = "Submit",
  successTitle = "All done",
  successMessage = "We've got your answers.",
  allowStepJump = true,
  className,
}: MultiStepFormProps) {
  const [inner, setInner] = React.useState(defaultStep);
  const index = Math.min(step ?? inner, steps.length - 1);
  const [reachedState, setReached] = React.useState(index);
  const reached = Math.max(reachedState, index);
  // Errors belong to the step that produced them, so they vanish when people move away.
  const [failed, setFailed] = React.useState<{ step: number; errors: ValidationError[] }>({ step: -1, errors: [] });
  const errors = failed.step === index ? failed.errors : [];
  const setErrors = (list: ValidationError[]) => setFailed({ step: index, errors: list });
  const [status, setStatus] = React.useState<"idle" | "checking" | "submitting" | "error" | "success">("idle");
  const [failMsg, setFailMsg] = React.useState("");
  const heading = React.useRef<HTMLHeadingElement>(null);
  const done = React.useRef<HTMLDivElement>(null);
  const shownIndex = React.useRef(index);
  const auto = React.useId();

  const current = steps[index];
  const last = index === steps.length - 1;
  const busy = status === "checking" || status === "submitting";

  React.useEffect(() => {
    // Only after a move, so the page doesn't jump to the form on load.
    if (shownIndex.current !== index) heading.current?.focus();
    shownIndex.current = index;
  }, [index]);

  function go(to: number) {
    setInner(to);
    setReached((r) => Math.max(r, to));
    onStepChange?.(to);
  }

  async function next(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setStatus("checking");
    const found = (await current.validate?.()) || [];
    if (found.length) {
      setErrors(found);
      setStatus("idle");
      return;
    }
    setErrors([]);
    if (!last) {
      setStatus("idle");
      go(index + 1);
      return;
    }
    setStatus("submitting");
    try {
      await onSubmit?.();
      setStatus("success");
      requestAnimationFrame(() => done.current?.focus());
    } catch (err) {
      setFailMsg(err instanceof Error && err.message ? err.message : "Something went wrong sending this.");
      setStatus("error");
    }
  }

  const shell = cn("w-full max-w-2xl rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className);
  const card = "rounded-ui border border-border bg-surface shadow-ui";

  if (status === "success") {
    return (
      <div className={shell}>
        <div ref={done} tabIndex={-1} role="status" className={cn(card, "flex flex-col items-center gap-3 px-6 py-14 text-center focus:outline-none")}>
          <span className="flex size-12 items-center justify-center rounded-full bg-success/12 text-success">
            <CheckCircle2 aria-hidden className="size-6" />
          </span>
          <p className="text-base font-semibold text-foreground">{successTitle}</p>
          <div className="max-w-sm text-[13px] text-muted">{successMessage}</div>
          {onReset && (
            <button
              type="button"
              onClick={() => {
                onReset();
                setStatus("idle");
                setReached(0);
                go(0);
              }}
              className={cn("mt-1 text-xs font-medium text-muted underline underline-offset-2 hover:text-foreground", focusRing)}
            >
              Start again
            </button>
          )}
        </div>
      </div>
    );
  }

  const pct = Math.round(((index + 1) / steps.length) * 100);
  return (
    <div className={shell}>
      <form noValidate onSubmit={next} aria-busy={busy || undefined} className={card}>
        <div className="border-b border-border px-5 pt-4 pb-3 sm:px-6">
          {title && (
            <div className="mb-4">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
              {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
            </div>
          )}
          <ol className="hidden items-center gap-2 sm:flex">
            {steps.map((s, i) => {
              const isCurrent = i === index;
              const finished = i < index || (i < reached && !isCurrent);
              const canJump = allowStepJump && i <= reached && !isCurrent && !busy;
              const inner = (
                <>
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums transition-colors",
                      isCurrent ? "border-primary bg-primary text-primary-foreground" : finished ? "border-accent bg-accent text-accent-foreground" : "border-border bg-surface text-muted",
                    )}
                  >
                    {finished ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={cn("truncate text-[13px]", isCurrent ? "font-semibold text-foreground" : "text-muted")}>{s.title}</span>
                  <span className="sr-only">{isCurrent ? " (current step)" : finished ? " (done)" : ""}</span>
                </>
              );
              return (
                <li key={s.id} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none" aria-current={isCurrent ? "step" : undefined}>
                  {canJump ? (
                    <button type="button" onClick={() => go(i)} className={cn("flex min-w-0 items-center gap-2 rounded-pill pr-1 hover:[&>span:nth-child(2)]:text-foreground", focusRing)}>
                      {inner}
                    </button>
                  ) : (
                    <span className="flex min-w-0 items-center gap-2">{inner}</span>
                  )}
                  {i < steps.length - 1 && <span aria-hidden className={cn("h-px min-w-4 flex-1", i < index ? "bg-accent" : "bg-border")} />}
                </li>
              );
            })}
          </ol>
          <div className="flex items-center justify-between gap-3 sm:hidden">
            <span className="text-[13px] font-semibold text-foreground">{current.title}</span>
            <span className="text-xs text-muted">
              Step {index + 1} of {steps.length}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Form progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`Step ${index + 1} of ${steps.length}`}
            className="mt-3 h-1 overflow-hidden rounded-full bg-surface-2"
          >
            <div className="h-full rounded-full bg-accent transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="flex flex-col gap-5 px-5 py-5 sm:px-6">
          <div>
            <p className="label text-muted">
              Step {index + 1} of {steps.length}
            </p>
            <h3 ref={heading} tabIndex={-1} id={`${auto}-h`} className="mt-1 text-lg font-semibold tracking-tight text-foreground focus:outline-none">
              {current.title}
            </h3>
            {current.description && <p className="mt-0.5 text-[13px] text-muted">{current.description}</p>}
          </div>

          {status === "error" && (
            <div role="alert" className="flex items-start gap-2 rounded-[calc(var(--radius)*0.7)] border border-danger/25 bg-danger/5 px-3 py-2 text-[13px] text-danger">
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{failMsg} Your answers are still here. Try again.</span>
            </div>
          )}
          <ValidationSummary errors={errors} />

          {/* Every step stays mounted so fields keep their own state (uploads, typed text) when people go back. */}
          {steps.map((s, i) => (
            <div key={s.id} role="group" aria-labelledby={i === index ? `${auto}-h` : undefined} hidden={i !== index} className="flex flex-col gap-4">
              {s.content}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3.5 sm:px-6">
          {index > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => go(index - 1)}
              className={cn("inline-flex items-center gap-1.5 rounded-pill px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground disabled:opacity-60", focusRing)}
            >
              <ArrowLeft aria-hidden className="size-4" /> Back
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={busy}
            className={cn(
              "group inline-flex items-center gap-2 rounded-pill bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-70",
              focusRing,
            )}
          >
            {busy && <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
            {status === "submitting" ? "Sending…" : last ? (status === "error" ? "Try again" : submitLabel) : "Continue"}
            {!busy && <ArrowRight aria-hidden className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />}
          </button>
        </div>
      </form>
    </div>
  );
}

/*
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
