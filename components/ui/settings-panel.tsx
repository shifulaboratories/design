"use client";
/**
 * SettingsPanel: settings sections with a title and description on the left and a white card of rows on the right.
 * Each row has a label, help text and a control (switch, select, text input or segmented choice). A Save / Cancel
 * bar appears only when something has changed.
 *
 * Use when: you are building a settings, preferences or configuration page in a SaaS dashboard.
 *
 * Usage:
 * ```tsx
 * <SettingsPanel
 *   sections={[{
 *     title: "Notifications",
 *     description: "Choose what reaches your inbox.",
 *     rows: [{ id: "digest", label: "Weekly digest", help: "Every Monday at 9am.", control: { type: "switch", value: true } }],
 *   }]}
 *   onSave={(values) => console.log(values)}
 * />
 * ```
 */
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SettingsValue = string | boolean;

export type SettingsOption = { label: string; value: string };

export type SettingsControl =
  | { type: "switch"; value: boolean }
  | { type: "select"; value: string; options: SettingsOption[] }
  | { type: "text"; value: string; placeholder?: string; prefix?: string; suffix?: string }
  | { type: "segmented"; value: string; options: SettingsOption[] };

export type SettingsRow = {
  id: string;
  label: string;
  help?: React.ReactNode;
  control: SettingsControl;
};

export type SettingsSection = {
  title: string;
  description?: React.ReactNode;
  rows: SettingsRow[];
};

export type SettingsPanelProps = {
  sections: SettingsSection[];
  onSave?: (values: Record<string, SettingsValue>) => void;
  onCancel?: () => void;
  saveLabel?: string;
  cancelLabel?: string;
  className?: string;
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function initialValues(sections: SettingsSection[]) {
  const out: Record<string, SettingsValue> = {};
  for (const s of sections) for (const r of s.rows) out[r.id] = r.control.value;
  return out;
}

function SwitchControl({
  id,
  checked,
  label,
  describedBy,
  onChange,
}: {
  id: string;
  checked: boolean;
  label: string;
  describedBy?: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-describedby={describedBy}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-pill border border-border transition-colors",
        checked ? "bg-accent" : "bg-surface-2",
        focus,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute size-3.5 rounded-pill shadow-sm transition-transform motion-reduce:transition-none",
          checked ? "translate-x-[18px] bg-accent-foreground" : "translate-x-[2px] bg-foreground/70",
        )}
      />
    </button>
  );
}

function SelectControl({
  id,
  value,
  options,
  describedBy,
  onChange,
}: {
  id: string;
  value: string;
  options: SettingsOption[];
  describedBy?: string;
  onChange: (v: string) => void;
}) {
  return (
    <span className="relative inline-flex w-full sm:w-52">
      <select
        id={id}
        value={value}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-9 w-full appearance-none rounded-control border border-border bg-surface pl-3 pr-8 text-[13px] text-foreground shadow-ui outline-none transition-colors hover:bg-surface-2/60",
          "focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20",
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted" />
    </span>
  );
}

function TextControl({
  id,
  value,
  placeholder,
  prefix,
  suffix,
  describedBy,
  onChange,
}: {
  id: string;
  value: string;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  describedBy?: string;
  onChange: (v: string) => void;
}) {
  return (
    <span className="flex h-9 w-full items-center overflow-hidden rounded-control border border-border bg-surface text-[13px] shadow-ui transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 sm:w-64">
      {prefix && <span className="flex h-full items-center border-r border-border bg-surface-2 px-2.5 text-muted">{prefix}</span>}
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-foreground outline-none placeholder:text-muted"
      />
      {suffix && <span className="flex h-full items-center px-2.5 text-muted">{suffix}</span>}
    </span>
  );
}

function SegmentedControl({
  label,
  value,
  options,
  describedBy,
  onChange,
}: {
  label: string;
  describedBy?: string;
  value: string;
  options: SettingsOption[];
  onChange: (v: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} aria-describedby={describedBy} className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-control bg-surface-2 p-0.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-7 shrink-0 rounded-[calc(var(--control-radius)-2px)] px-3 text-xs font-medium transition-colors",
              on ? "bg-surface text-foreground shadow-ui" : "text-muted hover:text-foreground",
              focus,
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsPanel({
  sections,
  onSave,
  onCancel,
  saveLabel = "Save changes",
  cancelLabel = "Cancel",
  className,
}: SettingsPanelProps) {
  const [saved, setSaved] = React.useState(() => initialValues(sections));
  const [values, setValues] = React.useState(saved);
  const baseId = React.useId();

  const changed = Object.keys(values).filter((k) => values[k] !== saved[k]).length;
  const set = (id: string, v: SettingsValue) => setValues((prev) => ({ ...prev, [id]: v }));

  function save() {
    setSaved(values);
    onSave?.(values);
  }

  function cancel() {
    setValues(saved);
    onCancel?.();
  }

  return (
    <div className={cn("flex w-full flex-col", className)}>
      <div className="flex flex-col divide-y divide-border">
        {sections.map((section) => (
          <section
            key={section.title}
            aria-label={section.title}
            className="grid grid-cols-[minmax(0,1fr)] gap-4 py-6 first:pt-0 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8"
          >
            <div>
              <h3 className="text-[14px] font-semibold tracking-tight text-foreground">{section.title}</h3>
              {section.description && <p className="mt-1 text-[13px] leading-relaxed text-muted">{section.description}</p>}
            </div>
            <div className="rounded-[calc(var(--radius)+6px)] bg-surface-2 p-1.5">
              <ul className="divide-y divide-border overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
                {section.rows.map((row) => {
                  const id = `${baseId}-${row.id}`;
                  const helpId = row.help ? `${id}-help` : undefined;
                  const c = row.control;
                  const v = values[row.id];
                  return (
                    <li key={row.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                      <div className="min-w-0">
                        {c.type === "segmented" ? (
                          <p className="text-[13px] font-medium text-foreground">{row.label}</p>
                        ) : (
                          <label htmlFor={id} className="text-[13px] font-medium text-foreground">
                            {row.label}
                          </label>
                        )}
                        {row.help && (
                          <p id={helpId} className="mt-0.5 text-xs leading-relaxed text-muted">
                            {row.help}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0">
                        {c.type === "switch" && (
                          <SwitchControl id={id} checked={v === true} label={row.label} describedBy={helpId} onChange={(n) => set(row.id, n)} />
                        )}
                        {c.type === "select" && (
                          <SelectControl id={id} value={String(v)} options={c.options} describedBy={helpId} onChange={(n) => set(row.id, n)} />
                        )}
                        {c.type === "text" && (
                          <TextControl
                            id={id}
                            value={String(v)}
                            placeholder={c.placeholder}
                            prefix={c.prefix}
                            suffix={c.suffix}
                            describedBy={helpId}
                            onChange={(n) => set(row.id, n)}
                          />
                        )}
                        {c.type === "segmented" && (
                          <SegmentedControl label={row.label} value={String(v)} options={c.options} describedBy={helpId} onChange={(n) => set(row.id, n)} />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ))}
      </div>

      {changed > 0 && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="sticky bottom-3 mt-2 flex flex-wrap items-center justify-between gap-3 rounded-ui border border-border bg-surface px-4 py-2.5 shadow-ui"
        >
          <p className="flex items-center gap-2 text-[13px] text-muted" aria-live="polite">
            <span aria-hidden className="size-1.5 rounded-full bg-warning" />
            <span className="tabular-nums">
              {changed} unsaved {changed === 1 ? "change" : "changes"}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cancel}
              className={cn(
                "inline-flex h-8 items-center rounded-control border border-border bg-surface px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-2",
                focus,
              )}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={save}
              className={cn(
                "inline-flex h-8 items-center rounded-control bg-primary px-3.5 text-[13px] font-medium text-primary-foreground ring-[3px] ring-primary/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(0_0_0/0.12)] transition-opacity hover:opacity-90",
                focus,
              )}
            >
              {saveLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
