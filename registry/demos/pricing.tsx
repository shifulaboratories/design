import { Pricing } from "@/components/ui/pricing";

export default function PricingDemo() {
  return (
    <Pricing
      plans={[
        { name: "Reader", price: "$0", description: "The guides and rankings, free forever.", features: ["Every published guide", "Tool rankings", "Weekly digest"], cta: { label: "Start reading", href: "#" } },
        { name: "Operator", price: "$24", period: "/mo", featured: true, description: "The tools that do the work.", features: ["Everything in Reader", "All rung-3 tools", "Templates and exports", "Email support"], cta: { label: "Start free trial", href: "#" } },
        { name: "Firm", price: "$180", period: "/mo", description: "For teams running the trade together.", features: ["Everything in Operator", "Ten seats", "Shared workspaces", "Priority support"], cta: { label: "Talk to us", href: "#" } },
      ]}
    />
  );
}
