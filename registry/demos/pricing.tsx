import { Pricing } from "@/components/ui/pricing";

export default function PricingDemo() {
  return (
    <Pricing
      plans={[
        { name: "Starter", price: "$0", description: "For trying it out on a side project.", features: ["One workspace", "Core features", "Community support"], cta: { label: "Start free", href: "#" } },
        { name: "Studio", price: "$24", period: "/mo", featured: true, description: "For a small team shipping every week.", features: ["Everything in Starter", "Unlimited projects", "Exports and templates", "Email support"], cta: { label: "Start free trial", href: "#" } },
        { name: "Agency", price: "$180", period: "/mo", description: "For agencies running many client sites.", features: ["Everything in Studio", "Ten seats", "Client workspaces", "Priority support"], cta: { label: "Talk to us", href: "#" } },
      ]}
    />
  );
}
