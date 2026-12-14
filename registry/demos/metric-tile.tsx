import { MetricRow, MetricTile } from "@/components/ui/metric-tile";

export default function MetricTileDemo() {
  return (
    <MetricRow className="max-w-4xl">
      <MetricTile
        label="Freight booked this month"
        value="2,486,150"
        prefix="$"
        segments={[
          { value: 12, opacity: 0.25, label: "Quoted" },
          { value: 30, opacity: 0.45, label: "Tendered" },
          { value: 18, label: "In transit" },
          { value: 10, opacity: 0.45, label: "Delivered" },
          { value: 20, opacity: 0.6, label: "Invoiced" },
        ]}
        footnote="318 loads"
        footnoteMuted="across 41 lanes"
      />
      <MetricTile
        label="Slowest carrier payout"
        value="47"
        unit="days"
        tone="warning"
        segments={[
          { value: 72, label: "Waiting" },
          { value: 28, tone: "muted", label: "Remaining terms" },
        ]}
        marker={50}
        markerLabel="Net-30 terms"
        footnote="Ridgeway Haulage"
        footnoteMuted="· Invoice 8812"
      />
      <MetricTile
        label="Paid out in May"
        value="1,104,800"
        prefix="$"
        tone="success"
        segments={[
          { value: 74, label: "Paid" },
          { value: 26, tone: "muted", label: "To goal" },
        ]}
        footnote="226 loads settled"
        footnoteMuted="· $1.5M goal"
      />
    </MetricRow>
  );
}
