import { CreditCard, MousePointerClick, Rocket, UserPlus } from "lucide-react";
import { ConversionFunnel } from "@/components/ui/conversion-funnel";

export default function ConversionFunnelDemo() {
  return (
    <ConversionFunnel
      className="max-w-4xl"
      title="Trial to paid"
      meta="June cohort · 30 days"
      steps={[
        { label: "Started trial", count: 12480, icon: <MousePointerClick /> },
        { label: "Connected data", count: 8930, icon: <UserPlus /> },
        { label: "Built a dashboard", count: 7140, icon: <Rocket /> },
        { label: "Upgraded", count: 2410, icon: <CreditCard /> },
      ]}
    />
  );
}
