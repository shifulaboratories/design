"use client";
/**
 * PricingTable: plan cards with a billing toggle, plus a full feature comparison matrix underneath.
 * Prices can differ per billing option ("Monthly" / "Yearly", or "Project" / "Retainer" for services).
 *
 * Use when: a pricing page needs more than three cards: a period switch and a row-by-row "what's included" grid.
 * For a simple three-card section with no toggle, use Pricing instead.
 *
 * Usage:
 *   <PricingTable
 *     periods={[{ id: "mo", label: "Monthly" }, { id: "yr", label: "Yearly", note: "2 months free" }]}
 *     plans={[{ name: "Team", price: { mo: "$40", yr: "$400" }, suffix: { mo: "/mo", yr: "/yr" }, cta: { label: "Start", href: "/start" } }]}
 *     groups={[{ title: "Core", rows: [{ label: "Seats", values: ["3", "10"] }] }]}
 *   />
 */
import * as React from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export type PricingPeriod = { id: string; label: string; /** Small chip beside the label, like "Save 20%". */ note?: string };

export type PricingPlan = {
  name: string;
  description?: string;
  /** One price string, or one per period id. */
  price: string | Record<string, string>;
  /** Text after the price, like "/mo"; one string or one per period id. */
  suffix?: string | Record<string, string>;
  /** Short highlights shown on the card. */
  highlights?: string[];
  cta: { label: string; href: string };
  featured?: boolean;
  /** Chip on a featured plan. Defaults to "Most picked". */
  badge?: string;
};

export type PricingRow = {
  label: string;
  hint?: string;
  /** One value per plan: true shows a check, false a dash, a string is printed. */
  values: (boolean | string)[];
};

export type PricingGroup = { title: string; rows: PricingRow[] };

export type PricingTableProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  periods?: PricingPeriod[];
  defaultPeriod?: string;
  plans: PricingPlan[];
  groups?: PricingGroup[];
  /** Line under the matrix, like tax or contract terms. */
  footnote?: string;
  className?: string;
};

/** A string applies to every period; a map only to the periods it names. */
const pick = (v: string | Record<string, string> | undefined, period: string) =>
  v === undefined || typeof v === "string" ? v : v[period];

function Cell({ value }: { value: boolean | string }) {
  if (value === true) return <Check className="mx-auto size-4 text-accent" strokeWidth={2.5} aria-label="Included" />;
  if (value === false) return <Minus className="mx-auto size-4 text-muted/50" aria-label="Not included" />;
  return <span className="tabular-nums">{value}</span>;
}

export function PricingTable({
  eyebrow,
  title,
  description,
  periods = [],
  defaultPeriod,
  plans,
  groups = [],
  footnote,
  className,
}: PricingTableProps) {
  const [period, setPeriod] = React.useState(defaultPeriod ?? periods[0]?.id ?? "");
  const cols = { gridTemplateColumns: `minmax(10rem,1.4fr) repeat(${plans.length}, minmax(7rem,1fr))` };

  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-20", className)}>
      {(eyebrow || title || description) && (
        <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center gap-4 text-center">
          {eyebrow && <p className="label text-muted">{eyebrow}</p>}
          {title && <h2 className="display text-3xl leading-[1.05] text-balance md:text-5xl">{title}</h2>}
          {description && <p className="max-w-xl text-[15px] leading-relaxed text-muted">{description}</p>}
        </div>
      )}

      {periods.length > 1 && (
        <div className="mb-8 flex justify-center">
          <div role="radiogroup" aria-label="Billing" className="inline-flex gap-1 rounded-pill bg-surface-2 p-1">
            {periods.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={period === p.id}
                onClick={() => setPeriod(p.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-pill px-4 text-[13px] font-medium transition-colors",
                  period === p.id ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
                )}
              >
                {p.label}
                {p.note && <span className="rounded-pill bg-success/12 px-1.5 py-px text-[11px] text-success">{p.note}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(15rem, 1fr))` }}>
        {plans.map((p) => (
          <div
            key={p.name}
            className={cn(
              "relative flex flex-col gap-5 rounded-ui border bg-surface p-6 shadow-ui",
              p.featured ? "border-accent ring-4 ring-accent/10" : "border-border",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-semibold tracking-tight">{p.name}</p>
              {p.featured && (
                <span className="rounded-pill bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">{p.badge ?? "Most picked"}</span>
              )}
            </div>
            <p className="flex items-baseline gap-1">
              <span className="display text-4xl tabular-nums">{pick(p.price, period) ?? "–"}</span>
              {p.suffix && <span className="text-sm text-muted">{pick(p.suffix, period)}</span>}
            </p>
            {p.description && <p className="text-[13px] leading-relaxed text-muted">{p.description}</p>}
            {p.highlights && p.highlights.length > 0 && (
              <ul className="flex flex-col gap-2 text-[13px]">
                {p.highlights.map((h) => (
                  <li key={h} className="flex gap-2">
                    <Check className="mt-0.5 size-3.5 shrink-0 text-accent" strokeWidth={2.5} aria-hidden />
                    {h}
                  </li>
                ))}
              </ul>
            )}
            <a
              href={p.cta.href}
              className={cn(
                "mt-auto inline-flex h-10 items-center justify-center rounded-control px-4 text-sm font-medium transition-opacity hover:opacity-90",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                p.featured ? "bg-primary text-primary-foreground" : "bg-surface-2 text-foreground",
              )}
            >
              {p.cta.label}
            </a>
          </div>
        ))}
      </div>

      {groups.length > 0 && (
        <div className="mt-14 overflow-x-auto">
          <div role="table" aria-label="Compare plans" className="min-w-[36rem] text-[13px]">
            <div role="row" className="sticky top-0 grid border-b border-border bg-background py-3" style={cols}>
              <span role="columnheader" className="label text-muted">Compare</span>
              {plans.map((p) => (
                <span role="columnheader" key={p.name} className={cn("text-center font-semibold", p.featured && "text-accent")}>
                  {p.name}
                </span>
              ))}
            </div>
            {groups.map((g) => (
              <div role="rowgroup" key={g.title}>
                <div role="row" className="pt-6 pb-2">
                  <span role="rowheader" className="label text-muted">{g.title}</span>
                </div>
                {g.rows.map((r) => (
                  <div role="row" key={r.label} className="grid items-center border-b border-border py-3" style={cols}>
                    <span role="rowheader" className="flex flex-col pr-4">
                      {r.label}
                      {r.hint && <span className="text-xs text-muted">{r.hint}</span>}
                    </span>
                    {plans.map((p, i) => (
                      <span role="cell" key={p.name} className="text-center">
                        <Cell value={r.values[i] ?? false} />
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
      {footnote && <p className="mt-6 text-center text-xs text-muted">{footnote}</p>}
    </section>
  );
}
