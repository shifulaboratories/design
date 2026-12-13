import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";

type Row = { property: string; trade: string; rung: string; status: string; visits: string };

const rows: Row[] = [
  { property: "VentureCapital.Gold", trade: "Venture capital", rung: "1", status: "Live", visits: "48,210" },
  { property: "PrivateEquity.Tools", trade: "Private equity", rung: "2", status: "Live", visits: "21,904" },
  { property: "Hired.tools", trade: "Job search", rung: "3", status: "Live", visits: "12,377" },
  { property: "Restaurants", trade: "Hospitality", rung: "2", status: "Building", visits: "—" },
];

export default function DataTableDemo() {
  return (
    <DataTable<Row>
      className="w-full max-w-3xl"
      caption="Portfolio · December"
      rows={rows}
      columns={[
        { key: "property", header: "Property", render: (r) => <span className="font-medium">{r.property}</span> },
        { key: "trade", header: "Trade", render: (r) => <span className="text-muted">{r.trade}</span> },
        { key: "rung", header: "Rung", align: "right" },
        {
          key: "status",
          header: "Status",
          render: (r) => (
            <Badge tone={r.status === "Live" ? "success" : "accent"} dot>
              {r.status}
            </Badge>
          ),
        },
        { key: "visits", header: "Visits", align: "right" },
      ]}
    />
  );
}
