import { IntegrationGrid, SyncStatus } from "@/components/ui/integration-grid";

export default function IntegrationGridDemo() {
  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <IntegrationGrid
        integrations={[
          { id: "pingboard", name: "Pingboard", category: "Messaging", description: "Post new support tickets and SLA breaches to a team channel.", connected: true, tint: 4 },
          { id: "stackhouse", name: "Stackhouse", category: "Dev tools", description: "Link commits and pull requests to the issues they close.", connected: true, tint: 0 },
          { id: "ledgerly", name: "Ledgerly", category: "Finance", description: "Sync paid invoices and refunds into your books every night.", tint: 1 },
          { id: "mailroom", name: "Mailroom", category: "Marketing", description: "Add new sign-ups to nurture sequences based on plan.", tint: 2 },
          { id: "cartwheel", name: "Cartwheel", category: "Commerce", description: "Import orders, customers and returns from your storefront.", tint: 3 },
          { id: "beacon", name: "Beacon Analytics", category: "Analytics", description: "Send product events and funnels to shared dashboards.", connected: true, tint: 5 },
        ]}
      />
      <SyncStatus
        connectHref="#"
        syncs={[
          { id: "s1", from: "Webflow", to: "HubSpot", object: "Form fills → Contacts", records: 1284, lastSync: "2 min ago", status: "healthy" },
          { id: "s2", from: "HubSpot", to: "QuickBooks", object: "Won deals → Invoices", records: 312, lastSync: "1 h ago", status: "error", error: "QuickBooks sign-in expired. Reconnect to resume.", fixHref: "#" },
          { id: "s3", from: "Jobber", to: "HubSpot", object: "Jobs and visits", direction: "two-way", records: 4120, lastSync: "5 min ago", status: "healthy" },
        ]}
      />
    </div>
  );
}
