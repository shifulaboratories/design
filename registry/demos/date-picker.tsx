"use client";

import * as React from "react";
import { Calendar, DatePicker } from "@/components/ui/date-picker";
import { FormField } from "@/components/ui/form-field";

const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

export default function DatePickerDemo() {
  const [start, setStart] = React.useState<Date | null>(new Date(2027, 0, 11));
  const [day, setDay] = React.useState<Date>(new Date(2027, 0, 14));
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6 sm:flex-row sm:items-start">
      <div className="flex flex-1 flex-col gap-5">
        <FormField label="Kickoff date" description="Weekdays only.">
          <DatePicker value={start} onValueChange={setStart} isDateDisabled={weekend} clearable />
        </FormField>
        <FormField label="Go-live" optional>
          <DatePicker placeholder="Flexible" />
        </FormField>
        <FormField label="Contract end" error="Pick a date after the start date">
          <DatePicker defaultValue={new Date(2026, 11, 1)} />
        </FormField>
      </div>
      <div className="rounded-ui border border-border bg-surface p-3 shadow-ui">
        <Calendar value={day} onValueChange={setDay} isDateDisabled={weekend} weekStartsOn={1} />
      </div>
    </div>
  );
}
