"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function SegmentedControl<T extends string>({
  options,
  value,
  defaultValue,
  onValueChange,
  className,
}: {
  options: { value: T; label: React.ReactNode }[];
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  className?: string;
}) {
  const [inner, setInner] = React.useState<T>(defaultValue ?? options[0].value);
  const current = value ?? inner;
  const select = (v: T) => {
    setInner(v);
    onValueChange?.(v);
  };
  // Arrow keys move between options, as in any tab list. Only the selected option is in the tab order.
  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const i = options.findIndex((o) => o.value === current);
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: options.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = options[(to + options.length) % options.length];
    select(next.value);
    const buttons = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=tab]");
    buttons?.[options.indexOf(next)]?.focus();
  };
  return (
    <div
      role="tablist"
      className={cn("inline-flex items-center gap-0.5 rounded-control border border-border bg-surface-2 p-0.5", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={current === o.value}
          tabIndex={current === o.value ? 0 : -1}
          onClick={() => select(o.value)}
          onKeyDown={onKeyDown}
          className={cn(
            "label-case h-[calc(var(--control-height,2.5rem)*0.7)] rounded-control px-3 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            current === o.value ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
