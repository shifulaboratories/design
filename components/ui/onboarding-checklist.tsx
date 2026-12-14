"use client";
/**
 * OnboardingChecklist: a "Get set up" card with a progress ring (or segmented bar), round-check steps with time chips, the current step expanded with a primary action, and a dismiss button.
 *
 * Use when: a new account's home screen should walk people through the first few setup tasks and show how far along they are.
 *
 * Usage:
 * ```tsx
 * <OnboardingChecklist
 *   steps={[
 *     { id: "domain", title: "Verify your domain", description: "Add one DNS record.", estimate: "2 min", actionLabel: "Add record", done: true },
 *     { id: "invite", title: "Invite your team", description: "Bring in the people you work with.", estimate: "1 min", actionLabel: "Invite" },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, Check, ChevronDown, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type OnboardingStep = {
  id: string;
  title: string;
  description?: string;
  /** Short time estimate, e.g. "2 min". */
  estimate?: string;
  /** Label of the primary button shown when the step is expanded. */
  actionLabel?: string;
  /** Link the primary button goes to. Without it, the button marks the step done. */
  actionHref?: string;
  done?: boolean;
};

export type OnboardingChecklistProps = {
  steps: OnboardingStep[];
  title?: string;
  subtitle?: string;
  /** Progress display in the header. */
  progress?: "ring" | "bar";
  /** Called when a step's primary action is pressed. */
  onAction?: (step: OnboardingStep) => void;
  /** Called when a step is checked or unchecked. */
  onToggle?: (step: OnboardingStep, done: boolean) => void;
  /** Shows the dismiss button; the card hides itself after calling it. */
  onDismiss?: () => void;
  /** Show the dismiss button even without a handler. */
  dismissible?: boolean;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Ring({ value, total }: { value: number; total: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const pct = total ? value / total : 0;
  return (
    <svg viewBox="0 0 36 36" className="size-10 shrink-0 -rotate-90" role="img" aria-label={`${value} of ${total} steps done`}>
      <title>{`${value} of ${total} steps done`}</title>
      <circle cx="18" cy="18" r={r} fill="none" strokeWidth="4" className="stroke-foreground/8" />
      <circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        className={cn("transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none", pct >= 1 ? "stroke-success" : "stroke-accent")}
      />
    </svg>
  );
}

export function OnboardingChecklist({
  steps,
  title = "Get set up",
  subtitle,
  progress = "ring",
  onAction,
  onToggle,
  onDismiss,
  dismissible,
  className,
}: OnboardingChecklistProps) {
  const baseId = React.useId();
  const [done, setDone] = React.useState<Record<string, boolean>>(() => Object.fromEntries(steps.map((s) => [s.id, !!s.done])));
  const [open, setOpen] = React.useState<string | null>(() => steps.find((s) => !s.done)?.id ?? null);
  const [dismissed, setDismissed] = React.useState(false);

  if (dismissed) return null;

  const count = steps.filter((s) => done[s.id]).length;
  const allDone = count === steps.length;

  function nextOpen(after: Record<string, boolean>, fromIndex: number) {
    const rest = [...steps.slice(fromIndex + 1), ...steps.slice(0, fromIndex + 1)];
    return rest.find((s) => !after[s.id])?.id ?? null;
  }

  function toggle(step: OnboardingStep, index: number) {
    const value = !done[step.id];
    const after = { ...done, [step.id]: value };
    setDone(after);
    setOpen(value ? (open === step.id || open === null ? nextOpen(after, index) : open) : step.id);
    onToggle?.(step, value);
  }

  function act(step: OnboardingStep, index: number) {
    onAction?.(step);
    if (!step.actionHref && !done[step.id]) toggle(step, index);
  }

  return (
    <section aria-label={title} className={cn("w-full rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}>
      <header className="flex items-center gap-3 px-2.5 pb-2.5 pt-1.5">
        {progress === "ring" && <Ring value={count} total={steps.length} />}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[14px] font-semibold tracking-tight text-foreground">{title}</h3>
          <p className="truncate text-xs text-muted">
            <span className="font-medium text-foreground tabular-nums">
              {count} of {steps.length}
            </span>{" "}
            done{subtitle && ` · ${subtitle}`}
          </p>
        </div>
        {(onDismiss || dismissible) && (
          <button
            type="button"
            aria-label={`Dismiss ${title}`}
            onClick={() => {
              setDismissed(true);
              onDismiss?.();
            }}
            className={cn("flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-foreground", focus)}
          >
            <X className="size-4" />
          </button>
        )}
      </header>
      {progress === "bar" && (
        <div className="flex gap-1 px-2.5 pb-2.5" role="img" aria-label={`${count} of ${steps.length} steps done`}>
          {steps.map((s) => (
            <span key={s.id} className={cn("h-1.5 flex-1 rounded-pill transition-colors", done[s.id] ? "bg-accent" : "bg-foreground/10")} />
          ))}
        </div>
      )}

      <ol className="divide-y divide-border overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
        {steps.map((s, i) => {
          const isDone = !!done[s.id];
          const isOpen = open === s.id && !isDone;
          const panelId = `${baseId}-${s.id}`;
          return (
            <li key={s.id} className={cn("transition-colors", isOpen && "bg-accent/[0.035]")}>
              <div className="flex items-center gap-3 px-3 py-2.5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`Mark "${s.title}" ${isDone ? "not done" : "done"}`}
                  onClick={() => toggle(s, i)}
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                    focus,
                    isDone ? "border-success bg-success text-white" : isOpen ? "border-accent bg-surface" : "border-border bg-surface hover:border-muted",
                  )}
                >
                  {isDone ? (
                    <Check className="size-3" strokeWidth={3} aria-hidden />
                  ) : (
                    <span aria-hidden className={cn("text-[10px] font-semibold tabular-nums", isOpen ? "text-accent" : "text-muted")}>
                      {i + 1}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  disabled={isDone}
                  onClick={() => setOpen(isOpen ? null : s.id)}
                  className={cn("flex min-w-0 flex-1 items-center gap-2 rounded-md text-left disabled:cursor-default", focus)}
                >
                  <span className={cn("min-w-0 flex-1 truncate text-[13px] font-medium", isDone ? "text-muted line-through" : "text-foreground")}>
                    {s.title}
                  </span>
                  {s.estimate && !isDone && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-muted tabular-nums">
                      <Clock aria-hidden className="size-3" />
                      {s.estimate}
                    </span>
                  )}
                  {!isDone && (
                    <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-muted transition-transform motion-reduce:transition-none", isOpen && "rotate-180")} />
                  )}
                </button>
              </div>
              {isOpen && (
                <div id={panelId} className="flex flex-col items-start gap-3 pb-3.5 pl-11 pr-4">
                  {s.description && <p className="max-w-md text-xs leading-relaxed text-muted">{s.description}</p>}
                  {(() => {
                    const cls = cn(
                      "group/act inline-flex h-8 items-center gap-2 rounded-control bg-primary pl-3 pr-1 text-[13px] font-medium text-primary-foreground ring-[3px] ring-primary/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_6px_16px_-8px_var(--color-primary)] transition-opacity hover:opacity-95",
                      "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
                    );
                    const inner = (
                      <>
                        <span>{s.actionLabel ?? "Mark as done"}</span>
                        <span aria-hidden className="inline-flex size-6 items-center justify-center rounded-[7px] bg-primary-foreground text-primary">
                          <ArrowRight className="size-3.5 transition-transform group-hover/act:translate-x-0.5 motion-reduce:transition-none" strokeWidth={2.25} />
                        </span>
                      </>
                    );
                    return s.actionHref ? (
                      <a href={s.actionHref} onClick={() => onAction?.(s)} className={cls}>
                        {inner}
                      </a>
                    ) : (
                      <button type="button" onClick={() => act(s, i)} className={cls}>
                        {inner}
                      </button>
                    );
                  })()}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {allDone && (
        <p role="status" className="px-2.5 pb-1 pt-2.5 text-xs text-muted">
          <span className="font-medium text-success">All set.</span> You can dismiss this card.
        </p>
      )}
    </section>
  );
}
