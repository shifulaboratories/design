"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { DrumPicker } from "@/components/ui/drum-picker";

const pad = (n: number) => String(n).padStart(2, "0");
const columns = [
  { label: "Day", options: ["Today", "Tomorrow", "Friday", "Saturday", "Sunday", "Monday"], grow: 1.9 },
  { label: "Hour", options: Array.from({ length: 12 }, (_, i) => String(i + 1)), loop: true },
  { label: "Minute", options: Array.from({ length: 12 }, (_, i) => pad(i * 5)), loop: true },
  { label: "Morning or evening", options: ["AM", "PM"] },
];

export default function DrumPickerDemo() {
  const [[day, hour, minute, half], setValue] = React.useState<string[]>(["Friday", "7", "30", "PM"]);
  return (
    <div className="w-full max-w-sm">
      <p className="display mb-4 text-2xl">Book a table</p>
      <DrumPicker label="Arrival time" columns={columns} value={[day, hour, minute, half]} onValueChange={setValue} />
      <Button size="lg" className="mt-4 w-full">
        Reserve {day}, {hour}:{minute} {half}
      </Button>
    </div>
  );
}
