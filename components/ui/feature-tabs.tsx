"use client";
/**
 * FeatureTabs: a tab list of features beside (or above) a preview panel that swaps with the active tab.
 * Follows the ARIA tabs pattern: arrow keys, Home and End move between tabs.
 *
 * Use when: showing three to six product areas or workflow steps where each has its own screenshot,
 * and you want one compact section instead of a long scroll.
 *
 * Usage:
 * ```tsx
 * <FeatureTabs
 *   title="One system, every step"
 *   tabs={[
 *     { label: "Capture", description: "Forms and calls create leads.", content: <img src="/capture.png" alt="" /> },
 *     { label: "Follow up", description: "Sequences send themselves.", content: <img src="/follow.png" alt="" /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type FeatureTab = {
  label: string;
  description?: string;
  icon?: React.ReactNode;
  /** The preview shown when this tab is active. */
  content: React.ReactNode;
};

export type FeatureTabsProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  tabs: FeatureTab[];
  /** "side" lists tabs in a column beside the panel on large screens; "top" puts pills above it. */
  layout?: "side" | "top";
  defaultIndex?: number;
  className?: string;
};

export function FeatureTabs({ eyebrow, title, description, tabs, layout = "side", defaultIndex = 0, className }: FeatureTabsProps) {
  const [active, setActive] = React.useState(defaultIndex);
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const id = React.useId();
  const side = layout === "side";

  function onKeyDown(e: React.KeyboardEvent) {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? active === last ? 0 : active + 1
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? active === 0 ? last : active - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  }

  return (
    <section className={cn("mx-auto w-full max-w-6xl px-5 py-20", className)}>
      {(eyebrow || title || description) && (
        <div className={cn("mb-12 flex max-w-2xl flex-col gap-3", !side && "mx-auto items-center text-center")}>
          {eyebrow && <p className="label text-accent">{eyebrow}</p>}
          {title && <h2 className="display text-3xl leading-[1.1] text-balance md:text-5xl">{title}</h2>}
          {description && <p className="text-base leading-relaxed text-muted">{description}</p>}
        </div>
      )}
      <div className={cn("grid gap-8", side && "lg:grid-cols-[minmax(0,22rem)_1fr]")}>
        <div
          role="tablist"
          aria-orientation={side ? "vertical" : "horizontal"}
          aria-label={title ?? "Features"}
          onKeyDown={onKeyDown}
          className={cn(
            side
              ? "flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
              : "mx-auto flex max-w-full gap-1 overflow-x-auto rounded-pill border border-border bg-surface-2 p-1",
          )}
        >
          {tabs.map((t, i) => {
            const selected = i === active;
            return (
              <button
                key={t.label}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={selected}
                aria-controls={`${id}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(i)}
                className={cn(
                  "text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  side
                    ? cn(
                        "flex min-w-56 shrink-0 gap-3 rounded-ui border p-4 lg:min-w-0",
                        selected ? "border-accent bg-surface shadow-ui" : "border-transparent hover:bg-surface-2",
                      )
                    : cn(
                        "inline-flex shrink-0 items-center gap-2 rounded-pill px-4 py-2 text-sm font-medium",
                        selected ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
                      ),
                )}
              >
                {t.icon && (
                  <span
                    className={cn(
                      "grid shrink-0 place-items-center [&_svg]:size-4",
                      side && "size-8 rounded-[calc(var(--radius)*0.6)] border border-border bg-background",
                      selected ? "text-accent" : "text-muted",
                    )}
                  >
                    {t.icon}
                  </span>
                )}
                {side ? (
                  <span className="flex flex-col gap-1">
                    <span className="text-sm font-semibold text-foreground">{t.label}</span>
                    {t.description && <span className="text-xs leading-relaxed text-muted">{t.description}</span>}
                  </span>
                ) : (
                  t.label
                )}
              </button>
            );
          })}
        </div>
        <div
          role="tabpanel"
          id={`${id}-panel`}
          aria-labelledby={`${id}-tab-${active}`}
          tabIndex={0}
          className="min-h-72 overflow-hidden rounded-ui border border-border bg-surface-2 p-3 shadow-ui focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&_img]:block [&_img]:w-full [&_img]:rounded-[calc(var(--radius)*0.7)]"
        >
          {!side && tabs[active]?.description && <p className="px-2 pb-3 pt-1 text-sm text-muted">{tabs[active].description}</p>}
          <div key={active}>
            {tabs[active]?.content}
          </div>
        </div>
      </div>
    </section>
  );
}
