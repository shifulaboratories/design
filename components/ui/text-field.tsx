"use client";
/**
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
import * as React from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName, useFormField, type FieldStatus } from "@/components/ui/form-field";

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
