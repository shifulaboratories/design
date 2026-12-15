"use client";
/**
 * Select: a styled native select with a placeholder, option groups and disabled options. Native
 * means the phone's own picker, typeahead and full keyboard and screen-reader support for free.
 * Picks up label, hint and validation state from a FormField.
 *
 * Use when: choosing one value from a short, known list (under ~15 options) like company size,
 * role or country. For long lists, search or multi-select use Combobox.
 *
 * Usage:
 * ```tsx
 * <FormField label="Company size" error={errors.size}>
 *   <Select placeholder="Choose…" options={["1–10", "11–50", "51–200", "200+"]} value={size} onChange={(e) => setSize(e.target.value)} />
 * </FormField>
 * ```
 */
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName, useFormField, type FieldStatus } from "@/components/ui/form-field";

export type SelectOption = string | { value: string; label?: string; disabled?: boolean };
export type SelectGroup = { group: string; options: SelectOption[] };

export type SelectProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  options: (SelectOption | SelectGroup)[];
  /** First, empty option shown until something is picked. */
  placeholder?: string;
  status?: FieldStatus;
  wrapperClassName?: string;
};

function Option({ option }: { option: SelectOption }) {
  const o = typeof option === "string" ? { value: option } : option;
  return (
    <option value={o.value} disabled={o.disabled}>
      {o.label ?? o.value}
    </option>
  );
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, status, wrapperClassName, className, disabled, ...props },
  ref,
) {
  const field = useFormField();
  const state = status ?? field?.status;
  const [inner, setInner] = React.useState(String(props.defaultValue ?? ""));
  const empty = (props.value !== undefined ? String(props.value) : inner) === "";

  return (
    <div className={cn("relative min-w-0", wrapperClassName)}>
      <select
        ref={ref}
        id={field?.id}
        aria-describedby={field?.["aria-describedby"]}
        aria-invalid={state === "invalid" || undefined}
        aria-required={field?.["aria-required"]}
        {...props}
        disabled={disabled ?? field?.disabled}
        onChange={(e) => {
          setInner(e.target.value);
          props.onChange?.(e);
        }}
        className={cn(controlClassName({ status: state }), "cursor-pointer appearance-none pr-9 [&_option]:text-foreground", empty && placeholder && "text-muted", className)}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o, i) =>
          typeof o === "object" && "group" in o ? (
            <optgroup key={o.group} label={o.group}>
              {o.options.map((x, j) => (
                <Option key={j} option={x} />
              ))}
            </optgroup>
          ) : (
            <Option key={i} option={o} />
          ),
        )}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" />
    </div>
  );
});
