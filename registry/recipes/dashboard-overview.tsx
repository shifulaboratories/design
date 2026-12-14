import { ActivityFeed } from "@/components/ui/activity-feed";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { MetricRow, MetricTile } from "@/components/ui/metric-tile";
import { SegmentedControl } from "@/components/ui/segmented-control";

/**
 * Dashboard overview: KPI row, a records table and a live activity feed.
 * Built from metric-tile, data-table, activity-feed, segmented-control and badge.
 */

type Order = { id: string; customer: string; status: string; total: string; age: string };

const orders: Order[] = [
  { id: "#4821", customer: "Harbor Coffee Co.", status: "Shipped", total: "$1,240", age: "2h" },
  { id: "#4820", customer: "Linden Dental", status: "Packing", total: "$860", age: "4h" },
  { id: "#4818", customer: "Okafor Builders", status: "Held", total: "$4,310", age: "1d" },
  { id: "#4815", customer: "Northwind Studio", status: "Shipped", total: "$2,095", age: "1d" },
];

const tone = (s: string) => (s === "Shipped" ? "success" : s === "Held" ? "warning" : "accent");

export default function DashboardOverview() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-muted">Operations</p>
          <h1 className="display mt-1 text-3xl">Good morning, Rosa</h1>
        </div>
        <SegmentedControl
          defaultValue="week"
          options={[
            { value: "today", label: "Today" },
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
          ]}
        />
      </div>

      <MetricRow>
        <MetricTile
          label="Orders this week"
          value="1,284"
          segments={[
            { value: 62, label: "Shipped" },
            { value: 26, opacity: 0.5, label: "Packing" },
            { value: 12, tone: "muted", label: "Held" },
          ]}
          footnote="+14%"
          footnoteMuted="vs last week"
        />
        <MetricTile
          label="Average fulfilment"
          value="19"
          unit="hours"
          tone="warning"
          segments={[
            { value: 79, label: "Elapsed" },
            { value: 21, tone: "muted", label: "Remaining" },
          ]}
          marker={100}
          markerLabel="24h target"
          footnote="5h under target"
        />
        <MetricTile
          label="Revenue"
          value="284,920"
          prefix="$"
          tone="success"
          segments={[
            { value: 71, label: "Booked" },
            { value: 29, tone: "muted", label: "To goal" },
          ]}
          footnote="71% of goal"
          footnoteMuted="· $400K"
        />
      </MetricRow>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        <DataTable<Order>
          caption="Latest orders"
          rows={orders}
          columns={[
            { key: "id", header: "Order", render: (r) => <span className="font-mono text-xs">{r.id}</span> },
            { key: "customer", header: "Customer", render: (r) => <span className="font-medium">{r.customer}</span> },
            {
              key: "status",
              header: "Status",
              render: (r) => (
                <Badge tone={tone(r.status)} dot>
                  {r.status}
                </Badge>
              ),
            },
            { key: "total", header: "Total", align: "right" },
            { key: "age", header: "Age", align: "right" },
          ]}
        />
        <ActivityFeed
          items={[
            { id: "1", time: "09:12", tone: "success", title: "Order #4821 shipped", detail: "UPS Ground · arrives Thu" },
            { id: "2", time: "08:47", tone: "warning", title: "Order #4818 held", detail: "Address needs a unit number" },
            { id: "3", time: "08:10", tone: "accent", title: "Restock rule ran", detail: "3 purchase orders drafted" },
            { id: "4", time: "Mon", title: "Weekly report sent", detail: "To 6 people" },
          ]}
        />
      </div>
    </div>
  );
}
