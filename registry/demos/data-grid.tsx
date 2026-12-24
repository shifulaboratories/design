"use client";
import * as React from "react";
import { Archive, Download, Plus, UserPlus } from "lucide-react";
import { DataGrid, DataTable, type DataGridColumn, type DataGridState } from "@/components/ui/data-grid";
import { SegmentedControl } from "@/components/ui/tabs";
import { Sparkline } from "@/components/ui/stat-card";

type Account = {
  id: string;
  name: string;
  owner: string;
  plan: "Starter" | "Pro" | "Team" | "Enterprise";
  status: "Active" | "Trial" | "Past due" | "Churned";
  mrr: number;
  seats: number;
  trend: number[];
  renewal: string;
};

const states: { value: DataGridState; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

const names = [
  "Northwind Labs", "Bluebird Dental", "Atlas Roofing", "Kettle & Co", "Fernhill Clinic", "Granite Legal", "Harbor Freight Co-op",
  "Juniper HVAC", "Lumen Studio", "Maple Street Vets", "Orbit Logistics", "Pinecrest Realty", "Quarry Coffee", "Redwood Plumbing",
  "Summit Physio", "Tidewater Marine", "Union Bakery", "Vista Solar", "Willow Landscaping", "Yellowstone Tours", "Zephyr Fitness",
  "Alder Accounting", "Beacon Insurance", "Cedar Pediatrics", "Driftwood Hotels", "Ember Catering", "Foxglove Florals", "Glacier IT",
];
const owners = ["Ana Ruiz", "Ben Okafor", "Chloe Park", "Dev Shah"];
const plans: Account["plan"][] = ["Starter", "Pro", "Team", "Enterprise"];
const statuses: Account["status"][] = ["Active", "Active", "Active", "Trial", "Past due", "Churned"];
const price = { Starter: 29, Pro: 79, Team: 199, Enterprise: 890 };
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Deterministic sample data, so server and client render the same rows.
const initial: Account[] = names.map((name, i) => {
  const plan = plans[(i * 7) % 4];
  const seats = 2 + ((i * 13) % 37);
  const status = statuses[(i * 5) % statuses.length];
  return {
    id: `acc-${100 + i}`,
    name,
    owner: owners[i % owners.length],
    plan,
    status,
    seats,
    mrr: status === "Churned" ? 0 : price[plan] + seats * (plan === "Enterprise" ? 12 : 4),
    trend: Array.from({ length: 8 }, (_, k) => 10 + ((i * 3 + k * (status === "Churned" ? -2 : 2) + ((k * i) % 5)) % 20) + k),
    renewal: `${months[(i * 5) % 12]} ${1 + ((i * 11) % 28)}`,
  };
});

const tone: Record<Account["status"], string> = {
  Active: "bg-success/12 text-success",
  Trial: "bg-accent/12 text-accent",
  "Past due": "bg-warning/15 text-warning",
  Churned: "bg-foreground/8 text-muted",
};

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

const columns: DataGridColumn<Account>[] = [
  { key: "name", header: "Account" },
  { key: "owner", header: "Owner", filter: true, hideBelow: "md" },
  { key: "plan", header: "Plan", filter: true, sortValue: (r) => plans.indexOf(r.plan) },
  {
    key: "status",
    header: "Status",
    filter: true,
    render: (r) => <span className={`whitespace-nowrap rounded-pill px-2 py-0.5 text-xs font-medium ${tone[r.status]}`}>{r.status}</span>,
  },
  { key: "seats", header: "Seats", align: "right", hideBelow: "sm" },
  { key: "mrr", header: "MRR", align: "right", render: (r) => money(r.mrr) },
  {
    key: "trend",
    header: "8 weeks",
    sortable: false,
    hideBelow: "lg",
    sortValue: () => null,
    render: (r) => <Sparkline values={r.trend} tone="auto" width={72} height={22} label={`${r.name} usage trend`} />,
  },
  { key: "renewal", header: "Renews", hideBelow: "lg", sortValue: (r) => months.indexOf(r.renewal.split(" ")[0]) * 100 + Number(r.renewal.split(" ")[1]) },
];

export default function DataGridDemo() {
  const [state, setState] = React.useState<DataGridState>("ready");
  const [rows, setRows] = React.useState(initial);
  return (
    <div className="flex w-full max-w-5xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <DataGrid
        title="Accounts"
        rows={state === "empty" ? [] : rows}
        columns={columns}
        getRowId={(r) => r.id}
        rowLabel={(r) => r.name}
        state={state}
        onRetry={() => setState("ready")}
        empty="Accounts appear here once someone signs up or you import them from your CRM."
        defaultSort={{ key: "mrr", direction: "desc" }}
        pageSize={8}
        pageSizes={[8, 16, 32]}
        selectable
        actions={
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-pill bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Plus aria-hidden className="size-3.5" /> Add
          </button>
        }
        bulkActions={[
          { label: "Assign", icon: <UserPlus aria-hidden className="size-3.5" />, onAction: () => new Promise((r) => setTimeout(r, 700)) },
          { label: "Export", icon: <Download aria-hidden className="size-3.5" />, onAction: () => undefined },
          {
            label: "Archive",
            tone: "danger",
            icon: <Archive aria-hidden className="size-3.5" />,
            onAction: (chosen) => {
              const gone = new Set(chosen.map((c) => c.id));
              setRows((all) => all.filter((r) => !gone.has(r.id)));
              return true;
            },
          },
        ]}
      />
      <DataTable
        className="mt-6"
        caption="Plans · read-only DataTable"
        columns={[
          { key: "plan", header: "Plan" },
          { key: "accounts", header: "Accounts", align: "right" },
          { key: "price", header: "From", align: "right" },
        ]}
        rows={plans.map((plan) => ({ plan, accounts: rows.filter((r) => r.plan === plan).length, price: money(price[plan]) }))}
      />
    </div>
  );
}
