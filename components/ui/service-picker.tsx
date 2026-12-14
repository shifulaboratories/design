/**
 * ServicePicker: big, thumb-friendly tiles for choosing a service, each with an icon, a price hint and the next opening, plus a sticky continue bar.
 *
 * Use when: a trades, clinic or home-services site lets people book from a phone and the first step is "what do you need?".
 *
 * Usage:
 * ```tsx
 * <ServicePicker
 *   services={[
 *     { id: "leak", name: "Leak or burst pipe", icon: <Droplets />, price: "From $129", next: "Today 2–4 PM", urgent: true },
 *     { id: "drain", name: "Blocked drain", icon: <ShowerHead />, price: "From $99", next: "Tomorrow" },
 *   ]}
 *   onContinue={(service) => router.push(`/book/${service.id}`)}
 * />
 * ```
 */
"use client";

import * as React from "react";
import { ArrowRight, Check, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export type Service = {
  id: string;
  name: string;
  icon?: React.ReactNode;
  /** e.g. "From $129" or "Free estimate". */
  price?: string;
  /** Next opening, e.g. "Today 2–4 PM". */
  next?: string;
  /** Marks same-day or emergency services. */
  urgent?: boolean;
};

export function ServicePicker({
  services,
  title = "What do you need help with?",
  defaultValue,
  onContinue,
  continueLabel = "Continue",
  className,
}: {
  services: Service[];
  title?: string;
  defaultValue?: string;
  onContinue?: (service: Service) => void;
  continueLabel?: string;
  className?: string;
}) {
  const [selected, setSelected] = React.useState(defaultValue);
  const chosen = services.find((s) => s.id === selected);

  return (
    <div className={cn("flex w-full max-w-md flex-col gap-4", className)}>
      <h3 className="display text-2xl">{title}</h3>
      <div role="radiogroup" aria-label={title} className="grid grid-cols-2 gap-3">
        {services.map((s) => {
          const on = s.id === selected;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setSelected(s.id)}
              className={cn(
                "relative flex min-h-32 flex-col items-start gap-2 rounded-ui border-2 bg-surface p-4 text-left shadow-ui transition-colors",
                "outline-none focus-visible:ring-4 focus-visible:ring-primary/25 active:scale-[0.99]",
                on ? "border-primary" : "border-transparent hover:border-border",
              )}
            >
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-control [&_svg]:size-6",
                  on ? "bg-primary text-primary-foreground" : "bg-surface-2 text-primary",
                )}
              >
                {s.icon}
              </span>
              <span className="text-base font-semibold leading-snug">{s.name}</span>
              <span className="mt-auto flex flex-col gap-0.5 text-[13px]">
                {s.price && <span className="text-muted">{s.price}</span>}
                {s.next && (
                  <span className={cn("flex items-center gap-1 font-medium", s.urgent ? "text-warning" : "text-success")}>
                    {s.urgent && <Zap className="size-3.5" aria-hidden />}
                    {s.next}
                  </span>
                )}
              </span>
              {on && (
                <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-4" aria-hidden />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="sticky bottom-3 flex items-center gap-3 rounded-ui border border-border bg-surface p-2 pl-4 shadow-ui">
        <p className="min-w-0 flex-1 truncate text-sm">
          {chosen ? (
            <>
              <span className="font-semibold">{chosen.name}</span>
              {chosen.next && <span className="text-muted"> · {chosen.next}</span>}
            </>
          ) : (
            <span className="text-muted">Pick one to see times</span>
          )}
        </p>
        <button
          type="button"
          disabled={!chosen}
          onClick={() => chosen && onContinue?.(chosen)}
          className="inline-flex h-[var(--control-height,2.5rem)] shrink-0 items-center gap-2 rounded-control bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-opacity disabled:opacity-40"
        >
          {continueLabel}
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
