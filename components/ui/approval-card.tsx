"use client";

import * as React from "react";
import { Check, CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export type ApprovalQuestion = {
  question: string;
  options: string[];
  /** Let the person pick more than one option. */
  multiple?: boolean;
};

/** Questions an agent asks before it acts, one at a time. */
export function ApprovalCard({
  questions,
  onComplete,
  className,
}: {
  questions: ApprovalQuestion[];
  onComplete?: (answers: (string[] | null)[]) => void;
  className?: string;
}) {
  const [step, setStep] = React.useState(0);
  const [answers, setAnswers] = React.useState<(string[] | null)[]>(() => questions.map(() => []));
  const done = step >= questions.length;
  const q = questions[Math.min(step, questions.length - 1)];
  const picked = answers[step] ?? [];

  function toggle(option: string) {
    setAnswers((prev) => {
      const next = [...prev];
      const cur = next[step] ?? [];
      next[step] = q.multiple ? (cur.includes(option) ? cur.filter((o) => o !== option) : [...cur, option]) : [option];
      return next;
    });
  }

  function advance(skip: boolean) {
    const next = [...answers];
    if (skip) next[step] = null;
    setAnswers(next);
    if (step + 1 >= questions.length) onComplete?.(next);
    setStep(step + 1);
  }

  return (
    <div className={cn("w-full max-w-md rounded-ui bg-surface p-1.5 text-[13px] shadow-ui", className)}>
      {done ? (
        <div className="flex items-center gap-2.5 px-3 py-3">
          <span className="flex size-5 items-center justify-center rounded-full bg-success text-white">
            <Check className="size-3" strokeWidth={3} />
          </span>
          <span className="font-medium">Thanks, carrying on with your answers.</span>
          <button type="button" onClick={() => setStep(0)} className="ml-auto rounded-control text-xs text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            Edit
          </button>
        </div>
      ) : (
        <>
          <p className="px-3 pt-2.5 pb-2 font-medium">{q.question}</p>
          <div role={q.multiple ? "group" : "radiogroup"} aria-label={q.question} className="flex flex-col gap-0.5">
            {q.options.map((o, i) => {
              const on = picked.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  role={q.multiple ? "checkbox" : "radio"}
                  aria-checked={on}
                  onClick={() => toggle(o)}
                  className={cn(
                    "flex items-center gap-3 rounded-[calc(var(--radius)-6px)] px-3 py-2 text-left transition-colors",
                    on ? "bg-accent/10 text-foreground" : "hover:bg-surface-2",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-[6px] font-mono text-[10px] tabular-nums transition-colors",
                      on ? "bg-accent text-accent-foreground" : "bg-surface-2 text-muted",
                    )}
                  >
                    {on ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                  </span>
                  {o}
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 flex items-center gap-2 border-t border-border px-1.5 pt-2 pb-0.5">
            <span className="px-1.5 text-xs text-muted tabular-nums">
              {step + 1} / {questions.length}
            </span>
            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => advance(true)}
                className="h-8 rounded-control px-3 text-xs font-medium text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Skip
              </button>
              <button
                type="button"
                disabled={!picked.length}
                onClick={() => advance(false)}
                className="inline-flex h-8 items-center gap-1.5 rounded-control bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
              >
                {step + 1 === questions.length ? "Done" : "Continue"}
                <CornerDownLeft className="size-3 opacity-60" aria-hidden />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
