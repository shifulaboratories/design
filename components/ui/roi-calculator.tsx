"use client";
/**
 * RoiCalculator: sliders for team size, hours spent on a manual task, hourly cost and how much
 * automation takes over; shows hours and money saved a year, payback time and a CTA.
 *
 * Use when: a services or automation page should let a buyer put their own numbers in before they book a call.
 *
 * Usage:
 *   <RoiCalculator
 *     title="What is manual work costing you?"
 *     projectCost={6000}
 *     cta={{ label: "Book a call", href: "/book" }}
 *   />
 */
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type RoiInput = {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  /** Formats the current value, like (v) => `${v} hrs`. */
  format?: (v: number) => string;
};

export type RoiCalculatorProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  /** Override the four sliders' ranges and defaults. */
  people?: Partial<RoiInput>;
  hours?: Partial<RoiInput>;
  rate?: Partial<RoiInput>;
  automated?: Partial<RoiInput>;
  /** One-off cost of the build, used for payback. Omit to hide payback. */
  projectCost?: number;
  /** ISO currency code. */
  currency?: string;
  cta?: { label: string; href: string };
  /** Small print under the results. */
  footnote?: string;
  className?: string;
};

const WEEKS = 48;

export function RoiCalculator({
  eyebrow = "ROI calculator",
  title = "What is manual work costing you?",
  description,
  people,
  hours,
  rate,
  automated,
  projectCost,
  currency = "USD",
  cta,
  footnote = "Assumes 48 working weeks a year. Your numbers stay in your browser.",
  className,
}: RoiCalculatorProps) {
  const money = React.useMemo(
    () => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }),
    [currency],
  );
  const num = React.useMemo(() => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }), []);

  const inputs: Record<"people" | "hours" | "rate" | "automated", RoiInput> = {
    people: { label: "People doing this work", min: 1, max: 50, value: 4, format: (v) => `${v}`, ...people },
    hours: { label: "Hours each spends a week", min: 1, max: 40, value: 8, format: (v) => `${v} hrs`, ...hours },
    rate: { label: "Loaded hourly cost", min: 15, max: 200, step: 5, value: 45, format: (v) => money.format(v), ...rate },
    automated: { label: "Share we can automate", min: 10, max: 90, step: 5, value: 60, format: (v) => `${v}%`, ...automated },
  };

  const [values, setValues] = React.useState(() => ({
    people: inputs.people.value,
    hours: inputs.hours.value,
    rate: inputs.rate.value,
    automated: inputs.automated.value,
  }));

  const hoursYear = values.people * values.hours * WEEKS * (values.automated / 100);
  const saved = hoursYear * values.rate;
  const paybackMonths = projectCost && saved > 0 ? (projectCost / saved) * 12 : undefined;
  const id = React.useId();

  return (
    <section className={cn("mx-auto w-full max-w-5xl px-5 py-20", className)}>
      <div className="grid overflow-hidden rounded-ui border border-border bg-surface shadow-ui md:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-7 p-6 md:p-10">
          <div className="flex flex-col gap-3">
            {eyebrow && <p className="label text-muted">{eyebrow}</p>}
            <h2 className="display text-2xl leading-[1.1] text-balance md:text-3xl">{title}</h2>
            {description && <p className="text-[14px] leading-relaxed text-muted">{description}</p>}
          </div>
          {(Object.keys(inputs) as (keyof typeof inputs)[]).map((k) => {
            const inp = inputs[k];
            const v = values[k];
            const pct = ((v - inp.min) / (inp.max - inp.min)) * 100;
            return (
              <div key={k} className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-[13px]">
                  <label htmlFor={`${id}-${k}`}>{inp.label}</label>
                  <output htmlFor={`${id}-${k}`} className="rounded-pill bg-surface-2 px-2 py-0.5 font-medium tabular-nums">
                    {inp.format ? inp.format(v) : v}
                  </output>
                </div>
                <input
                  id={`${id}-${k}`}
                  type="range"
                  min={inp.min}
                  max={inp.max}
                  step={inp.step ?? 1}
                  value={v}
                  onChange={(e) => setValues((s) => ({ ...s, [k]: Number(e.target.value) }))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-surface [&::-moz-range-thumb]:shadow-[0_0_0_2px_var(--accent)] [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-surface [&::-webkit-slider-thumb]:shadow-[0_0_0_2px_var(--accent)]"
                  style={{ background: `linear-gradient(to right, var(--accent) ${pct}%, var(--surface-2) ${pct}%)` }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-6 bg-surface-2/70 p-6 md:p-10" aria-live="polite">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted">Saved a year</span>
            <span className="display text-5xl tabular-nums md:text-6xl">{money.format(saved)}</span>
          </div>
          <dl className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1 rounded-control bg-surface p-3 shadow-ui">
              <dt className="text-[11px] text-muted">Hours back a year</dt>
              <dd className="text-xl font-semibold tabular-nums">{num.format(hoursYear)}</dd>
            </div>
            <div className="flex flex-col gap-1 rounded-control bg-surface p-3 shadow-ui">
              <dt className="text-[11px] text-muted">Per person a week</dt>
              <dd className="text-xl font-semibold tabular-nums">
                {num.format(values.hours * (values.automated / 100))} hrs
              </dd>
            </div>
            {paybackMonths !== undefined && (
              <div className="col-span-2 flex items-center justify-between gap-2 rounded-control bg-surface p-3 shadow-ui">
                <dt className="text-[11px] text-muted">Pays for itself in</dt>
                <dd className="text-sm font-semibold tabular-nums">
                  {paybackMonths < 1 ? "under a month" : `${num.format(Math.ceil(paybackMonths))} months`}
                </dd>
              </div>
            )}
          </dl>
          {cta && (
            <a
              href={cta.href}
              className="group mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {cta.label}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </a>
          )}
          {footnote && <p className="text-[11px] leading-relaxed text-muted">{footnote}</p>}
        </div>
      </div>
    </section>
  );
}
