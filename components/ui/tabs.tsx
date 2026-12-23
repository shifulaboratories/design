"use client";
/**
 * Tabs: a tab list with linked panels in three looks (underline, pill, enclosed), with optional
 * icons and counts. Follows the ARIA tabs pattern: arrow keys move between tabs, Home and End
 * jump, only the selected tab is in the tab order, and each panel is labelled by its tab.
 * SegmentedControl is the compact pill switch for filters and views, with no panels.
 *
 * Use when: one page holds several views of the same thing, like a record's Overview / Activity /
 * Files, or a settings page's sections, and only one should show at a time.
 *
 * Usage:
 * ```tsx
 * <Tabs
 *   tabs={[
 *     { value: "overview", label: "Overview", content: <Overview /> },
 *     { value: "activity", label: "Activity", count: 12, content: <Activity /> },
 *   ]}
 * />
 * <SegmentedControl options={[{ value: "list", label: "List" }, { value: "board", label: "Board" }]} onValueChange={setView} />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type TabItem = {
  value: string;
  label: string;
  icon?: React.ReactNode;
  count?: number | string;
  content: React.ReactNode;
  disabled?: boolean;
};

export type TabsProps = {
  tabs: TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: "underline" | "pill" | "enclosed";
  /** "auto" selects as focus moves (fast views); "manual" waits for Enter or Space (slow views). */
  activation?: "auto" | "manual";
  /** Accessible name for the tab list, e.g. "Project sections". */
  label?: string;
  className?: string;
  listClassName?: string;
  panelClassName?: string;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const listStyles = {
  underline: "gap-5 border-b border-border",
  pill: "gap-1 rounded-control bg-surface-2 p-1",
  enclosed: "gap-1 border-b border-border",
};

function tabStyle(variant: NonNullable<TabsProps["variant"]>, selected: boolean) {
  switch (variant) {
    case "underline":
      return cn(
        "-mb-px border-b-2 px-0.5 pb-2.5 pt-1",
        selected ? "border-foreground text-foreground" : "border-transparent text-muted hover:border-border hover:text-foreground",
      );
    case "pill":
      return cn(
        "rounded-control px-3 py-1.5",
        selected ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
      );
    case "enclosed":
      return cn(
        "-mb-px rounded-t-[calc(var(--radius)*0.7)] border px-3.5 py-2",
        selected ? "border-border border-b-surface bg-surface text-foreground" : "border-transparent text-muted hover:bg-surface-2 hover:text-foreground",
      );
  }
}

export function Tabs({
  tabs,
  value,
  defaultValue,
  onValueChange,
  variant = "underline",
  activation = "auto",
  label,
  className,
  listClassName,
  panelClassName,
}: TabsProps) {
  const [inner, setInner] = React.useState(defaultValue ?? tabs.find((t) => !t.disabled)?.value);
  const current = value ?? inner;
  const listRef = React.useRef<HTMLDivElement>(null);
  const id = React.useId();

  const select = (v: string) => {
    setInner(v);
    onValueChange?.(v);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabled = tabs.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0);
    const pos = enabled.indexOf(index);
    const to = { ArrowRight: pos + 1, ArrowLeft: pos - 1, Home: 0, End: enabled.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = enabled[(to + enabled.length) % enabled.length];
    listRef.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
    if (activation === "auto") select(tabs[next].value);
  };

  return (
    <div className={className}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        aria-orientation="horizontal"
        className={cn("flex items-end overflow-x-auto", variant === "pill" && "inline-flex items-center", listStyles[variant], listClassName)}
      >
        {tabs.map((t, i) => {
          const selected = t.value === current;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={selected}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={selected ? 0 : -1}
              disabled={t.disabled}
              onClick={() => select(t.value)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40",
                focusRing,
                tabStyle(variant, selected),
              )}
            >
              {t.icon && <span aria-hidden className="[&>svg]:size-4">{t.icon}</span>}
              {t.label}
              {t.count !== undefined && (
                <span
                  className={cn(
                    "rounded-pill px-1.5 py-px text-[11px] font-semibold tabular-nums",
                    selected ? "bg-accent/12 text-accent" : "bg-surface-2 text-muted",
                    variant === "pill" && !selected && "bg-background",
                  )}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {tabs.map((t, i) => (
        <div
          key={t.value}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={t.value !== current}
          tabIndex={0}
          className={cn("pt-4 text-sm text-foreground", focusRing, "focus-visible:outline-offset-4 rounded-[2px]", panelClassName)}
        >
          {t.content}
        </div>
      ))}
    </div>
  );
}

/** Pill switch for two to five views or filters, with no panels of its own. */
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
            "label-case min-h-[calc(var(--control-height,2.5rem)*0.7)] rounded-control px-3 py-1 text-[11px] leading-tight text-balance transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            current === o.value ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
