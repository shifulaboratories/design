"use client";
/**
 * DatePicker: a button that shows the chosen date and opens a month calendar in a popover.
 * Full keyboard support (arrows by day and week, PageUp/PageDown by month, Home/End for the week,
 * Enter to pick, Escape to close), min and max dates, blocked dates like weekends, a clear
 * button, and the invalid state from a FormField. Also exports the inline Calendar on its own.
 *
 * Use when: picking one calendar date: a start date, deadline, appointment day or launch date.
 * For a time slot use BookingCalendar; for typed dates people know by heart (birthdays) use a text field.
 *
 * Usage:
 * ```tsx
 * <FormField label="Ideal start date" error={errors.start}>
 *   <DatePicker value={start} onValueChange={setStart} min={new Date()} isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6} />
 * </FormField>
 * ```
 */
import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { controlClassName, useFormField, type FieldStatus } from "@/components/ui/input";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Dec 18, 2026". Written by hand so server and browser render the same text. */
export function formatDate(d: Date) {
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
};
const noop = () => () => {};
/** Today's date, read on the client only so a server render in another time zone can't mismatch. */
function useToday() {
  const key = React.useSyncExternalStore(
    noop,
    () => new Date().toDateString(),
    () => null,
  );
  return React.useMemo(() => (key ? startOfDay(new Date(key)) : null), [key]);
}
const sameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export type CalendarProps = {
  value?: Date | null;
  onValueChange?: (date: Date) => void;
  min?: Date;
  max?: Date;
  /** Blocks days before today. */
  disablePast?: boolean;
  isDateDisabled?: (date: Date) => boolean;
  /** 0 = Sunday, 1 = Monday. */
  weekStartsOn?: 0 | 1;
  /** Focus the selected (or today's) day on mount, as when a popover opens. */
  autoFocus?: boolean;
  onEscape?: () => void;
  className?: string;
};

export function Calendar({ value, onValueChange, min: minProp, max, disablePast, isDateDisabled, weekStartsOn = 0, autoFocus, onEscape, className }: CalendarProps) {
  const today = useToday();
  const min = disablePast && today && (!minProp || today > minProp) ? today : minProp;
  const [focus, setFocus] = React.useState<Date>(() => {
    const now = startOfDay(new Date());
    return startOfDay(value ?? (min && min > now ? min : now));
  });
  const [keyboard, setKeyboard] = React.useState(!!autoFocus);
  const grid = React.useRef<HTMLTableElement>(null);
  const titleId = React.useId();

  const lo = min ? startOfDay(min) : undefined;
  const hi = max ? startOfDay(max) : undefined;
  const blocked = (d: Date) => (lo && d < lo) || (hi && d > hi) || !!isDateDisabled?.(d);

  React.useEffect(() => {
    if (keyboard) grid.current?.querySelector<HTMLButtonElement>("[tabindex='0']")?.focus();
  }, [focus, keyboard]);

  const first = new Date(focus.getFullYear(), focus.getMonth(), 1);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  const start = addDays(first, -lead);
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const dayOrder = Array.from({ length: 7 }, (_, i) => (i + weekStartsOn) % 7);

  function clamp(d: Date) {
    if (lo && d < lo) return lo;
    if (hi && d > hi) return hi;
    return d;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const dow = (focus.getDay() - weekStartsOn + 7) % 7;
    const next: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      PageUp: () => (e.shiftKey ? addMonths(focus, -12) : addMonths(focus, -1)),
      PageDown: () => (e.shiftKey ? addMonths(focus, 12) : addMonths(focus, 1)),
      Home: () => addDays(focus, -dow),
      End: () => addDays(focus, 6 - dow),
    };
    if (next[e.key]) {
      e.preventDefault();
      setKeyboard(true);
      setFocus(clamp(next[e.key]()));
    } else if (e.key === "Escape" && onEscape) {
      e.preventDefault();
      onEscape();
    }
  }

  const canPrev = !lo || new Date(focus.getFullYear(), focus.getMonth(), 0) >= lo;
  const canNext = !hi || new Date(focus.getFullYear(), focus.getMonth() + 1, 1) <= hi;
  const nav =
    "flex size-8 items-center justify-center rounded-[calc(var(--radius)*0.5)] text-muted transition-colors hover:bg-surface-2 hover:text-foreground disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

  return (
    <div className={cn("w-full max-w-[17.5rem] select-none", className)}>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className={nav} aria-label="Previous month" disabled={!canPrev} onClick={() => setFocus(clamp(addMonths(focus, -1)))}>
          <ChevronLeft className="size-4" />
        </button>
        <p id={titleId} aria-live="polite" className="text-sm font-semibold text-foreground">
          {MONTHS[focus.getMonth()]} {focus.getFullYear()}
        </p>
        <button type="button" className={nav} aria-label="Next month" disabled={!canNext} onClick={() => setFocus(clamp(addMonths(focus, 1)))}>
          <ChevronRight className="size-4" />
        </button>
      </div>
      <table ref={grid} role="grid" aria-labelledby={titleId} className="w-full table-fixed border-collapse" onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {dayOrder.map((d) => (
              <th key={d} scope="col" abbr={DAYS[d]} className="pb-1 text-center text-[11px] font-medium text-muted">
                {DAYS[d].slice(0, 2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((d) => {
                const outside = d.getMonth() !== focus.getMonth();
                const off = blocked(d);
                const picked = sameDay(d, value);
                const isToday = sameDay(d, today);
                const focused = sameDay(d, focus);
                return (
                  <td key={d.toISOString()} className="p-px text-center" role="gridcell" aria-selected={picked || undefined}>
                    <button
                      type="button"
                      tabIndex={focused ? 0 : -1}
                      aria-label={`${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}${isToday ? " (today)" : ""}`}
                      aria-current={isToday ? "date" : undefined}
                      aria-disabled={off || undefined}
                      onClick={() => {
                        if (off) return;
                        setFocus(d);
                        onValueChange?.(d);
                      }}
                      className={cn(
                        "relative mx-auto flex h-9 w-full max-w-9 min-w-6 items-center justify-center rounded-[calc(var(--radius)*0.55)] text-sm tabular-nums transition-colors",
                        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
                        picked
                          ? "bg-primary font-semibold text-primary-foreground"
                          : off
                            ? "cursor-not-allowed text-muted line-through decoration-muted/60"
                            : outside
                              ? "text-muted hover:bg-surface-2"
                              : "text-foreground hover:bg-surface-2",
                        isToday && !picked && "font-semibold",
                      )}
                    >
                      {d.getDate()}
                      {isToday && <span aria-hidden className={cn("absolute bottom-1 size-1 rounded-full", picked ? "bg-primary-foreground" : "bg-accent")} />}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type DatePickerProps = Omit<CalendarProps, "autoFocus" | "onEscape" | "value" | "onValueChange" | "className"> & {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date | null) => void;
  placeholder?: string;
  /** Shows a button to clear the date. */
  clearable?: boolean;
  /** How the chosen date reads on the button. */
  format?: (date: Date) => string;
  status?: FieldStatus;
  disabled?: boolean;
  id?: string;
  /** Popover side. "end" right-aligns it with the button. */
  align?: "start" | "end";
  className?: string;
};

export function DatePicker({
  value,
  defaultValue = null,
  onValueChange,
  placeholder = "Pick a date",
  clearable,
  format = formatDate,
  status,
  disabled,
  id,
  align = "start",
  className,
  ...calendar
}: DatePickerProps) {
  const field = useFormField();
  const [inner, setInner] = React.useState<Date | null>(defaultValue);
  const date = value !== undefined ? value : inner;
  const [open, setOpen] = React.useState(false);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const auto = React.useId();
  const state = status ?? field?.status;
  const isDisabled = disabled ?? field?.disabled;
  const dialogId = `${auto}-dialog`;

  function set(d: Date | null) {
    setInner(d);
    onValueChange?.(d);
  }
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div
      className={cn("relative min-w-0", className)}
      onBlur={(e) => {
        if (open && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        id={id ?? field?.id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-describedby={field?.["aria-describedby"]}
        aria-invalid={state === "invalid" || undefined}
        disabled={isDisabled}
        onClick={() => setOpen((o) => !o)}
        className={cn(controlClassName({ status: state }), "flex cursor-pointer items-center gap-2 text-left", clearable && date && "pr-9")}
      >
        <CalendarDays aria-hidden className="size-4 shrink-0 text-muted" />
        <span className={cn("flex-1 truncate", !date && "text-muted")}>{date ? format(date) : placeholder}</span>
      </button>
      {clearable && date && !isDisabled && (
        <button
          type="button"
          aria-label="Clear date"
          onClick={() => {
            set(null);
            trigger.current?.focus();
          }}
          className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-[calc(var(--radius)*0.5)] text-muted hover:bg-surface-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
        >
          <X className="size-3.5" />
        </button>
      )}
      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-label="Choose a date"
          className={cn("absolute top-full z-30 mt-1.5 rounded-[calc(var(--radius)*0.9)] border border-border bg-surface p-3 shadow-ui", align === "end" ? "right-0" : "left-0")}
        >
          <Calendar
            {...calendar}
            value={date}
            autoFocus
            onEscape={close}
            onValueChange={(d) => {
              set(d);
              close();
            }}
          />
        </div>
      )}
    </div>
  );
}
