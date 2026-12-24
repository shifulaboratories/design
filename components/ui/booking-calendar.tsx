"use client";
/**
 * BookingCalendar: a scheduling widget. A month grid where days with open slots are highlighted, a column of
 * time slots for the chosen day, and a confirm bar. Includes the meeting title, length and time zone.
 * Pure date maths with no date library; dates are ISO "YYYY-MM-DD" strings so nothing shifts with time zones.
 *
 * Use when: customers book a call, appointment, site visit or service slot (a "book a consult" page,
 * a clinic or trades booking flow, or a client portal's scheduling tab).
 *
 * Usage:
 * ```tsx
 * <BookingCalendar
 *   title="Free 30-min consult"
 *   host="Shifu Lab"
 *   month="2026-12"
 *   today="2026-12-14"
 *   slots={{ "2026-12-16": ["09:00", "09:30", "14:00"], "2026-12-17": ["10:00"] }}
 *   onBook={(date, time) => createBooking(date, time)}
 * />
 * ```
 */
import * as React from "react";
import { CalendarCheck, ChevronLeft, ChevronRight, Clock, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

export type BookingCalendarProps = {
  /** Open times per day, keyed by ISO date ("2026-12-16"), values in 24h "HH:MM". */
  slots: Record<string, string[]>;
  /** Month shown first, as "YYYY-MM". Defaults to the month of the first open day. */
  month?: string;
  /** Today's ISO date; earlier days are disabled. Pass it from the server to avoid hydration mismatches. */
  today?: string;
  title?: string;
  host?: string;
  /** Meeting length label, like "30 min". */
  duration?: string;
  /** Time zone label, like "London (GMT)". */
  timezone?: string;
  /** Show times as 12-hour with am/pm. Defaults to true. */
  twelveHour?: boolean;
  onBook?: (date: string, time: string) => void;
  className?: string;
};

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

function parseMonth(s: string) {
  const [y, m] = s.split("-").map(Number);
  return { y, m: m - 1 };
}

function formatTime(t: string, twelve: boolean) {
  if (!twelve) return t;
  const [h, min] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${pad(min)}${h < 12 ? "am" : "pm"}`;
}

function longDate(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
  return `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][wd]}, ${day} ${MONTHS[m - 1]}`;
}

export function BookingCalendar({
  slots,
  month,
  today,
  title = "Book a call",
  host,
  duration = "30 min",
  timezone,
  twelveHour = true,
  onBook,
  className,
}: BookingCalendarProps) {
  const openDays = Object.keys(slots).filter((d) => slots[d]?.length && (!today || d >= today)).sort();
  const [view, setView] = React.useState(() => parseMonth(month ?? (openDays[0] ?? today ?? "2026-01-01").slice(0, 7)));
  const [day, setDay] = React.useState<string | null>(openDays[0] ?? null);
  const [time, setTime] = React.useState<string | null>(null);
  const [booked, setBooked] = React.useState(false);

  const first = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay(); // 0 = Sunday
  const offset = (first + 6) % 7; // Monday-first grid
  const daysIn = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];

  function shift(delta: number) {
    setView((v) => {
      const m = v.m + delta;
      return { y: v.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });
  }

  function pickDay(d: string) {
    setDay(d);
    setTime(null);
    setBooked(false);
  }

  return (
    <section className={cn("@container w-full max-w-2xl rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5", className)} aria-label={title}>
      <div className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-ui border border-border bg-surface shadow-ui @lg:grid-cols-[minmax(0,1fr)_minmax(10rem,13rem)]">
        <div className="p-(--space-card)">
          <div className="mb-4">
            {host && <p className="text-xs text-muted">{host}</p>}
            <h3 className="text-[16px] font-semibold tracking-tight">{title}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" aria-hidden />
                {duration}
              </span>
              {timezone && (
                <span className="inline-flex items-center gap-1">
                  <Globe className="size-3" aria-hidden />
                  {timezone}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold" aria-live="polite">
              {MONTHS[view.m]} {view.y}
            </p>
            <div className="flex gap-1">
              <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent">
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              <button type="button" onClick={() => shift(1)} aria-label="Next month" className="rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent">
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1 text-[11px] font-medium text-muted" aria-hidden>
                {w}
              </span>
            ))}
            {cells.map((d, i) => {
              if (d === null) return <span key={`e${i}`} />;
              const key = iso(view.y, view.m, d);
              const available = openDays.includes(key);
              const selected = key === day;
              const isToday = key === today;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!available}
                  onClick={() => pickDay(key)}
                  aria-pressed={selected}
                  aria-label={`${longDate(key)}${available ? `, ${slots[key].length} times open` : ", unavailable"}`}
                  className={cn(
                    "relative mx-auto flex aspect-square w-full max-w-10 items-center justify-center rounded-full text-[13px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                    selected
                      ? "bg-accent font-semibold text-accent-foreground"
                      : available
                        ? "bg-accent/10 font-semibold text-accent hover:bg-accent/20"
                        : "text-muted/60",
                  )}
                >
                  {d}
                  {isToday && <span className={cn("absolute bottom-1 size-1 rounded-full", selected ? "bg-accent-foreground" : "bg-foreground")} aria-hidden />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col border-t border-border p-4 @lg:border-t-0 @lg:border-l">
          {day ? (
            <>
              <p className="text-[13px] font-semibold">{longDate(day)}</p>
              <ul className="mt-3 flex max-h-64 flex-col gap-1.5 overflow-y-auto pr-0.5">
                {(slots[day] ?? []).map((t) => (
                  <li key={t}>
                    <button
                      type="button"
                      aria-pressed={time === t}
                      onClick={() => {
                        setTime(t);
                        setBooked(false);
                      }}
                      className={cn(
                        "w-full rounded-pill border py-2 text-[13px] font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                        time === t ? "border-accent bg-accent text-accent-foreground" : "border-border text-accent hover:border-accent",
                      )}
                    >
                      {formatTime(t, twelveHour)}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="m-auto text-center text-[13px] text-muted">No open times this month.</p>
          )}
        </div>
      </div>
      <div className="flex min-h-12 items-center justify-between gap-3 px-2.5 pt-2 pb-1" aria-live="polite">
        {booked && day && time ? (
          <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-success">
            <CalendarCheck className="size-4" aria-hidden />
            Booked for {longDate(day)} at {formatTime(time, twelveHour)}
          </p>
        ) : (
          <p className="text-xs text-muted">{day && time ? `${longDate(day)}, ${formatTime(time, twelveHour)}` : "Pick a day and a time"}</p>
        )}
        <button
          type="button"
          disabled={!day || !time || booked}
          onClick={() => {
            if (!day || !time) return;
            setBooked(true);
            onBook?.(day, time);
          }}
          className="shrink-0 rounded-pill bg-foreground px-4 py-1.5 text-[13px] font-medium text-background transition-opacity hover:opacity-85 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Confirm
        </button>
      </div>
    </section>
  );
}
