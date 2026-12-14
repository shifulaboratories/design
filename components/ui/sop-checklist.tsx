"use client";
/**
 * SopChecklist: a standard operating procedure run as a checklist. Sections of numbered steps, each with an
 * optional role chip, a "required" marker and expandable how-to detail, plus a progress bar and a review stamp.
 *
 * Use when: a team follows the same procedure every time (new client onboarding, job closeout, month-end close,
 * patient intake) and needs to tick steps off and see what is left.
 *
 * Usage:
 * ```tsx
 * <SopChecklist
 *   title="New client onboarding"
 *   owner="Ops"
 *   reviewed="Reviewed 3 Dec"
 *   sections={[
 *     { title: "Before kickoff", steps: [
 *       { id: "a", label: "Send welcome email", role: "Account lead", required: true, detail: "Use the Welcome v3 template." },
 *     ] },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SopStep = {
  id: string;
  label: string;
  /** How-to text shown when the step is expanded. */
  detail?: string;
  /** Who does it, like "Dispatcher". */
  role?: string;
  required?: boolean;
  done?: boolean;
};

export type SopSection = { title: string; steps: SopStep[] };

export type SopChecklistProps = {
  title: string;
  sections: SopSection[];
  owner?: string;
  /** Review stamp, like "Reviewed 3 Dec by Dana". */
  reviewed?: string;
  onToggle?: (id: string, done: boolean) => void;
  className?: string;
};

export function SopChecklist({ title, sections, owner, reviewed, onToggle, className }: SopChecklistProps) {
  const all = sections.flatMap((s) => s.steps);
  const [done, setDone] = React.useState<Record<string, boolean>>(() => Object.fromEntries(all.map((s) => [s.id, !!s.done])));
  const [open, setOpen] = React.useState<string | null>(null);
  const count = all.filter((s) => done[s.id]).length;
  const requiredLeft = all.filter((s) => s.required && !done[s.id]).length;
  const pct = all.length ? (count / all.length) * 100 : 0;
  const numberOf = new Map(all.map((s, i) => [s.id, i + 1]));

  function toggle(id: string) {
    const next = !done[id];
    setDone((d) => ({ ...d, [id]: next }));
    onToggle?.(id, next);
  }

  return (
    <section className={cn("w-full max-w-xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)} aria-label={title}>
      <header className="px-2.5 pt-1.5 pb-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
          <span className="text-xs text-muted tabular-nums">
            {count}/{all.length} done
          </span>
        </div>
        <div className="mt-2 h-1.5 rounded-pill bg-background/70" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
          <div className={cn("h-full rounded-pill transition-[width]", pct === 100 ? "bg-success" : "bg-accent")} style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-muted">
          {[owner && `Owner: ${owner}`, reviewed, requiredLeft ? `${requiredLeft} required left` : "All required steps done"]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>
      <div className="flex flex-col gap-1.5">
        {sections.map((sec) => (
          <div key={sec.title} className="overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
            <h4 className="border-b border-border px-3.5 py-2 text-[11px] font-semibold tracking-wide text-muted uppercase">{sec.title}</h4>
            <ol className="divide-y divide-border">
              {sec.steps.map((s) => {
                const n = numberOf.get(s.id);
                const isDone = !!done[s.id];
                const isOpen = open === s.id;
                return (
                  <li key={s.id} className="px-3.5 py-2.5">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isDone}
                        aria-label={`Step ${n}: ${s.label}`}
                        onClick={() => toggle(s.id)}
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-[6px] border text-[10px] font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                          isDone ? "border-success bg-success text-white" : "border-border text-muted hover:border-muted",
                        )}
                      >
                        {isDone ? <Check className="size-3" strokeWidth={3} aria-hidden /> : n}
                      </button>
                      <span className={cn("min-w-0 flex-1 text-[13px]", isDone && "text-muted line-through")}>
                        {s.label}
                        {s.required && !isDone && (
                          <span className="ml-1 text-danger" title="Required">
                            *<span className="sr-only"> required</span>
                          </span>
                        )}
                      </span>
                      {s.role && <span className="hidden shrink-0 rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] text-muted sm:inline">{s.role}</span>}
                      {s.detail && (
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-label={isOpen ? "Hide how-to" : "Show how-to"}
                          onClick={() => setOpen(isOpen ? null : s.id)}
                          className="rounded-full p-1 text-muted hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          <ChevronDown className={cn("size-3.5 transition-transform", isOpen && "rotate-180")} aria-hidden />
                        </button>
                      )}
                    </div>
                    {s.detail && isOpen && <p className="mt-2 ml-8 rounded-[8px] bg-surface-2 px-3 py-2 text-[12.5px] leading-relaxed text-muted">{s.detail}</p>}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
