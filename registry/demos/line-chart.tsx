"use client";
import * as React from "react";
import { AreaChart, LineChart, type LineChartState } from "@/components/ui/line-chart";
import { SegmentedControl } from "@/components/ui/tabs";

const states: { value: LineChartState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

const weeks = ["Apr 7", "Apr 14", "Apr 21", "Apr 28", "May 5", "May 12", "May 19", "May 26", "Jun 2", "Jun 9", "Jun 16", "Jun 23"];
const signups = [412, 438, 401, 466, 495, 488, 531, 560, 548, 602, 634, 671];
const activated = [188, 205, 192, 221, 248, 251, 280, 301, 296, 338, 362, 389];
const paid = [41, 44, 39, 52, 58, 55, 63, 71, 68, 80, null, null];
const target = weeks.map((_, i) => 420 + i * 22);

export default function LineChartDemo() {
  const [state, setState] = React.useState<LineChartState>("ready");
  return (
    <div className="flex w-full max-w-3xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <LineChart
        state={state}
        onRetry={() => setState("ready")}
        title="Trial funnel by week"
        value="671"
        caption="signups, week of Jun 23 · +5.8%"
        labels={weeks}
        area
        series={[
          { name: "Signups", values: signups },
          { name: "Activated", values: activated, tone: "success" },
          { name: "Paid (pending)", values: paid, tone: "warning" },
          { name: "Target", values: target, tone: "muted", dashed: true },
        ]}
      />
      <AreaChart
        className="mt-3"
        label="Weekly signups"
        value="671"
        delta={{ value: "5.8%", direction: "up", hint: "vs last week" }}
        points={weeks.map((label, i) => ({ label, value: signups[i], compare: target[i] }))}
        compareLabel="Target"
      />
    </div>
  );
}
