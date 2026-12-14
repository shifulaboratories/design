import { DonutBreakdown } from "@/components/ui/donut-breakdown";

export default function DonutBreakdownDemo() {
  return (
    <div className="grid w-full max-w-4xl gap-1.5 rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5 md:grid-cols-2">
      <DonutBreakdown
        title="Support tickets by category"
        meta="Last 30 days"
        centerLabel="Tickets"
        segments={[
          { label: "Billing & invoices", value: 412 },
          { label: "Integrations", value: 268, opacity: 0.6 },
          { label: "Account access", value: 171, opacity: 0.3 },
          { label: "Bug reports", value: 96, tone: "danger" },
          { label: "Feature requests", value: 58, tone: "muted" },
        ]}
      />
      <DonutBreakdown
        title="Revenue by plan"
        meta="June"
        total="$128.4k"
        centerLabel="MRR"
        prefix="$"
        segments={[
          { label: "Enterprise", value: 61200, display: "$61.2k" },
          { label: "Business", value: 38900, display: "$38.9k", tone: "success" },
          { label: "Starter", value: 19700, display: "$19.7k", tone: "warning" },
          { label: "Add-ons", value: 8600, display: "$8.6k", tone: "muted" },
        ]}
      />
    </div>
  );
}
