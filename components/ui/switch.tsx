"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Switch({
  checked,
  defaultChecked,
  onCheckedChange,
  label,
  className,
}: {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (value: boolean) => void;
  label?: string;
  className?: string;
}) {
  const [inner, setInner] = React.useState(defaultChecked ?? false);
  const on = checked ?? inner;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => {
        setInner(!on);
        onCheckedChange?.(!on);
      }}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-pill border border-border transition-colors",
        on ? "bg-accent" : "bg-surface-2",
        className,
      )}
    >
      <span
        className={cn(
          "absolute size-3.5 rounded-pill bg-foreground shadow-sm transition-transform",
          on ? "translate-x-[18px] bg-accent-foreground" : "translate-x-[2px]",
        )}
      />
    </button>
  );
}
