"use client";
/**
 * AutomationRule: one automation read as a sentence of stacked blocks: When (trigger), If (conditions), Then (actions),
 * each with an app tile, a label and a detail line, plus an on/off switch and run stats in the header.
 *
 * Use when: showing or explaining a single automation, such as a rule list in settings, a recipe detail page,
 * or a "here's what we'd automate for you" block on a consulting or landing page. For a drag-and-drop canvas, use a workflow builder instead.
 *
 * Usage:
 * ```tsx
 * <AutomationRule
 *   name="New lead to CRM"
 *   steps={[
 *     { kind: "trigger", app: "Typeform", label: "Form submitted", detail: "Quote request form" },
 *     { kind: "condition", label: "Budget is over $5,000" },
 *     { kind: "action", app: "HubSpot", label: "Create deal", detail: "Stage: New lead" },
 *   ]}
 *   runs="1,284 runs"
 *   lastRun="4 min ago"
 * />
 * ```
 */
import * as React from "react";
import { Clock, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export type AutomationStepKind = "trigger" | "condition" | "action";

export type AutomationStep = {
  kind: AutomationStepKind;
  /** App or system name; shown as an initials tile. Omit for plain logic steps. */
  app?: string;
  label: string;
  detail?: string;
};

export type AutomationRuleProps = {
  name: string;
  steps: AutomationStep[];
  /** Short run count, like "1,284 runs". */
  runs?: string;
  /** Relative time of the last run, like "4 min ago". */
  lastRun?: string;
  enabled?: boolean;
  defaultEnabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
  className?: string;
};

const kindMeta: Record<AutomationStepKind, { word: string; chip: string }> = {
  trigger: { word: "When", chip: "bg-accent/12 text-accent" },
  condition: { word: "If", chip: "bg-warning/14 text-warning" },
  action: { word: "Then", chip: "bg-success/12 text-success" },
};

const tints = [
  "bg-[#fde4e4] text-[#b42318]",
  "bg-[#dde8fd] text-[#1d4ed8]",
  "bg-[#dcf3e4] text-[#166534]",
  "bg-[#ede4fd] text-[#6d28d9]",
  "bg-[#fdebd8] text-[#9a3412]",
  "bg-[#d8f1f4] text-[#0e7490]",
];

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % tints.length;
  return tints[h];
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

export function AutomationRule({
  name,
  steps,
  runs,
  lastRun,
  enabled,
  defaultEnabled = true,
  onEnabledChange,
  className,
}: AutomationRuleProps) {
  const [inner, setInner] = React.useState(defaultEnabled);
  const on = enabled ?? inner;

  function toggle() {
    setInner(!on);
    onEnabledChange?.(!on);
  }

  return (
    <section
      className={cn("w-full max-w-md rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}
      aria-label={`Automation: ${name}`}
    >
      <header className="flex items-center justify-between gap-3 px-2.5 pt-1.5 pb-2.5">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 truncate text-[14px] font-semibold tracking-tight">
            <Zap className={cn("size-3.5 shrink-0", on ? "text-accent" : "text-muted")} aria-hidden />
            {name}
          </h3>
          {(runs || lastRun) && (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted tabular-nums">
              {runs}
              {runs && lastRun && <span aria-hidden>·</span>}
              {lastRun && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3" aria-hidden />
                  {lastRun}
                </span>
              )}
            </p>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={on ? "Turn automation off" : "Turn automation on"}
          onClick={toggle}
          className={cn(
            "relative inline-flex h-5 w-9 shrink-0 items-center rounded-pill transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            on ? "bg-success" : "bg-border",
          )}
        >
          <span
            className={cn(
              "absolute size-4 rounded-pill bg-white shadow-sm transition-transform",
              on ? "translate-x-[18px]" : "translate-x-[2px]",
            )}
          />
        </button>
      </header>
      <ol className={cn("flex flex-col transition-opacity", !on && "opacity-60")}>
        {steps.map((s, i) => {
          const meta = kindMeta[s.kind];
          const showWord = i === 0 || steps[i - 1].kind !== s.kind;
          return (
            <li key={i} className="flex flex-col items-stretch">
              {i > 0 && <span className="mx-auto h-3 w-px bg-border" aria-hidden />}
              <div className="flex items-center gap-3 rounded-ui border border-border bg-surface px-3 py-2.5 shadow-ui">
                <span
                  className={cn(
                    "w-11 shrink-0 rounded-pill py-0.5 text-center text-[11px] font-semibold",
                    showWord ? meta.chip : "text-muted",
                  )}
                >
                  {showWord ? meta.word : "and"}
                </span>
                {s.app && (
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-[8px] text-[10px] font-bold",
                      tintFor(s.app),
                    )}
                    title={s.app}
                    aria-hidden
                  >
                    {initials(s.app)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">
                    {s.app && <span className="sr-only">{s.app}: </span>}
                    {s.label}
                  </p>
                  {s.detail && <p className="truncate text-xs text-muted">{s.detail}</p>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
