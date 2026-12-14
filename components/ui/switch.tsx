"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Switch({
  checked,
  defaultChecked,
  onCheckedChange,
  label,
  disabled,
  className,
}: {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (value: boolean) => void;
  label?: string;
  disabled?: boolean;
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
      disabled={disabled}
      onClick={() => {
        setInner(!on);
        onCheckedChange?.(!on);
      }}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-pill border border-border transition-[background-color,border-color] hover:border-foreground/25 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        on ? "bg-accent" : "bg-surface-2",
        className,
      )}
    >
      <span
        className={cn(
          "absolute size-3.5 rounded-pill bg-foreground shadow-sm transition-transform motion-reduce:transition-none",
          on ? "translate-x-[18px] bg-accent-foreground" : "translate-x-[2px]",
        )}
      />
    </button>
  );
}
