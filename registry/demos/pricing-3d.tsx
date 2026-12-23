import { Pricing3d } from "@/components/ui/pricing-3d";

export default function Pricing3dDemo() {
  return (
    <Pricing3d
      periods={["Monthly", "Yearly"]}
      plans={[
        { name: "Solo", description: "For one person with too many tabs.", prices: ["$12", "$9"], per: "a month", saving: "Save $36 a year", features: ["1 seat", "Unlimited projects", "Email support"], cta: { label: "Start with Solo", href: "#" } },
        { name: "Studio", featured: true, description: "For teams that ship every week.", prices: ["$32", "$24"], per: "a seat each month", saving: "Save $96 a seat, every year", features: ["Up to 25 seats", "Shared library", "Client portals", "Same-day support"], cta: { label: "Start with Studio", href: "#" } },
        { name: "Company", description: "For when legal joins the call.", prices: ["$74", "$59"], per: "a seat each month", saving: "Save $180 a seat, every year", features: ["Unlimited seats", "Single sign-on", "Audit log", "Your own manager"], cta: { label: "Talk to us", href: "#" } },
      ]}
    />
  );
}
