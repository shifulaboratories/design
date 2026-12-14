/**
 * EmptyState: a centred empty state in a grey tray with a stacked mini-card illustration, an icon tile,
 * title, body, primary and secondary actions, and an optional "or start from a template" row of chips.
 *
 * Use when: a dashboard list, table or workspace has no records yet and should explain what goes here and how to start.
 *
 * Usage:
 * ```tsx
 * <EmptyState
 *   icon={<Inbox />}
 *   title="No tickets yet"
 *   body="New conversations from email and chat land here."
 *   primaryAction={{ label: "Connect inbox", href: "#" }}
 * />
 * ```
 */
import * as React from "react";
import { ArrowRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export type EmptyStateAction = { label: string; href?: string; onClick?: () => void; icon?: React.ReactNode };

export type EmptyStateTemplate = {
  label: string;
  href?: string;
  onClick?: () => void;
  /** A lucide icon element shown in a small tinted tile. */
  icon?: React.ReactNode;
  tint?: EmptyStateTint;
};

export type EmptyStateTint = "blue" | "green" | "violet" | "orange" | "teal" | "rose";

export type EmptyStateProps = {
  /** A lucide icon element shown in the front illustration card. */
  icon?: React.ReactNode;
  title: string;
  body?: React.ReactNode;
  primaryAction?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  /** Up to three template chips under an "or start from a template" divider. */
  templates?: EmptyStateTemplate[];
  templatesLabel?: string;
  /** "tray" is a soft grey tray; "dashed" is a dashed outline on the page background. */
  variant?: "tray" | "dashed";
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const tintClass: Record<EmptyStateTint, string> = {
  blue: "bg-[#dde8fd] text-[#1d4ed8]",
  green: "bg-[#dcf3e4] text-[#166534]",
  violet: "bg-[#ede4fd] text-[#6d28d9]",
  orange: "bg-[#fdebd8] text-[#9a3412]",
  teal: "bg-[#d8f1f4] text-[#0e7490]",
  rose: "bg-[#fde4e4] text-[#b42318]",
};

const tintOrder: EmptyStateTint[] = ["blue", "violet", "green", "orange", "teal", "rose"];

const primaryClass = cn(
  "group/cta inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-control bg-primary pl-3.5 pr-1.5 text-[13px] font-medium text-primary-foreground",
  "ring-[3px] ring-primary/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_8px_20px_-8px_var(--color-primary)]",
  "transition-shadow duration-150 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12),0_10px_26px_-8px_var(--color-primary)]",
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
);

const secondaryClass = cn(
  "inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-control border border-border bg-surface px-3.5 text-[13px] font-medium text-foreground shadow-ui transition-colors hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted",
  focus,
);

function Action({ action, className, children }: { action: { href?: string; onClick?: () => void }; className: string; children: React.ReactNode }) {
  if (action.href)
    return (
      <a href={action.href} onClick={action.onClick} className={className}>
        {children}
      </a>
    );
  return (
    <button type="button" onClick={action.onClick} className={className}>
      {children}
    </button>
  );
}

/** Three overlapping mini cards: two faint ones behind, one raised card in front with the icon tile. */
function Illustration({ icon }: { icon?: React.ReactNode }) {
  return (
    <div aria-hidden className="relative mx-auto h-[104px] w-[220px]">
      <div className="absolute top-2 left-0 h-[72px] w-[150px] -rotate-6 rounded-[12px] border border-border bg-surface/70 p-3 shadow-ui">
        <div className="h-1.5 w-16 rounded-pill bg-foreground/10" />
        <div className="mt-2 h-1.5 w-24 rounded-pill bg-foreground/[0.06]" />
      </div>
      <div className="absolute top-2 right-0 h-[72px] w-[150px] rotate-6 rounded-[12px] border border-border bg-surface/70 p-3 shadow-ui">
        <div className="ml-auto h-1.5 w-14 rounded-pill bg-foreground/10" />
        <div className="mt-2 ml-auto h-1.5 w-20 rounded-pill bg-foreground/[0.06]" />
      </div>
      <div className="absolute top-5 left-1/2 flex h-[76px] w-[168px] -translate-x-1/2 items-center gap-3 rounded-[12px] border border-border bg-surface p-3 shadow-ui">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-accent/12 text-accent [&>svg]:size-5">
          {icon ?? <Plus />}
        </span>
        <span className="flex flex-1 flex-col gap-2">
          <span className="h-2 w-16 rounded-pill bg-foreground/15" />
          <span className="h-1.5 w-full rounded-pill bg-foreground/[0.07]" />
          <span className="flex gap-1">
            <span className="h-1.5 w-6 rounded-pill bg-accent/40" />
            <span className="h-1.5 w-6 rounded-pill bg-accent/20" />
            <span className="h-1.5 w-6 rounded-pill bg-foreground/[0.07]" />
          </span>
        </span>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  primaryAction,
  secondaryAction,
  templates,
  templatesLabel = "or start from a template",
  variant = "tray",
  className,
}: EmptyStateProps) {
  const headingId = React.useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex w-full flex-col items-center px-5 py-10 text-center sm:px-10 sm:py-14",
        variant === "tray" ? "rounded-[calc(var(--radius)+6px)] bg-surface-2" : "rounded-ui border border-dashed border-foreground/15",
        className,
      )}
    >
      <Illustration icon={icon} />
      <h3 id={headingId} className="display mt-6 text-xl leading-tight text-foreground">
        {title}
      </h3>
      {body && <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">{body}</p>}

      {(primaryAction || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {secondaryAction && (
            <Action action={secondaryAction} className={secondaryClass}>
              {secondaryAction.icon && <span aria-hidden className="inline-flex">{secondaryAction.icon}</span>}
              {secondaryAction.label}
            </Action>
          )}
          {primaryAction && (
            <Action action={primaryAction} className={primaryClass}>
              {primaryAction.label}
              <span
                aria-hidden
                className="inline-flex size-6 items-center justify-center rounded-[7px] bg-primary-foreground text-primary shadow-[0_1px_2px_rgb(0_0_0/0.12)] [&_svg]:size-3.5"
              >
                {primaryAction.icon ?? (
                  <ArrowRight className="transition-transform duration-150 group-hover/cta:translate-x-0.5 motion-reduce:transition-none" strokeWidth={2.25} />
                )}
              </span>
            </Action>
          )}
        </div>
      )}

      {templates && templates.length > 0 && (
        <div className="mt-8 w-full max-w-md">
          <div className="flex items-center gap-3 text-xs text-muted">
            <span aria-hidden className="h-px flex-1 bg-border" />
            <span>{templatesLabel}</span>
            <span aria-hidden className="h-px flex-1 bg-border" />
          </div>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {templates.slice(0, 3).map((t, i) => (
              <li key={t.label}>
                <Action
                  action={t}
                  className={cn(
                    "inline-flex h-8 items-center gap-2 rounded-control border border-border bg-surface pr-3 pl-1.5 text-[13px] font-medium text-foreground shadow-ui transition-colors hover:bg-surface/70",
                    focus,
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-md [&>svg]:size-3",
                      tintClass[t.tint ?? tintOrder[i % tintOrder.length]],
                    )}
                  >
                    {t.icon ?? <Plus />}
                  </span>
                  {t.label}
                </Action>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
