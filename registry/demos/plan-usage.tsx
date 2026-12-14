import { PlanUsage } from "@/components/ui/plan-usage";

export default function PlanUsageDemo() {
  return (
    <PlanUsage
      className="max-w-2xl"
      plan="Growth"
      price="$79"
      interval="month"
      renewsOn="Jan 3, 2027"
      description="Product analytics for up to 10 teammates, 500k events and 12 months of history."
      meters={[
        { label: "Tracked events", used: 412800, limit: 500000, note: "Resets in 6 days" },
        { label: "Seats", used: 7, limit: 10 },
        { label: "Session replays", used: 5000, limit: 5000, note: "Resets in 6 days" },
        { label: "Data exports", used: 14, limit: 50, unit: "GB" },
      ]}
    />
  );
}
