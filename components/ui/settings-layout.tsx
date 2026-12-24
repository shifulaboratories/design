"use client";
/**
 * SettingsLayout: the frame for a settings area. A page title, a vertical section nav on the
 * left (a labelled select when the layout is narrow) and the current section on the right.
 * Comes with SettingsSection (a titled card with an optional save footer) and SettingsRow
 * (a label, help text and a control) for building each section.
 *
 * Use when: an app needs account, workspace or project settings split into several sections,
 * like Profile, Notifications, Security and Billing.
 *
 * Usage:
 * ```tsx
 * <SettingsLayout
 *   title="Settings"
 *   sections={[
 *     { id: "profile", label: "Profile", icon: <User />, content: <ProfileForm /> },
 *     { id: "security", label: "Security", icon: <Lock />, content: <SecurityForm /> },
 *   ]}
 * />
 * ```
 */
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SettingsLayoutSection = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Link to a route instead of switching in place. */
  href?: string;
  /** What to show when this section is picked. Omit and pass `children` if you route yourself. */
  content?: React.ReactNode;
};

export type SettingsLayoutProps = {
  title: string;
  description?: string;
  sections: SettingsLayoutSection[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Shown instead of the section's `content`, for apps that route between sections. */
  children?: React.ReactNode;
  className?: string;
};

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function SettingsLayout({ title, description, sections, value, defaultValue, onValueChange, children, className }: SettingsLayoutProps) {
  const [inner, setInner] = React.useState(defaultValue ?? sections[0]?.id);
  const current = value ?? inner;
  const active = sections.find((s) => s.id === current) ?? sections[0];
  const id = React.useId();
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const moved = React.useRef(false);

  const select = (next: string) => {
    moved.current = true;
    setInner(next);
    onValueChange?.(next);
  };

  // After a section change from the narrow-layout select, move focus to the new section heading.
  React.useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: true });
    moved.current = false;
  }, [current]);

  return (
    <div className={cn("@container w-full text-foreground", className)}>
      <div className="border-b border-border pb-5">
        <h1 className="display text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>

      <div className="mt-6 flex flex-col gap-6 @2xl:flex-row @2xl:gap-10">
        <div className="relative @2xl:hidden">
          <label htmlFor={`${id}-select`} className="sr-only">
            Settings section
          </label>
          <select
            id={`${id}-select`}
            value={active?.id}
            onChange={(e) => select(e.target.value)}
            className={cn("h-10 w-full appearance-none rounded-control border border-border bg-surface px-3 pr-9 text-sm font-medium text-foreground", focusRing)}
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        </div>

        <nav aria-label={`${title} sections`} className="hidden w-52 shrink-0 @2xl:block">
          <ul className="flex flex-col gap-0.5">
            {sections.map((s) => {
              const on = s.id === active?.id;
              const cls = cn(
                "flex h-9 w-full items-center gap-2.5 rounded-[calc(var(--radius)*0.6)] px-3 text-left text-sm transition-colors",
                on ? "bg-surface-2 font-medium text-foreground" : "text-muted hover:bg-surface-2/70 hover:text-foreground",
                focusRing,
              );
              const body = (
                <>
                  {s.icon && <span aria-hidden className="[&>svg]:size-4">{s.icon}</span>}
                  {s.label}
                </>
              );
              return (
                <li key={s.id}>
                  {s.href ? (
                    <a href={s.href} aria-current={on ? "page" : undefined} className={cls}>
                      {body}
                    </a>
                  ) : (
                    <button type="button" aria-current={on ? "true" : undefined} onClick={() => select(s.id)} className={cls}>
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 flex-1">
          <h2 ref={headingRef} tabIndex={-1} className="sr-only">
            {active?.label}
          </h2>
          {children ?? active?.content}
        </div>
      </div>
    </div>
  );
}

export function SettingsSection({
  title,
  description,
  children,
  footer,
  tone = "default",
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  /** Usually a save button, or a note like "Changes save automatically". */
  footer?: React.ReactNode;
  /** "danger" for delete-account style sections. */
  tone?: "default" | "danger";
  className?: string;
}) {
  const id = React.useId();
  return (
    <section
      aria-labelledby={id}
      className={cn("@container overflow-hidden rounded-ui border bg-surface shadow-ui", tone === "danger" ? "border-danger/40" : "border-border", className)}
    >
      <div className="px-5 pt-5">
        <h3 id={id} className={cn("text-[15px] font-semibold", tone === "danger" && "text-danger")}>
          {title}
        </h3>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      <div className="divide-y divide-border px-5 pb-1 pt-2">{children}</div>
      {footer && <div className="flex items-center justify-end gap-3 border-t border-border bg-surface-2/60 px-5 py-3 text-sm text-muted">{footer}</div>}
    </section>
  );
}

export function SettingsRow({
  label,
  description,
  htmlFor,
  children,
  className,
}: {
  label: string;
  description?: string;
  /** id of the control, so clicking the label focuses it. */
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const Label = htmlFor ? "label" : "div";
  return (
    <div className={cn("flex flex-col gap-3 py-4 @md:flex-row @md:items-center @md:justify-between @md:gap-6", className)}>
      <div className="min-w-0">
        <Label {...(htmlFor ? { htmlFor } : {})} className="text-sm font-medium text-foreground">
          {label}
        </Label>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      <div className="shrink-0 @md:max-w-[55%]">{children}</div>
    </div>
  );
}
