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
          onClick={() => {
            setInner(o.value);
            onValueChange?.(o.value);
          }}
          className={cn(
            "label-case h-[calc(var(--control-height,2.5rem)*0.7)] rounded-control px-3 text-[11px] transition-colors",
            current === o.value ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
