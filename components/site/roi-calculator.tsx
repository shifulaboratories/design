"use client";

import * as React from "react";
import { ArrowUpRight, Plus, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { CopyButton } from "@/components/site/copy-button";
import { computeRoi, roiSummary, SAMPLE_TASKS, type RoiTask } from "@/lib/roi";
import { CONSULT_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const CURRENCIES = { USD: "$", GBP: "£", EUR: "€", AUD: "A$", CAD: "C$" } as const;
type Currency = keyof typeof CURRENCIES;

const num = (v: string) => (v.trim() === "" ? 0 : Number(v));

function NumberInput({ value, onChange, className, ...props }: { value: number; onChange: (n: number) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <Input
      type="number"
      inputMode="decimal"
      min={0}
      value={Number.isFinite(value) ? value : ""}
      onChange={(e) => onChange(num(e.target.value))}
      className={cn("tabular-nums", className)}
      {...props}
    />
  );
}

let nextId = 100;

export function RoiCalculator() {
  const [tasks, setTasks] = React.useState<RoiTask[]>(SAMPLE_TASKS);
  const [hourlyCost, setHourlyCost] = React.useState(35);
  const [weeksPerYear, setWeeksPerYear] = React.useState(48);
  const [buildCost, setBuildCost] = React.useState(0);
  const [monthlyToolCost, setMonthlyToolCost] = React.useState(0);
  const [currency, setCurrency] = React.useState<Currency>("USD");

  const money = React.useCallback(
    (n: number) => `${CURRENCIES[currency]}${Math.round(n).toLocaleString("en-US")}`,
    [currency],
  );
  const input = { tasks, hourlyCost, weeksPerYear, buildCost, monthlyToolCost };
  const r = computeRoi(input);
  const maxHours = Math.max(1, ...r.tasks.map((t) => t.hoursPerWeek));

  const update = (id: string, patch: Partial<RoiTask>) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  return (
    <div className="grid gap-px border border-border bg-border lg:grid-cols-[1.4fr_1fr]">
      {/* Inputs */}
      <div className="flex min-w-0 flex-col gap-8 bg-background p-6 md:p-8">
        <div className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-medium">Repeat tasks</h2>
            <span className="label text-muted">{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
          </div>
          <p className="text-sm text-muted">
            List the jobs your team does over and over. Count across everyone: if three people each do it ten times, that&apos;s thirty a week.
          </p>
          <div className="flex flex-col gap-3">
            {tasks.map((t, i) => (
              <fieldset key={t.id} className="flex flex-col gap-3 border border-border p-4">
                <legend className="sr-only">Task {i + 1}</legend>
                <div className="flex items-center gap-2">
                  <Input
                    aria-label="Task name"
                    placeholder="e.g. Copy web leads into the CRM"
                    value={t.name}
                    onChange={(e) => update(t.id, { name: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setTasks((ts) => ts.filter((x) => x.id !== t.id))}
                    className="flex size-10 shrink-0 items-center justify-center border border-border text-muted transition-colors hover:border-foreground hover:text-foreground disabled:opacity-40"
                    aria-label={`Remove ${t.name || "task"}`}
                    disabled={tasks.length === 1}
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Times a week">
                    <NumberInput value={t.perWeek} onChange={(n) => update(t.id, { perWeek: n })} />
                  </Field>
                  <Field label="Minutes each">
                    <NumberInput value={t.minutes} onChange={(n) => update(t.id, { minutes: n })} />
                  </Field>
                  <Field label="Automatable %">
                    <NumberInput value={t.automatable} max={100} step={5} onChange={(n) => update(t.id, { automatable: n })} />
                  </Field>
                </div>
              </fieldset>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setTasks((ts) => [...ts, { id: `t${nextId++}`, name: "", perWeek: 10, minutes: 5, automatable: 70 }])}
            className={buttonVariants({ variant: "outline", className: "self-start" })}
          >
            <Plus className="size-4" /> Add a task
          </button>
        </div>

        <div className="flex flex-col gap-4 border-t border-border pt-8">
          <h2 className="text-xl font-medium">Your numbers</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Currency">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="h-10 w-full rounded-ui border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-accent"
              >
                {Object.keys(CURRENCIES).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Cost of an hour of staff time" hint="Wage plus overheads. If unsure, 1.3× the hourly wage.">
              <NumberInput value={hourlyCost} onChange={setHourlyCost} />
            </Field>
            <Field label="Working weeks a year">
              <NumberInput value={weeksPerYear} max={52} onChange={setWeeksPerYear} />
            </Field>
            <Field label="Monthly tool cost (optional)" hint="Subscriptions or hosting the automation needs.">
              <NumberInput value={monthlyToolCost} onChange={setMonthlyToolCost} />
            </Field>
            <Field label="One-off build cost (optional)" hint="Add a quote to see how fast it pays back." className="sm:col-span-2">
              <NumberInput value={buildCost} onChange={setBuildCost} />
            </Field>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="min-w-0 bg-surface">
      <div className="flex flex-col gap-8 p-6 md:p-8 lg:sticky lg:top-14">
        <div className="flex flex-col gap-1">
          <p className="label text-muted">Time back each year</p>
          <p className="display text-6xl tabular-nums md:text-7xl">
            {Math.round(r.savedHoursPerYear).toLocaleString("en-US")}
            <span className="ml-2 text-2xl text-muted">hours</span>
          </p>
          <p className="text-sm text-muted">
            That&apos;s {Math.round(r.daysPerYear).toLocaleString("en-US")} working days, or {r.savedHoursPerWeek.toFixed(1)} hours a week.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-px border border-border bg-border">
          <div className="flex flex-col gap-1 bg-background p-4">
            <dt className="label text-muted">Saved a year</dt>
            <dd className="display text-2xl tabular-nums">{money(r.grossSavingPerYear)}</dd>
          </div>
          <div className="flex flex-col gap-1 bg-background p-4">
            <dt className="label text-muted">{monthlyToolCost ? "After tools" : "A month"}</dt>
            <dd className="display text-2xl tabular-nums">{money(monthlyToolCost ? r.netSavingPerYear : r.grossSavingPerYear / 12)}</dd>
          </div>
          <div className="col-span-2 flex flex-col gap-1 bg-background p-4">
            <dt className="label text-muted">Payback</dt>
            <dd className="display text-2xl tabular-nums">
              {r.paybackMonths !== null
                ? `${r.paybackMonths < 1 ? "Under a month" : `${r.paybackMonths.toFixed(1)} months`}`
                : buildCost > 0
                  ? "Doesn't pay back"
                  : "Add a build cost"}
            </dd>
          </div>
        </dl>

        <div className="flex flex-col gap-3">
          <p className="label text-muted">Where the time goes</p>
          {r.tasks.map((t) => (
            <div key={t.id} className="flex flex-col gap-1.5">
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate">{t.name || "Untitled task"}</span>
                <span className="shrink-0 tabular-nums text-muted">{t.savedHoursPerWeek.toFixed(1)} of {t.hoursPerWeek.toFixed(1)} h/wk</span>
              </div>
              <div className="relative h-2 bg-border">
                <div className="absolute inset-y-0 left-0 bg-foreground/25" style={{ width: `${(t.hoursPerWeek / maxHours) * 100}%` }} />
                <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${(t.savedHoursPerWeek / maxHours) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-6">
          <p className="text-sm text-muted">
            Want to know what it would take to win this back? Bring these numbers to a call and we&apos;ll tell you what we&apos;d automate first.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={CONSULT_URL} className={buttonVariants({})}>
              Talk it through with Shifu <ArrowUpRight className="size-4" />
            </a>
            <CopyButton value={roiSummary(input, r, money)} label="Copy summary" className="h-10" />
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
