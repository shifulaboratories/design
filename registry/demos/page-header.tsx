import { Download } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";

export default function PageHeaderDemo() {
  return (
    <PageHeader
      breadcrumbs={[
        { label: "Orbit Billing", href: "#" },
        { label: "Customers", href: "#" },
        { label: "Fernhill Coffee Co." },
      ]}
      title="Fernhill Coffee Co."
      status={{ label: "Active · Scale plan", tone: "success" }}
      description="Customer since March 2024. 3 subscriptions, billed monthly in EUR. Next invoice of €1,840.00 goes out on Jan 1."
      secondaryAction={{ label: "Export", icon: <Download />, href: "#" }}
      primaryAction={{ label: "New invoice", href: "#" }}
      tabs={[
        { label: "Overview", href: "#", active: true },
        { label: "Subscriptions", href: "#", count: 3 },
        { label: "Invoices", href: "#", count: 21 },
        { label: "Payments", href: "#", count: 19 },
        { label: "Events", href: "#" },
      ]}
    />
  );
}
