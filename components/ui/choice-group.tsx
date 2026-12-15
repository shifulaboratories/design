"use client";
/**
 * ChoiceGroup: a labelled set of radio buttons (pick one) or checkboxes (pick any), as a plain list
 * or as cards with a description and icon. Has an error state, a minimum/maximum count for
 * checkboxes and keyboard support from the native inputs. Also exports a single Checkbox.
 *
 * Use when: two to eight visible options people should compare before choosing, like a plan,
 * budget band, services needed or notification channels. For long lists use Select or Combobox.
 *
 * Usage:
 * ```tsx
 * <ChoiceGroup
 *   type="checkbox"
 *   variant="cards"
 *   label="What do you need?"
 *   options={[{ value: "web", label: "Website", description: "Marketing site or rebuild" }]}
 *   value={services}
 *   onValueChange={setServices}
 *   error={errors.services}
 * />
 * <Checkbox label="You can contact me about this request." checked={ok} onCheckedChange={setOk} />
 * ```
 */
import * as React from "react";
import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChoiceOption = {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
};

type Common = {
  label: React.ReactNode;
  description?: React.ReactNode;
  options: ChoiceOption[];
  /** "list" stacks small controls; "cards" shows bordered tiles in a grid. */
  variant?: "list" | "cards";
  /** Grid columns for cards from the sm breakpoint. */
  columns?: 1 | 2 | 3 | 4;
  error?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  name?: string;
  /** Put on the first option's input, so an error summary link can focus the group. */
  id?: string;
  className?: string;
};

export type ChoiceGroupProps =
  | (Common & { type: "radio"; value?: string; defaultValue?: string; onValueChange?: (value: string) => void })
  | (Common & { type: "checkbox"; value?: string[]; defaultValue?: string[]; onValueChange?: (value: string[]) => void; max?: number });

const cols = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" };

export function ChoiceGroup(props: ChoiceGroupProps) {
  const { label, description, options, variant = "list", columns = 2, error, required, disabled, className } = props;
  const auto = React.useId();
  const name = props.name ?? auto;
  const [innerOne, setInnerOne] = React.useState<string>(props.type === "radio" ? (props.defaultValue ?? "") : "");
  const [innerMany, setInnerMany] = React.useState<string[]>(props.type === "checkbox" ? (props.defaultValue ?? []) : []);
  const selected: string[] =
    props.type === "radio" ? [props.value ?? innerOne].filter(Boolean) : (props.value ?? innerMany);
  const max = props.type === "checkbox" ? props.max : undefined;
  const descId = description ? `${auto}-desc` : undefined;
  const errId = error ? `${auto}-err` : undefined;

  function toggle(v: string) {
    if (props.type === "radio") {
      setInnerOne(v);
      props.onValueChange?.(v);
    } else {
      const next = selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v];
      setInnerMany(next);
      props.onValueChange?.(next);
    }
  }

  const cards = variant === "cards";
  return (
    <fieldset
      className={cn("flex min-w-0 flex-col gap-2", className)}
      aria-describedby={[descId, errId].filter(Boolean).join(" ") || undefined}
      aria-invalid={props.type === "radio" && error ? true : undefined}
      role={props.type === "radio" ? "radiogroup" : undefined}
      aria-required={props.type === "radio" && required ? true : undefined}
      disabled={disabled}
    >
      <legend className="mb-1 text-[13px] font-medium text-foreground">
        {label}
        {required && (
          <span aria-hidden className="ml-0.5 text-danger">
            *
          </span>
        )}
      </legend>
      {description && (
        <p id={descId} className="-mt-1.5 text-xs text-muted">
          {description}
        </p>
      )}
      <div className={cn(cards ? cn("grid gap-2", cols[columns]) : "flex flex-col gap-2.5")}>
        {options.map((o, i) => {
          const on = selected.includes(o.value);
          const capped = !on && max !== undefined && selected.length >= max;
          const off = disabled || o.disabled || capped;
          return (
            <label
              key={o.value}
              className={cn(
                "group relative flex gap-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                off ? "cursor-not-allowed" : "cursor-pointer",
                cards
                  ? cn(
                      "rounded-[calc(var(--radius)*0.8)] border bg-surface p-3.5 transition-[border-color,background-color,box-shadow]",
                      on ? "border-accent ring-1 ring-accent" : error ? "border-danger/60" : "border-border",
                      !on && !off && "hover:border-foreground/30",
                      off && !on && "bg-surface-2",
                    )
                  : "items-start rounded-[calc(var(--radius)*0.5)]",
              )}
            >
              <input
                id={i === 0 ? props.id : undefined}
                type={props.type}
                name={name}
                value={o.value}
                checked={on}
                disabled={off}
                aria-invalid={props.type === "checkbox" && error ? true : undefined}
                onChange={() => toggle(o.value)}
                className="peer sr-only"
              />
              <Mark type={props.type} on={on} invalid={!!error} disabled={!!off} />
              {o.icon && (
                <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.5)] [&_svg]:size-4", on ? "bg-accent/12 text-accent" : "bg-surface-2 text-muted")}>
                  {o.icon}
                </span>
              )}
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className={cn("text-sm leading-5 font-medium", off && !on ? "text-muted" : "text-foreground")}>{o.label}</span>
                {o.description && <span className="text-xs text-muted">{o.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {max !== undefined && (
        <p className="text-xs text-muted" aria-live="polite">
          {selected.length} of {max} picked
        </p>
      )}
      {error && (
        <p id={errId} className="flex items-start gap-1.5 text-xs text-danger">
          <AlertCircle aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  );
}

function Mark({ type, on, invalid, disabled }: { type: "radio" | "checkbox"; on: boolean; invalid?: boolean; disabled?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "mt-0.5 flex size-4 shrink-0 items-center justify-center border transition-colors",
        type === "radio" ? "rounded-full" : "rounded-[4px]",
        on ? "border-accent bg-accent text-accent-foreground" : invalid ? "border-danger bg-surface" : "border-foreground/35 bg-surface",
        disabled && !on && "bg-surface-2",
      )}
    >
      {on && (type === "radio" ? <span className="size-1.5 rounded-full bg-accent-foreground" /> : <Check className="size-3" strokeWidth={3} />)}
    </span>
  );
}

export type CheckboxProps = {
  label: React.ReactNode;
  description?: React.ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  error?: React.ReactNode;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
};

/** A single checkbox with a label, for consent or a yes/no that saves with the form. */
export function Checkbox({ label, description, checked, defaultChecked, onCheckedChange, error, disabled, name, id: inputId, className }: CheckboxProps) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultChecked ?? false);
  const on = checked ?? inner;
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label
        className={cn(
          "flex items-start gap-2.5 rounded-[calc(var(--radius)*0.4)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
        )}
      >
        <input
          id={inputId}
          type="checkbox"
          name={name}
          checked={on}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={[description && `${id}-desc`, error && `${id}-err`].filter(Boolean).join(" ") || undefined}
          onChange={(e) => {
            setInner(e.target.checked);
            onCheckedChange?.(e.target.checked);
          }}
          className="sr-only"
        />
        <Mark type="checkbox" on={on} invalid={!!error} disabled={disabled} />
        <span className="flex flex-col gap-0.5">
          <span className={cn("text-sm leading-5", disabled ? "text-muted" : "text-foreground")}>{label}</span>
          {description && (
            <span id={`${id}-desc`} className="text-xs text-muted">
              {description}
            </span>
          )}
        </span>
      </label>
      {error && (
        <p id={`${id}-err`} className="flex items-start gap-1.5 pl-6.5 text-xs text-danger">
          <AlertCircle aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
