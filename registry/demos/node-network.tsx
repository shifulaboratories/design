import { NodeNetwork } from "@/components/ui/node-network";

export default function NodeNetworkDemo() {
  return (
    <NodeNetwork
      label="How the tools connect"
      nodes={[
        { id: "crm", label: "CRM", size: 3 },
        { id: "billing", label: "Billing", size: 2.2 },
        { id: "support", label: "Support", size: 2.2 },
        { id: "marketing", label: "Marketing", size: 2.2 },
        { id: "warehouse", label: "Data warehouse", size: 2.2 },
        { id: "email", label: "Email" },
        { id: "calendar", label: "Calendar" },
        { id: "phone", label: "Phone" },
        { id: "invoices", label: "Invoices" },
        { id: "payments", label: "Payments" },
        { id: "tax", label: "Tax" },
        { id: "tickets", label: "Tickets" },
        { id: "chat", label: "Live chat" },
        { id: "help", label: "Help centre" },
        { id: "ads", label: "Ads" },
        { id: "forms", label: "Forms" },
        { id: "site", label: "Website" },
        { id: "reports", label: "Reports" },
        { id: "alerts", label: "Alerts" },
        { id: "forecast", label: "Forecast" },
      ]}
      links={[
        ["crm", "billing"], ["crm", "support"], ["crm", "marketing"], ["crm", "warehouse"],
        ["crm", "email"], ["crm", "calendar"], ["crm", "phone"],
        ["billing", "invoices"], ["billing", "payments"], ["billing", "tax"], ["billing", "warehouse"],
        ["support", "tickets"], ["support", "chat"], ["support", "help"], ["support", "email"],
        ["marketing", "ads"], ["marketing", "forms"], ["marketing", "site"], ["forms", "site"], ["marketing", "email"],
        ["warehouse", "reports"], ["warehouse", "alerts"], ["warehouse", "forecast"], ["reports", "forecast"],
      ]}
    />
  );
}
