/**
 * VisitTracker: a live status card for an appointment or job visit: an ETA, a four-step progress track, the technician, and big call and message buttons.
 *
 * Use when: a trades, clinic or delivery business texts customers a link to follow their visit from a phone.
 *
 * Usage:
 * ```tsx
 * <VisitTracker
 *   step={1}
 *   eta="12 min"
 *   window="Arriving 2:10–2:25 PM"
 *   pro={{ name: "Marcus Bell", role: "Licensed plumber", initials: "MB", rating: "4.9", vehicle: "White Transit · 7KLD 204" }}
 *   phone="+15555550142"
 * />
 * ```
 */
import * as React from "react";
import { Check, MessageSquare, Phone, Star } from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_STEPS = ["Booked", "On the way", "Arrived", "Done"];

export function VisitTracker({
  step,
  steps = DEFAULT_STEPS,
  eta,
  window: arrival,
  pro,
  phone,
  messageHref,
  job,
  className,
}: {
  /** Index of the current step in `steps`. */
  step: number;
  steps?: string[];
  /** Big headline value, e.g. "12 min". */
  eta?: string;
  /** e.g. "Arriving 2:10–2:25 PM". */
  window?: string;
  pro?: { name: string; role?: string; initials: string; rating?: string; vehicle?: string };
  /** tel: target for the call button. */
  phone?: string;
  /** sms: or chat link for the message button. */
  messageHref?: string;
  /** e.g. { title: "Leak repair", ref: "Job #4821", address: "14 Orchard Rd" }. */
  job?: { title: string; ref?: string; address?: string };
  className?: string;
}) {
  const current = steps[Math.min(step, steps.length - 1)];
  return (
    <div className={cn("flex w-full max-w-md flex-col overflow-hidden rounded-ui border border-border bg-surface shadow-ui", className)}>
      <div className="flex flex-col gap-1 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <span className="relative flex size-2.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
            <span className="relative size-2.5 rounded-full bg-primary" />
          </span>
          {current}
        </p>
        {eta && <p className="display text-5xl">{eta}</p>}
        {arrival && <p className="text-base text-muted">{arrival}</p>}
      </div>

      <ol className="grid px-5 pb-5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((s, i) => {
          const done = i < step;
          const now = i === step;
          return (
            <li key={s} className="flex flex-col gap-2">
              <div className="flex items-center">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                    done && "border-primary bg-primary text-primary-foreground",
                    now && "border-primary bg-surface text-primary",
                    !done && !now && "border-border bg-surface-2 text-muted",
                  )}
                  aria-current={now ? "step" : undefined}
                >
                  {done ? <Check className="size-4" aria-hidden /> : i + 1}
                </span>
                {i < steps.length - 1 && <span className={cn("h-1 flex-1 rounded-full", done ? "bg-primary" : "bg-surface-2")} />}
              </div>
              <span className={cn("pr-2 text-[13px] leading-tight", now ? "font-semibold" : "text-muted")}>{s}</span>
            </li>
          );
        })}
      </ol>

      {job && (
        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-2 px-5 py-3 text-sm">
          <span className="min-w-0">
            <span className="font-semibold">{job.title}</span>
            {job.address && <span className="block truncate text-muted">{job.address}</span>}
          </span>
          {job.ref && <span className="shrink-0 font-mono text-xs text-muted">{job.ref}</span>}
        </div>
      )}

      {pro && (
        <div className="flex flex-col gap-4 border-t border-border p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
              {pro.initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold">{pro.name}</p>
              <p className="truncate text-sm text-muted">{[pro.role, pro.vehicle].filter(Boolean).join(" · ")}</p>
            </div>
            {pro.rating && (
              <span className="flex shrink-0 items-center gap-1 rounded-pill bg-surface-2 px-2.5 py-1 text-sm font-semibold">
                <Star className="size-3.5 fill-warning text-warning" aria-hidden />
                {pro.rating}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <a
              href={phone ? `tel:${phone}` : undefined}
              className="inline-flex h-[calc(var(--control-height,2.5rem)*1.1)] items-center justify-center gap-2 rounded-control bg-primary text-base font-semibold text-primary-foreground"
            >
              <Phone className="size-5" aria-hidden />
              Call
            </a>
            <a
              href={messageHref ?? (phone ? `sms:${phone}` : undefined)}
              className="inline-flex h-[calc(var(--control-height,2.5rem)*1.1)] items-center justify-center gap-2 rounded-control border-2 border-border bg-surface text-base font-semibold"
            >
              <MessageSquare className="size-5" aria-hidden />
              Message
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
