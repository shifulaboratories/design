/**
 * BalanceCard: an account balance with smaller cents, the change over a period, a sparkline and money-in / money-out totals.
 *
 * Use when: a finance, billing or accounting view leads with one balance and needs to show how it moved.
 *
 * Usage:
 * ```tsx
 * <BalanceCard
 *   label="Operating account"
 *   amount={248_310.42}
 *   change={12_904.1}
 *   period="vs last 30 days"
 *   points={[210, 214, 209, 226, 231, 228, 240, 248]}
 *   moneyIn={96_420}
 *   moneyOut={83_515.9}
 * />
 * ```
 */
import * as React from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

function formatMoney(value: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2 }).format(value);
}

/** A small line chart with a soft fill. Points are drawn left to right, scaled to fit. */
export function Sparkline({
  points,
  tone = "success",
  className,
}: {
  points: number[];
  tone?: "success" | "danger" | "accent" | "foreground";
  className?: string;
}) {
  const id = React.useId();
  if (points.length < 2) return null;
  const w = 240;
  const h = 56;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const xy = points.map((p, i) => [(i / (points.length - 1)) * w, h - 4 - ((p - min) / span) * (h - 8)] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = xy[xy.length - 1];
  const color = { success: "text-success", danger: "text-danger", accent: "text-accent", foreground: "text-foreground" }[tone];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn("h-14 w-full overflow-visible", color, className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="2.5" fill="currentColor" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function BalanceCard({
  label,
  amount,
  change,
  period = "vs last 30 days",
  points,
  moneyIn,
  moneyOut,
  currency = "USD",
  locale = "en-US",
  asOf,
  className,
}: {
  label: string;
  amount: number;
  /** Change over the period, in the same currency. */
  change?: number;
  period?: string;
  points?: number[];
  moneyIn?: number;
  moneyOut?: number;
  currency?: string;
  locale?: string;
  /** e.g. "Updated 9:41 AM". */
  asOf?: string;
  className?: string;
}) {
  const full = formatMoney(amount, currency, locale);
  const cut = full.lastIndexOf(new Intl.NumberFormat(locale).formatToParts(1.1).find((p) => p.type === "decimal")?.value ?? ".");
  const whole = cut > 0 ? full.slice(0, cut) : full;
  const cents = cut > 0 ? full.slice(cut) : "";
  const up = (change ?? 0) >= 0;

  return (
    <div className={cn("flex flex-col rounded-ui border border-border bg-surface shadow-ui", className)}>
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="label text-muted">{label}</p>
          {asOf && <p className="text-xs text-muted">{asOf}</p>}
        </div>
        <p className="display text-4xl tabular-nums">
          {whole}
          <span className="text-2xl text-muted">{cents}</span>
        </p>
        {change !== undefined && (
          <p className="flex items-center gap-2 text-sm">
            <span className={cn("font-mono font-medium tabular-nums", up ? "text-success" : "text-danger")}>
              {up ? "+" : "−"}
              {formatMoney(Math.abs(change), currency, locale)}
            </span>
            <span className="text-muted">{period}</span>
          </p>
        )}
        {points && <Sparkline points={points} tone={up ? "success" : "danger"} className="mt-1" />}
      </div>
      {(moneyIn !== undefined || moneyOut !== undefined) && (
        <dl className="grid grid-cols-2 border-t border-border">
          {[
            { k: "Money in", v: moneyIn, icon: ArrowDownLeft, tone: "text-success" },
            { k: "Money out", v: moneyOut, icon: ArrowUpRight, tone: "text-foreground" },
          ].map(({ k, v, icon: Icon, tone }, i) =>
            v === undefined ? null : (
              <div key={k} className={cn("flex flex-col gap-1 px-5 py-3.5", i === 1 && "border-l border-border")}>
                <dt className="flex items-center gap-1.5 text-xs text-muted">
                  <Icon className="size-3.5" aria-hidden />
                  {k}
                </dt>
                <dd className={cn("font-mono text-sm font-medium tabular-nums", tone)}>{formatMoney(v, currency, locale)}</dd>
              </div>
            ),
          )}
        </dl>
      )}
    </div>
  );
}
