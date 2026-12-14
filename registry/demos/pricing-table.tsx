import { PricingTable } from "@/components/ui/pricing-table";

export default function PricingTableDemo() {
  return (
    <PricingTable
      eyebrow="Packages"
      title="Pick how you want to work with us"
      description="Fixed-scope builds, or a monthly retainer that keeps improving what we built."
      periods={[
        { id: "project", label: "One-off project" },
        { id: "retainer", label: "Monthly retainer", note: "Most flexible" },
      ]}
      plans={[
        { name: "Launch", description: "A fast, editable website that turns visitors into enquiries.", price: { project: "$4,800", retainer: "$900" }, suffix: { project: "fixed", retainer: "/mo" }, highlights: ["Up to 8 pages", "Booking and lead forms", "Two weeks to live"], cta: { label: "Start with Launch", href: "#" } },
        { name: "Grow", featured: true, description: "A CRM built around how you sell, with the follow-ups done for you.", price: { project: "$9,500", retainer: "$1,800" }, suffix: { project: "fixed", retainer: "/mo" }, highlights: ["Everything in Launch", "CRM setup and migration", "Five automated workflows"], cta: { label: "Start with Grow", href: "#" } },
        { name: "Operate", description: "Ops tooling across the business: approvals, invoicing and reporting.", price: { project: "Custom", retainer: "$3,500" }, suffix: { retainer: "/mo" }, highlights: ["Everything in Grow", "Internal dashboards", "AI agents on your data"], cta: { label: "Talk to us", href: "#" } },
      ]}
      groups={[
        { title: "Website", rows: [
          { label: "Pages", values: ["8", "15", "Unlimited"] },
          { label: "Lead and booking forms", values: [true, true, true] },
          { label: "Edit it yourself", hint: "No developer needed for copy changes", values: [true, true, true] },
        ] },
        { title: "CRM and automation", rows: [
          { label: "CRM setup", values: [false, true, true] },
          { label: "Automated workflows", values: [false, "5", "Unlimited"] },
          { label: "AI agents", values: [false, false, true] },
        ] },
        { title: "Support", rows: [
          { label: "Response time", values: ["2 days", "1 day", "Same day"] },
          { label: "Monthly check-in call", values: [false, true, true] },
        ] },
      ]}
      footnote="Prices exclude tax and third-party software. Retainers cancel any month."
    />
  );
}
