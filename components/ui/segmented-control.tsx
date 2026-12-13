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
      className={cn("inline-flex items-center gap-0.5 rounded-ui border border-border bg-surface-2 p-0.5", className)}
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
            "label-case h-7 rounded-[max(0px,calc(var(--radius)-2px))] px-3 text-[11px] transition-colors",
            current === o.value ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
