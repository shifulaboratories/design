/**
 * PlanUsage: the current plan card (name, price, renewal date chip, Change plan / Upgrade buttons) above a grey tray of usage meters.
 *
 * Use when: a billing or settings page needs to show which plan an account is on and how close it is to each limit.
 *
 * Usage:
 * ```tsx
 * <PlanUsage
 *   plan="Growth"
 *   price="$79"
 *   interval="month"
 *   renewsOn="Jan 3, 2027"
 *   meters={[{ label: "Tracked events", used: 412000, limit: 500000, note: "Resets in 6 days" }]}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, CalendarDays, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export type UsageMeter = {
  label: string;
  used: number;
  limit: number;
  /** Appended after the numbers, e.g. "GB" or "seats". */
  unit?: string;
  /** Small muted note, e.g. "Resets in 6 days". */
  note?: string;
};

export type PlanUsageProps = {
  plan: string;
  /** Pre-formatted price, e.g. "$79". */
  price: string;
  /** Billing interval shown after the price. */
  interval?: string;
  /** Pre-formatted renewal date, shown in a chip. */
  renewsOn?: string;
  description?: string;
  meters: UsageMeter[];
  /** Tray heading above the meters. */
  usageTitle?: string;
  changePlanLabel?: string;
  upgradeLabel?: string;
  /** Render the buttons as links when set. */
  changePlanHref?: string;
  upgradeHref?: string;
  onChangePlan?: () => void;
  onUpgrade?: () => void;
  /** Format numbers; defaults to en-US grouping. */
  formatNumber?: (n: number) => string;
  className?: string;
};

const defaultFormat = (n: number) => n.toLocaleString("en-US");

function meterTone(pct: number) {
  if (pct >= 100) return { bar: "bg-danger", text: "text-danger", chip: "bg-danger/10 text-danger", label: "Limit reached" };
  if (pct >= 80) return { bar: "bg-warning", text: "text-warning", chip: "bg-warning/12 text-warning", label: "Near limit" };
  return { bar: "bg-accent", text: "text-foreground", chip: "", label: "" };
}

const outlineBtn =
  "inline-flex h-8 shrink-0 items-center justify-center rounded-control border border-border bg-surface px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const primaryBtn =
  "group/up inline-flex h-8 shrink-0 items-center justify-center gap-2 rounded-control bg-primary pl-3 pr-1 text-[13px] font-medium text-primary-foreground ring-[3px] ring-primary/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_6px_16px_-8px_var(--color-primary)] transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

function ActionButton({
  href,
  onClick,
  className,
  children,
}: {
  href?: string;
  onClick?: () => void;
  className: string;
  children: React.ReactNode;
}) {
  return href ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
}

export function PlanUsage({
  plan,
  price,
  interval = "month",
  renewsOn,
  description,
  meters,
  usageTitle = "Usage this cycle",
  changePlanLabel = "Change plan",
  upgradeLabel = "Upgrade",
  changePlanHref,
  upgradeHref,
  onChangePlan,
  onUpgrade,
  formatNumber = defaultFormat,
  className,
}: PlanUsageProps) {
  return (
    <section
      aria-label={`${plan} plan and usage`}
      className={cn("w-full rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)}
    >
      <div className="rounded-ui border border-border bg-surface p-4 shadow-ui sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-muted">Current plan</p>
              {renewsOn && (
                <span className="inline-flex items-center gap-1 rounded-pill border border-border bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-foreground tabular-nums">
                  <CalendarDays aria-hidden className="size-3 text-muted" />
                  Renews {renewsOn}
                </span>
              )}
            </div>
            <h3 className="display mt-1.5 text-2xl leading-none text-foreground">{plan}</h3>
            <p className="mt-2 text-[13px] text-muted">
              <span className="display text-xl text-foreground tabular-nums">{price}</span>
              <span className="ml-1">/ {interval}</span>
            </p>
            {description && <p className="mt-1.5 max-w-sm text-xs text-muted">{description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <ActionButton href={changePlanHref} onClick={onChangePlan} className={outlineBtn}>
              {changePlanLabel}
            </ActionButton>
            <ActionButton href={upgradeHref} onClick={onUpgrade} className={primaryBtn}>
              <span>{upgradeLabel}</span>
              <span
                aria-hidden
                className="inline-flex size-6 items-center justify-center rounded-[7px] bg-primary-foreground text-primary shadow-[0_1px_2px_rgb(0_0_0/0.12)]"
              >
                <ArrowRight className="size-3.5 transition-transform group-hover/up:translate-x-0.5 motion-reduce:transition-none" strokeWidth={2.25} />
              </span>
            </ActionButton>
          </div>
        </div>
      </div>

      <div className="px-2.5 pb-1 pt-3">
        <h4 className="text-xs font-medium text-muted">{usageTitle}</h4>
      </div>
      <ul className="grid gap-1.5 p-1 pt-1.5 sm:grid-cols-2">
        {meters.map((m) => {
          const pct = m.limit > 0 ? (m.used / m.limit) * 100 : 0;
          const tone = meterTone(pct);
          return (
            <li key={m.label} className="flex min-w-0 flex-col gap-2 rounded-ui border border-border bg-surface p-3.5 shadow-ui">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-medium text-foreground">{m.label}</p>
                {tone.label && (
                  <span className={cn("shrink-0 rounded-pill px-2 py-0.5 text-[11px] font-medium", tone.chip)}>{tone.label}</span>
                )}
              </div>
              <p className="text-xs text-muted tabular-nums">
                <span className={cn("text-[15px] font-semibold tracking-tight", tone.text)}>{formatNumber(m.used)}</span>
                {" / "}
                {formatNumber(m.limit)}
                {m.unit && ` ${m.unit}`}
              </p>
              <div
                role="meter"
                aria-label={m.label}
                aria-valuemin={0}
                aria-valuemax={m.limit}
                aria-valuenow={Math.min(m.used, m.limit)}
                aria-valuetext={`${formatNumber(m.used)} of ${formatNumber(m.limit)}${m.unit ? ` ${m.unit}` : ""} (${Math.round(pct)}%)`}
                className="h-1.5 w-full overflow-hidden rounded-pill bg-foreground/8"
              >
                <div className={cn("h-full rounded-pill transition-[width]", tone.bar)} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              {m.note && (
                <p className="flex items-center gap-1 text-[11px] text-muted">
                  <RotateCcw aria-hidden className="size-3" />
                  {m.note}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
