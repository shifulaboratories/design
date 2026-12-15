"use client";
/**
 * Combobox: a searchable select. Type to filter, arrow keys to move, Enter to pick, Escape to close.
 * Single or multiple (picked values become removable chips), with option descriptions, groups,
 * a "Create …" row for new values, and loading and empty states. Follows the ARIA 1.2 combobox
 * pattern and picks up label, hint and validation state from a FormField.
 *
 * Use when: picking from a long list (countries, tools, owners, tags) where typing is faster than
 * scrolling, or picking several values at once. For a short fixed list use Select.
 *
 * Usage:
 * ```tsx
 * <FormField label="Tools you use today">
 *   <Combobox
 *     multiple
 *     creatable
 *     options={[{ value: "hubspot", label: "HubSpot", group: "CRM" }, { value: "zapier", label: "Zapier", group: "Automation" }]}
 *     value={tools}
 *     onValueChange={setTools}
 *   />
 * </FormField>
 * ```
 */
import * as React from "react";
import { Check, ChevronDown, LoaderCircle, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName, useFormField, type FieldStatus } from "@/components/ui/form-field";

export type ComboboxOption = {
  value: string;
  label: string;
  description?: string;
  /** Options with the same group are listed under one heading. */
  group?: string;
  disabled?: boolean;
};

type Base = {
  options: ComboboxOption[];
  placeholder?: string;
  /** Shown when nothing matches the search. */
  emptyText?: string;
  /** Shows a spinner row instead of options, e.g. while results load. */
  loading?: boolean;
  /** Offers "Create “text”" when the search matches nothing exactly. */
  creatable?: boolean;
  /** Called with the new label when a value is created; it is also added to the value. */
  onCreate?: (label: string) => void;
  /** Called as the search text changes, for loading options from a server. */
  onSearchChange?: (search: string) => void;
  status?: FieldStatus;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
};

export type ComboboxProps =
  | (Base & { multiple?: false; value?: string | null; defaultValue?: string | null; onValueChange?: (value: string | null) => void })
  | (Base & { multiple: true; value?: string[]; defaultValue?: string[]; onValueChange?: (value: string[]) => void; max?: number });

type Row = { kind: "option"; option: ComboboxOption } | { kind: "create"; label: string };

export function Combobox(props: ComboboxProps) {
  const { options, placeholder = "Search…", emptyText = "No matches", loading, creatable, onCreate, onSearchChange, disabled, className } = props;
  const field = useFormField();
  const auto = React.useId();
  const inputId = props.id ?? field?.id ?? `${auto}-input`;
  const listId = `${auto}-list`;
  const state = props.status ?? field?.status;
  const isDisabled = disabled ?? field?.disabled;

  const [innerOne, setInnerOne] = React.useState<string | null>(!props.multiple ? (props.defaultValue ?? null) : null);
  const [innerMany, setInnerMany] = React.useState<string[]>(props.multiple ? (props.defaultValue ?? []) : []);
  const [created, setCreated] = React.useState<ComboboxOption[]>([]);
  const all = React.useMemo(() => [...options, ...created.filter((c) => !options.some((o) => o.value === c.value))], [options, created]);
  const selected: string[] = props.multiple ? (props.value ?? innerMany) : [props.value !== undefined ? props.value : innerOne].filter((v): v is string => !!v);
  const labelOf = (v: string) => all.find((o) => o.value === v)?.label ?? v;

  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [typing, setTyping] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const max = props.multiple ? props.max : undefined;
  const full = max !== undefined && selected.length >= max;

  const q = typing ? search.trim().toLowerCase() : "";
  const groups = [...new Set(all.map((o) => o.group ?? ""))];
  const matches = all
    .filter((o) => !q || o.label.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q))
    .sort((a, b) => groups.indexOf(a.group ?? "") - groups.indexOf(b.group ?? ""));
  const exact = all.some((o) => o.label.toLowerCase() === q);
  const rows: Row[] = [...matches.map((option) => ({ kind: "option" as const, option }))];
  if (creatable && q && !exact) rows.push({ kind: "create", label: search.trim() });
  const enabled = (r?: Row) => !!r && (r.kind === "create" || !r.option.disabled);

  // Keep the active row in view.
  React.useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function commit(next: string[]) {
    if (props.multiple) {
      setInnerMany(next);
      props.onValueChange?.(next);
    } else {
      const v = next[0] ?? null;
      setInnerOne(v);
      props.onValueChange?.(v);
    }
  }

  function choose(row: Row) {
    let value: string;
    if (row.kind === "create") {
      value = row.label;
      setCreated((c) => [...c, { value, label: row.label }]);
      onCreate?.(row.label);
    } else {
      if (row.option.disabled) return;
      value = row.option.value;
    }
    if (props.multiple) {
      if (selected.includes(value)) commit(selected.filter((v) => v !== value));
      else if (!full) commit([...selected, value]);
      setSearch("");
      setTyping(false);
      onSearchChange?.("");
    } else {
      commit([value]);
      setOpen(false);
      setTyping(false);
    }
  }

  function openAt(index: number) {
    setOpen(true);
    const firstSelected = rows.findIndex((r) => r.kind === "option" && selected.includes(r.option.value));
    setActive(index >= 0 ? index : Math.max(firstSelected, 0));
  }

  function move(delta: number) {
    if (!open) return openAt(-1);
    if (!rows.length) return;
    let i = active;
    for (let n = 0; n < rows.length; n++) {
      i = (i + delta + rows.length) % rows.length;
      if (enabled(rows[i])) break;
    }
    setActive(i);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (e.altKey) return openAt(-1);
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Home" && open) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && open) {
      e.preventDefault();
      setActive(rows.length - 1);
    } else if (e.key === "Enter") {
      if (open && enabled(rows[active])) {
        e.preventDefault();
        choose(rows[active]);
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setTyping(false);
      } else if (!props.multiple && selected.length) {
        e.preventDefault();
        commit([]);
      }
    } else if (e.key === "Backspace" && props.multiple && !search && selected.length) {
      commit(selected.slice(0, -1));
    } else if (e.key === "Tab") {
      setOpen(false);
      setTyping(false);
    }
  }

  const shown = props.multiple ? search : typing ? search : selected[0] ? labelOf(selected[0]) : "";
  const activeRow = open ? rows[active] : undefined;
  const optionId = (i: number) => `${auto}-opt-${i}`;

  let lastGroup: string | undefined;
  return (
    <div
      className={cn("relative min-w-0", className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setOpen(false);
          setTyping(false);
        }
      }}
    >
      <div
        onClick={() => {
          if (isDisabled) return;
          inputRef.current?.focus();
          if (!open) openAt(-1);
        }}
        className={cn(
          controlClassName({ status: state }),
          "flex h-auto min-h-[var(--control-height,2.5rem)] cursor-text flex-wrap items-center gap-1.5 py-1.5 pr-9",
          "focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/20",
          state === "invalid" && "focus-within:border-danger focus-within:ring-danger/20",
          isDisabled && "cursor-not-allowed bg-surface-2 hover:border-border",
        )}
      >
        {props.multiple &&
          selected.map((v) => (
            <span key={v} className="inline-flex max-w-full items-center gap-1 rounded-[calc(var(--radius)*0.45)] bg-surface-2 py-0.5 pr-0.5 pl-2 text-xs font-medium text-foreground">
              <span className="truncate">{labelOf(v)}</span>
              <button
                type="button"
                aria-label={`Remove ${labelOf(v)}`}
                disabled={isDisabled}
                onClick={(e) => {
                  e.stopPropagation();
                  commit(selected.filter((x) => x !== v));
                  inputRef.current?.focus();
                }}
                className="flex size-4.5 items-center justify-center rounded-[calc(var(--radius)*0.3)] text-muted hover:bg-foreground/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-label={props["aria-label"]}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeRow ? optionId(active) : undefined}
          aria-describedby={field?.["aria-describedby"]}
          aria-invalid={state === "invalid" || undefined}
          aria-required={field?.["aria-required"]}
          autoComplete="off"
          disabled={isDisabled}
          value={shown}
          placeholder={props.multiple && selected.length ? (full ? "" : "Add more…") : placeholder}
          onChange={(e) => {
            setSearch(e.target.value);
            setTyping(true);
            onSearchChange?.(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={(e) => {
            if (!props.multiple) e.target.select();
          }}
          onKeyDown={onKeyDown}
          className="h-6 min-w-[6ch] flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted disabled:cursor-not-allowed"
        />
        <ChevronDown aria-hidden className={cn("pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted transition-transform motion-reduce:transition-none", open && "rotate-180")} />
      </div>

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-multiselectable={props.multiple || undefined}
        aria-label={typeof props["aria-label"] === "string" ? props["aria-label"] : "Options"}
        hidden={!open}
        className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-64 overflow-auto rounded-[calc(var(--radius)*0.8)] border border-border bg-surface p-1 shadow-ui"
      >
        {loading ? (
          <li role="presentation" className="flex items-center gap-2 px-2.5 py-2 text-sm text-muted">
            <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" /> Loading…
          </li>
        ) : rows.length === 0 ? (
          <li role="presentation" className="px-2.5 py-2 text-sm text-muted">
            {emptyText}
          </li>
        ) : (
          rows.map((r, i) => {
            const isActive = i === active;
            if (r.kind === "create") {
              return (
                <li
                  key="__create"
                  id={optionId(i)}
                  data-index={i}
                  role="option"
                  aria-selected={false}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => setActive(i)}
                  onClick={() => choose(r)}
                  className={cn("flex cursor-pointer items-center gap-2 rounded-[calc(var(--radius)*0.5)] px-2.5 py-2 text-sm text-foreground", isActive && "bg-surface-2")}
                >
                  <Plus aria-hidden className="size-4 text-accent" />
                  Create “{r.label}”
                </li>
              );
            }
            const o = r.option;
            const on = selected.includes(o.value);
            const heading = o.group && o.group !== lastGroup ? o.group : undefined;
            lastGroup = o.group;
            const blocked = o.disabled || (!on && full);
            return (
              <React.Fragment key={o.value}>
                {heading && (
                  <li role="presentation" className="label px-2.5 pt-2.5 pb-1 text-muted">
                    {heading}
                  </li>
                )}
                <li
                  id={optionId(i)}
                  data-index={i}
                  role="option"
                  aria-selected={on}
                  aria-disabled={blocked || undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => !o.disabled && setActive(i)}
                  onClick={() => !blocked && choose(r)}
                  className={cn(
                    "flex items-start gap-2 rounded-[calc(var(--radius)*0.5)] px-2.5 py-2 text-sm",
                    blocked ? "cursor-not-allowed text-muted" : "cursor-pointer text-foreground",
                    isActive && !o.disabled && "bg-surface-2",
                  )}
                >
                  <Check aria-hidden className={cn("mt-0.5 size-4 shrink-0 text-accent", !on && "invisible")} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate">{o.label}</span>
                    {o.description && <span className="text-xs text-muted">{o.description}</span>}
                  </span>
                </li>
              </React.Fragment>
            );
          })
        )}
      </ul>
      <span className="sr-only" aria-live="polite">
        {open && !loading ? `${matches.length} ${matches.length === 1 ? "result" : "results"}` : ""}
      </span>
    </div>
  );
}
