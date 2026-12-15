"use client";
/**
 * FormField: the label, hint, required mark and error or success message around any form control,
 * wired up with ids so screen readers read the label, hint and message with the control.
 * Also exports `controlClassName()`, the shared look for text-like controls in every validation state.
 *
 * Use when: any labelled input, select, combobox or date picker in a form, especially one that shows
 * inline validation (invalid, valid, disabled, read-only).
 *
 * Usage:
 * ```tsx
 * <FormField label="Work email" description="We'll send the proposal here." error={errors.email} required>
 *   <TextField type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
 * </FormField>
 *
 * // Any control: take the wiring as a render prop.
 * <FormField label="Notes">{(props) => <textarea {...props} className={controlClassName()} />}</FormField>
 * ```
 */
import * as React from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type FieldStatus = "invalid" | "valid";

/** Shared look for text-like controls: input, select, the combobox and date picker triggers. */
export function controlClassName({ status, className }: { status?: FieldStatus; className?: string } = {}) {
  return cn(
    "h-[var(--control-height,2.5rem)] w-full min-w-0 rounded-[calc(var(--radius)*0.7)] border bg-surface px-3 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted",
    "outline-none hover:border-foreground/30 focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent/20",
    "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted disabled:hover:border-border",
    status === "invalid"
      ? "border-danger hover:border-danger focus-visible:border-danger focus-visible:ring-danger/20"
      : status === "valid"
        ? "border-success hover:border-success focus-visible:border-success focus-visible:ring-success/20"
        : "border-border",
    className,
  );
}

export type FormFieldControlProps = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
};

type FormFieldContextValue = FormFieldControlProps & { status?: FieldStatus; disabled?: boolean };

const FormFieldContext = React.createContext<FormFieldContextValue | null>(null);

/** Controls call this to pick up the id, described-by ids and status of the FormField around them. */
export function useFormField() {
  return React.useContext(FormFieldContext);
}

export type FormFieldProps = {
  label: React.ReactNode;
  /** Hint under the label, read with the control. */
  description?: React.ReactNode;
  /** Shows the invalid state and this message. Wins over `success`. */
  error?: React.ReactNode;
  /** Shows the valid state and this message, like "Domain verified". */
  success?: React.ReactNode;
  required?: boolean;
  /** Adds "(optional)" after the label. Use it when most fields are required. */
  optional?: boolean;
  disabled?: boolean;
  /** Text at the right of the label row, like a character count or a link. */
  aside?: React.ReactNode;
  /** Id for the control. Generated when omitted. */
  id?: string;
  /** A control, or a function that receives the id and aria props to spread on your own control. */
  children: React.ReactNode | ((props: FormFieldControlProps) => React.ReactNode);
  className?: string;
};

export function FormField({ label, description, error, success, required, optional, disabled, aside, id, children, className }: FormFieldProps) {
  const auto = React.useId();
  const controlId = id ?? `${auto}-control`;
  const descId = description ? `${controlId}-desc` : undefined;
  const msgId = error || success ? `${controlId}-msg` : undefined;
  const status: FieldStatus | undefined = error ? "invalid" : success ? "valid" : undefined;
  const props: FormFieldControlProps = {
    id: controlId,
    "aria-describedby": [descId, msgId].filter(Boolean).join(" ") || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-required": required ? true : undefined,
  };

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={controlId} className="text-[13px] font-medium text-foreground">
          {label}
          {required && (
            <span aria-hidden className="ml-0.5 text-danger">
              *
            </span>
          )}
          {optional && !required && <span className="ml-1 font-normal text-muted">(optional)</span>}
        </label>
        {aside && <span className="text-xs text-muted">{aside}</span>}
      </div>
      {description && (
        <p id={descId} className="-mt-0.5 text-xs text-muted">
          {description}
        </p>
      )}
      <FormFieldContext.Provider value={{ ...props, status, disabled }}>{typeof children === "function" ? children(props) : children}</FormFieldContext.Provider>
      {(error || success) && (
        <p id={msgId} className={cn("flex items-start gap-1.5 text-xs", error ? "text-danger" : "text-success")}>
          {error ? <AlertCircle aria-hidden className="mt-px size-3.5 shrink-0" /> : <CheckCircle2 aria-hidden className="mt-px size-3.5 shrink-0" />}
          <span>{error ?? success}</span>
        </p>
      )}
    </div>
  );
}
