"use client";
/**
 * BookCall: a "book a call" closing section. The pitch, host and agenda sit on the left; a small
 * day and time picker on the right sends the chosen slot to your booking link (Cal.com, Calendly, your own).
 *
 * Use when: the page's goal is a consult or discovery call, and you want the visitor to pick a time without leaving.
 *
 * Usage:
 *   <BookCall
 *     title="Tell us what's slowing you down"
 *     host={{ name: "Sam Rivera", role: "Founder" }}
 *     days={[{ id: "2026-01-12", label: "Mon", date: "12" }]}
 *     slots={["9:00", "10:30", "14:00"]}
 *     href="https://cal.com/you/intro"
 *   />
 *   // The button links to `${href}?date=2026-01-12&time=10:30`, or calls onBook if given.
 */
import * as React from "react";
import { ArrowRight, Check, Clock, Video } from "lucide-react";
import { cn } from "@/lib/utils";

export type BookDay = { id: string; /** Weekday, like "Mon". */ label: string; /** Day of month, like "12". */ date: string; disabled?: boolean };

export type BookCallProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  host?: { name: string; role?: string; avatar?: React.ReactNode };
  /** What the call covers. */
  agenda?: string[];
  duration?: string;
  medium?: string;
  days: BookDay[];
  /** Times offered on every enabled day. */
  slots: string[];
  /** Shown next to the times, like "Times in PT". */
  timezone?: string;
  /** Booking link; the chosen date and time are added as query params. */
  href?: string;
  onBook?: (slot: { date: string; time: string }) => void;
  buttonLabel?: string;
  className?: string;
};

export function BookCall({
  eyebrow = "Free consult",
  title,
  description,
  host,
  agenda = [],
  duration = "30 min",
  medium = "Video call",
  days,
  slots,
  timezone,
  href,
  onBook,
  buttonLabel = "Book this time",
  className,
}: BookCallProps) {
  const [day, setDay] = React.useState(() => days.find((d) => !d.disabled)?.id ?? "");
  const [time, setTime] = React.useState<string | null>(null);
  const chosenDay = days.find((d) => d.id === day);
  const link = href && time ? `${href}${href.includes("?") ? "&" : "?"}date=${encodeURIComponent(day)}&time=${encodeURIComponent(time)}` : undefined;

  const pill = (active: boolean) =>
    cn(
      "border text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40",
      active ? "border-accent bg-accent/10 text-accent" : "border-border bg-surface hover:border-foreground/30",
    );

  return (
    <section className={cn("mx-auto w-full max-w-5xl px-5 py-20", className)}>
      <div className="grid gap-8 rounded-ui border border-border bg-surface p-6 shadow-ui md:grid-cols-[1fr_1.05fr] md:p-10">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            {eyebrow && <p className="label text-muted">{eyebrow}</p>}
            <h2 className="display text-3xl leading-[1.05] text-balance md:text-4xl">{title}</h2>
            {description && <p className="text-[14px] leading-relaxed text-muted">{description}</p>}
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-2 px-2.5 py-1">
              <Clock className="size-3.5" aria-hidden />
              {duration}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-2 px-2.5 py-1">
              <Video className="size-3.5" aria-hidden />
              {medium}
            </span>
          </div>
          {agenda.length > 0 && (
            <ul className="flex flex-col gap-2.5 text-[14px]">
              {agenda.map((a) => (
                <li key={a} className="flex gap-2.5">
                  <span className="mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full bg-accent/12 text-accent">
                    <Check className="size-3" strokeWidth={3} aria-hidden />
                  </span>
                  {a}
                </li>
              ))}
            </ul>
          )}
          {host && (
            <div className="mt-auto flex items-center gap-3 border-t border-border pt-5">
              <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-2 text-sm font-semibold">
                {host.avatar ??
                  host.name
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
              </span>
              <div className="flex flex-col text-[13px]">
                <span className="font-medium">{host.name}</span>
                {host.role && <span className="text-muted">{host.role}</span>}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5 rounded-ui bg-surface-2/70 p-4 md:p-5">
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-xs text-muted">Pick a day</legend>
            <div className="grid grid-cols-5 gap-1.5">
              {days.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  disabled={d.disabled}
                  aria-pressed={day === d.id}
                  onClick={() => {
                    setDay(d.id);
                    setTime(null);
                  }}
                  className={cn(pill(day === d.id), "flex flex-col items-center gap-0.5 py-2 rounded-[calc(var(--radius)*0.7)]")}
                >
                  <span className="text-[11px] font-normal opacity-70">{d.label}</span>
                  <span className="text-base tabular-nums">{d.date}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="flex flex-col">
            <legend className="mb-2.5 flex w-full justify-between text-xs text-muted">
              <span>Pick a time</span>
              {timezone && <span>{timezone}</span>}
            </legend>
            <div className="grid grid-cols-3 gap-1.5">
              {slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={time === s}
                  onClick={() => setTime(s)}
                  className={cn(pill(time === s), "h-9 rounded-control tabular-nums")}
                >
                  {s}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="mt-auto flex flex-col gap-2">
            <p className="min-h-5 text-center text-xs text-muted" aria-live="polite">
              {time && chosenDay ? `${chosenDay.label} ${chosenDay.date} at ${time} · ${duration}` : "No time picked yet"}
            </p>
            {link && !onBook ? (
              <a
                href={link}
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {buttonLabel}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </a>
            ) : (
              <button
                type="button"
                disabled={!time}
                onClick={() => time && onBook?.({ date: day, time })}
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
              >
                {buttonLabel}
                <ArrowRight className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
