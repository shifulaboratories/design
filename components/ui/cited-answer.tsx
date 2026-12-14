"use client";
/**
 * CitedAnswer: an AI answer card with the question, an answer paragraph with numbered citation chips, the cited sources and a review footer.
 *
 * Use when: an AI feature answers from documents and you need to show where each claim came from, so a person can check it.
 *
 * Usage:
 * ```tsx
 * <CitedAnswer
 *   question="Is the roof covered for hail?"
 *   answer="Yes, hail is a covered peril [1], with a separate 2% deductible [2]."
 *   sources={[{ title: "Policy HO-3.pdf", ref: "p. 14" }, { title: "Declarations.pdf", ref: "p. 2" }]}
 * />
 * ```
 * Write citations in `answer` as [n], where n is the 1-based index into `sources`.
 */
import * as React from "react";
import { FileText, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type CitedSource = {
  /** File or document name. */
  title: string;
  /** Location in the document, like "p. 14 · lines 3–9". */
  ref?: string;
  /** Short quoted excerpt. */
  snippet?: string;
  href?: string;
};

export type CitedAnswerAction = { label: string; icon?: React.ReactNode; onClick?: () => void };

export type CitedAnswerProps = {
  question: string;
  /** Answer text; "[1]", "[2]" … become citation chips. */
  answer: string;
  sources: CitedSource[];
  /** Small label over the answer. */
  label?: string;
  reviewer?: { name: string; role?: string };
  /** Pre-formatted, e.g. "Reviewed 2:14 pm". */
  timestamp?: string;
  actions?: CitedAnswerAction[];
  className?: string;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function CitedAnswer({
  question,
  answer,
  sources,
  label = "Answer",
  reviewer,
  timestamp,
  actions,
  className,
}: CitedAnswerProps) {
  const [active, setActive] = React.useState<number | null>(null);
  const baseId = React.useId();
  const parts = answer.split(/(\[\d+\])/g);

  return (
    <article className={cn("w-full max-w-xl rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5", className)}>
      <div className="flex flex-col gap-3 rounded-ui border border-border bg-surface p-4 shadow-ui sm:p-5">
        <p className="self-end rounded-ui rounded-br-md bg-surface-2 px-3 py-2 text-[13px] text-foreground">{question}</p>
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted">
            <span aria-hidden className="flex size-5 items-center justify-center rounded-md bg-accent/12 text-accent">
              <Sparkles className="size-3" />
            </span>
            {label}
          </p>
          <p className="text-sm leading-relaxed text-foreground">
            {parts.map((part, i) => {
              const m = /^\[(\d+)\]$/.exec(part);
              if (!m) return <React.Fragment key={i}>{part}</React.Fragment>;
              const n = Number(m[1]);
              const src = sources[n - 1];
              if (!src) return <React.Fragment key={i}>{part}</React.Fragment>;
              return (
                <a
                  key={i}
                  href={`#${baseId}-src-${n}`}
                  onMouseEnter={() => setActive(n)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(n)}
                  onBlur={() => setActive(null)}
                  aria-label={`Source ${n}: ${src.title}${src.ref ? `, ${src.ref}` : ""}`}
                  className={cn(
                    "mx-0.5 inline-flex h-4 min-w-4 -translate-y-px items-center justify-center rounded-[5px] px-1 align-middle text-[10px] font-semibold tabular-nums no-underline transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                    active === n ? "bg-accent text-accent-foreground" : "bg-accent/12 text-accent",
                  )}
                >
                  {n}
                </a>
              );
            })}
          </p>
        </div>
      </div>

      <ol className="mt-1.5 flex flex-col gap-1.5" aria-label="Sources">
        {sources.map((s, i) => {
          const n = i + 1;
          const inner = (
            <>
              <span aria-hidden className="relative flex size-7 shrink-0 items-center justify-center rounded-md bg-accent/12 text-accent">
                <FileText className="size-3.5" />
                <span className="absolute -right-1 -bottom-1 flex size-3.5 items-center justify-center rounded-full bg-surface text-[9px] font-semibold text-foreground tabular-nums ring-1 ring-border">
                  {n}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="truncate text-[13px] font-medium text-foreground">{s.title}</span>
                  {s.ref && <span className="shrink-0 text-xs text-muted tabular-nums">{s.ref}</span>}
                </span>
                {s.snippet && <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-muted">“{s.snippet}”</span>}
              </span>
            </>
          );
          const cls = cn(
            "flex items-start gap-3 rounded-control border bg-surface px-3 py-2.5 shadow-ui transition-colors",
            active === n ? "border-accent/50" : "border-border",
          );
          return (
            <li key={i} id={`${baseId}-src-${n}`} className="scroll-mt-4">
              {s.href ? (
                <a href={s.href} className={cn(cls, "hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-accent")}>
                  {inner}
                </a>
              ) : (
                <div className={cls}>{inner}</div>
              )}
            </li>
          );
        })}
      </ol>

      {(reviewer || timestamp || actions?.length) && (
        <footer className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2.5 pt-2.5 pb-1">
          {reviewer && (
            <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success/12 text-[10px] font-semibold text-success">
              {initials(reviewer.name)}
            </span>
          )}
          <p className="mr-auto min-w-0 text-xs text-muted">
            {reviewer && (
              <>
                Reviewed by <span className="font-medium text-foreground">{reviewer.name}</span>
                {reviewer.role && <span> · {reviewer.role}</span>}
              </>
            )}
            {reviewer && timestamp && <span> · </span>}
            {timestamp && <time className="tabular-nums">{timestamp}</time>}
          </p>
          {actions && actions.length > 0 && (
            <div className="flex gap-1">
              {actions.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={a.onClick}
                  className="inline-flex h-7 items-center gap-1.5 rounded-control border border-border bg-surface px-2.5 text-xs font-medium text-foreground shadow-ui transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent [&>svg]:size-3.5"
                >
                  {a.icon}
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </footer>
      )}
    </article>
  );
}
