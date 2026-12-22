"use client";
import * as React from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, X } from "lucide-react";
import { cn } from "@/lib/utils";


export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-[var(--control-height,2.5rem)] w-full rounded-ui border border-border bg-surface px-3 text-sm text-foreground placeholder:text-muted",
        "outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20",
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-2", className)}>
      <span className="label text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

/*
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

/*
 * TextField: a text input with an optional leading icon, prefix or suffix text, a clear button,
 * a show/hide toggle for passwords and a character count. TextArea is the multi-line version and
 * can grow with its content. Both pick up label, hint and validation state from a FormField.
 *
 * Use when: any single- or multi-line text entry: names, emails, URLs, prices, search, passwords,
 * messages. Wrap it in FormField for the label and error message.
 *
 * Usage:
 * ```tsx
 * <FormField label="Website" error={error}>
 *   <TextField prefix="https://" placeholder="northwind.com" value={url} onChange={(e) => setUrl(e.target.value)} />
 * </FormField>
 * <FormField label="What slows you down?">
 *   <TextArea autoGrow maxLength={500} showCount value={msg} onChange={(e) => setMsg(e.target.value)} />
 * </FormField>
 * ```
 */
const iconButton =
  "flex size-7 shrink-0 items-center justify-center rounded-[calc(var(--radius)*0.5)] text-muted transition-colors hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export type TextFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "prefix"> & {
  /** Icon inside the left edge, like a search or mail icon. */
  icon?: React.ReactNode;
  /** Fixed text before the value, like "https://" or "$". */
  prefix?: React.ReactNode;
  /** Fixed text after the value, like ".com" or "USD". */
  suffix?: React.ReactNode;
  /** Shows a clear button when there is a value. Called when it is pressed. */
  onClear?: () => void;
  /** Shows "12 / 80" under the field. Needs maxLength. */
  showCount?: boolean;
  /** Overrides the state from FormField. */
  status?: FieldStatus;
  /** Classes for the outer wrapper. `className` goes on the input. */
  wrapperClassName?: string;
};

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { icon, prefix, suffix, onClear, showCount, status, wrapperClassName, className, type = "text", disabled, readOnly, ...props },
  ref,
) {
  const field = useFormField();
  const [reveal, setReveal] = React.useState(false);
  const [typed, setLength] = React.useState(String(props.defaultValue ?? "").length);
  const length = props.value !== undefined ? String(props.value).length : typed;
  const inner = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => inner.current!);

  const state = status ?? field?.status;
  const isDisabled = disabled ?? field?.disabled;
  const password = type === "password";
  const hasValue = length > 0;
  const countId = showCount && props.maxLength ? `${props.id ?? field?.id ?? "field"}-count` : undefined;
  const describedBy = [props["aria-describedby"] ?? field?.["aria-describedby"], countId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex min-w-0 flex-col gap-1", wrapperClassName)}>
      <div
        className={cn(
          controlClassName({ status: state }),
          "focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/20 flex items-center gap-2 px-0",
          state === "invalid" && "focus-within:border-danger focus-within:ring-danger/20",
          state === "valid" && "focus-within:border-success focus-within:ring-success/20",
          (isDisabled || readOnly) && "bg-surface-2",
          isDisabled && "cursor-not-allowed hover:border-border",
        )}
      >
        {icon && <span aria-hidden className="ml-3 flex shrink-0 text-muted [&_svg]:size-4">{icon}</span>}
        {prefix && <span className={cn("shrink-0 text-sm text-muted", !icon && "ml-3")}>{prefix}</span>}
        <input
          ref={inner}
          id={field?.id}
          aria-invalid={state === "invalid" || undefined}
          aria-required={field?.["aria-required"]}
          {...props}
          aria-describedby={describedBy}
          type={password && reveal ? "text" : type}
          disabled={isDisabled}
          readOnly={readOnly}
          onChange={(e) => {
            setLength(e.target.value.length);
            props.onChange?.(e);
          }}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted disabled:cursor-not-allowed disabled:text-muted",
            !icon && !prefix && "pl-3",
            !suffix && !onClear && !password && "pr-3",
            className,
          )}
        />
        {onClear && hasValue && !isDisabled && !readOnly && (
          <button
            type="button"
            aria-label="Clear"
            className={cn(iconButton, !suffix && !password && "mr-1.5")}
            onClick={() => {
              onClear();
              setLength(0);
              inner.current?.focus();
            }}
          >
            <X className="size-3.5" />
          </button>
        )}
        {password && (
          <button
            type="button"
            aria-label={reveal ? "Hide password" : "Show password"}
            aria-pressed={reveal}
            disabled={isDisabled}
            className={cn(iconButton, "mr-1.5")}
            onClick={() => setReveal((r) => !r)}
          >
            {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
        {suffix && <span className="shrink-0 pr-3 text-sm text-muted">{suffix}</span>}
      </div>
      {countId && <Count id={countId} length={length} max={props.maxLength!} />}
    </div>
  );
});

function Count({ id, length, max }: { id: string; length: number; max: number }) {
  const near = length >= max * 0.9;
  return (
    <p id={id} className={cn("self-end text-xs tabular-nums", near ? "text-warning" : "text-muted")}>
      {length} / {max}
      <span className="sr-only"> characters</span>
    </p>
  );
}

export type TextAreaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Grows with its content up to `maxRows`, instead of scrolling. */
  autoGrow?: boolean;
  maxRows?: number;
  /** Shows "120 / 500" under the field. Needs maxLength. */
  showCount?: boolean;
  status?: FieldStatus;
  wrapperClassName?: string;
};

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { autoGrow, maxRows = 10, rows = 3, showCount, status, wrapperClassName, className, disabled, ...props },
  ref,
) {
  const field = useFormField();
  const inner = React.useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(ref, () => inner.current!);
  const [typed, setLength] = React.useState(String(props.defaultValue ?? "").length);
  const length = props.value !== undefined ? String(props.value).length : typed;
  const state = status ?? field?.status;
  const countId = showCount && props.maxLength ? `${props.id ?? field?.id ?? "field"}-count` : undefined;
  const describedBy = [props["aria-describedby"] ?? field?.["aria-describedby"], countId].filter(Boolean).join(" ") || undefined;

  const fit = React.useCallback(() => {
    const el = inner.current;
    if (!autoGrow || !el) return;
    const line = parseFloat(getComputedStyle(el).lineHeight) || 20;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, line * maxRows + 18)}px`;
  }, [autoGrow, maxRows]);

  React.useLayoutEffect(() => {
    fit();
  }, [props.value, fit]);

  return (
    <div className={cn("flex min-w-0 flex-col gap-1", wrapperClassName)}>
      <textarea
        ref={inner}
        id={field?.id}
        aria-invalid={state === "invalid" || undefined}
        aria-required={field?.["aria-required"]}
        rows={rows}
        {...props}
        aria-describedby={describedBy}
        disabled={disabled ?? field?.disabled}
        onChange={(e) => {
          setLength(e.target.value.length);
          fit();
          props.onChange?.(e);
        }}
        className={cn(controlClassName({ status: state }), "h-auto py-2 leading-5 read-only:bg-surface-2", autoGrow ? "resize-none" : "resize-y", className)}
      />
      {countId && <Count id={countId} length={length} max={props.maxLength!} />}
    </div>
  );
});
