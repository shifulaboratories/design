/**
 * TeamCapacity: a people × weeks grid of booked hours against each person's capacity. Cells are tinted by load
 * (light, healthy, full, over), with a team total row and a legend, so over-booking stands out before it happens.
 *
 * Use when: an agency, field-service or clinic team plans who has room for new work over the next few weeks,
 * or a resourcing dashboard shows utilisation.
 *
 * Usage:
 * ```tsx
 * <TeamCapacity
 *   weeks={["Dec 15", "Dec 22", "Dec 29", "Jan 5"]}
 *   members={[{ name: "Ana Ruiz", role: "Designer", capacity: 40, booked: [32, 44, 12, 0] }]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type CapacityMember = {
  name: string;
  role?: string;
  /** Hours available per week. */
  capacity: number;
  /** Hours booked per week, same order as `weeks`. */
  booked: number[];
};

export type TeamCapacityProps = {
  weeks: string[];
  members: CapacityMember[];
  title?: string;
  /** Unit label after numbers. Defaults to "h". */
  unit?: string;
  className?: string;
};

type Load = "light" | "healthy" | "full" | "over";

function loadOf(pct: number): Load {
  if (pct > 100) return "over";
  if (pct >= 90) return "full";
  if (pct >= 50) return "healthy";
  return "light";
}

const loadStyle: Record<Load, string> = {
  light: "bg-surface-2 text-muted",
  healthy: "bg-accent/12 text-accent",
  full: "bg-warning/16 text-warning",
  over: "bg-danger/14 text-danger",
};

const loadLabel: Record<Load, string> = { light: "Under 50%", healthy: "50–89%", full: "90–100%", over: "Over capacity" };

const tints = [
  "bg-[#fde4e4] text-[#b42318]",
  "bg-[#dde8fd] text-[#1d4ed8]",
  "bg-[#dcf3e4] text-[#15803d]",
  "bg-[#ede4fd] text-[#6d28d9]",
  "bg-[#fdebd8] text-[#c2410c]",
  "bg-[#d8f1f4] text-[#0e7490]",
];

function tintFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % tints.length;
  return tints[h];
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function TeamCapacity({ weeks, members, title = "Team capacity", unit = "h", className }: TeamCapacityProps) {
  const totalCap = members.reduce((n, m) => n + m.capacity, 0);
  const totals = weeks.map((_, w) => members.reduce((n, m) => n + (m.booked[w] ?? 0), 0));
  const cols = { gridTemplateColumns: `minmax(10rem,1.4fr) repeat(${weeks.length}, minmax(4.25rem,1fr))` };

  return (
    <section className={cn("w-full max-w-3xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)} aria-label={title}>
      <header className="flex items-baseline justify-between gap-3 px-2.5 pt-1.5 pb-2.5">
        <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>
        <span className="text-xs text-muted">
          {members.length} people · {totalCap}
          {unit}/week
        </span>
      </header>
      <div className="overflow-x-auto rounded-ui border border-border bg-surface shadow-ui">
        <div role="table" aria-label={title} className="min-w-[34rem]">
          <div role="row" className="grid items-center gap-1.5 border-b border-border px-3 py-2 text-xs text-muted" style={cols}>
            <span role="columnheader">Person</span>
            {weeks.map((w) => (
              <span key={w} role="columnheader" className="text-center">
                {w}
              </span>
            ))}
          </div>
          {members.map((m) => (
            <div key={m.name} role="row" className="grid items-center gap-1.5 border-b border-border px-3 py-2" style={cols}>
              <div role="rowheader" className="flex min-w-0 items-center gap-2.5">
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold", tintFor(m.name))} aria-hidden>
                  {initials(m.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{m.name}</p>
                  <p className="truncate text-[11px] text-muted">
                    {m.role ? `${m.role} · ` : ""}
                    {m.capacity}
                    {unit}
                  </p>
                </div>
              </div>
              {weeks.map((w, i) => {
                const h = m.booked[i] ?? 0;
                const pct = m.capacity ? (h / m.capacity) * 100 : 0;
                const load = loadOf(pct);
                return (
                  <span
                    key={w}
                    role="cell"
                    title={`${m.name}, week of ${w}: ${h}${unit} of ${m.capacity}${unit} (${Math.round(pct)}%)`}
                    className={cn("rounded-[8px] py-2 text-center text-[12.5px] font-semibold tabular-nums", loadStyle[load])}
                  >
                    {Math.round(pct)}%<span className="block text-[10px] font-normal opacity-80">{h}{unit}</span>
                  </span>
                );
              })}
            </div>
          ))}
          <div role="row" className="grid items-center gap-1.5 px-3 py-2" style={cols}>
            <span role="rowheader" className="text-xs font-medium text-muted">Team</span>
            {totals.map((t, i) => (
              <span key={weeks[i]} role="cell" className="text-center text-xs font-semibold tabular-nums">
                {totalCap ? Math.round((t / totalCap) * 100) : 0}%
              </span>
            ))}
          </div>
        </div>
      </div>
      <footer className="flex flex-wrap gap-x-4 gap-y-1 px-2.5 pt-2.5 pb-1 text-xs text-muted">
        {(Object.keys(loadStyle) as Load[]).map((l) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-[3px]", loadStyle[l])} aria-hidden />
            {loadLabel[l]}
          </span>
        ))}
      </footer>
    </section>
  );
}
