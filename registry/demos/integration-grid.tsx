import { IntegrationGrid } from "@/components/ui/integration-grid";

export default function IntegrationGridDemo() {
  return (
    <IntegrationGrid
      className="max-w-4xl"
      integrations={[
        { id: "pingboard", name: "Pingboard", category: "Messaging", description: "Post new support tickets and SLA breaches to a team channel.", connected: true, tint: 4 },
        { id: "stackhouse", name: "Stackhouse", category: "Dev tools", description: "Link commits and pull requests to the issues they close.", connected: true, tint: 0 },
        { id: "ledgerly", name: "Ledgerly", category: "Finance", description: "Sync paid invoices and refunds into your books every night.", tint: 1 },
        { id: "mailroom", name: "Mailroom", category: "Marketing", description: "Add new sign-ups to nurture sequences based on plan.", tint: 2 },
        { id: "cartwheel", name: "Cartwheel", category: "Commerce", description: "Import orders, customers and returns from your storefront.", tint: 3 },
        { id: "beacon", name: "Beacon Analytics", category: "Analytics", description: "Send product events and funnels to shared dashboards.", connected: true, tint: 5 },
        { id: "deskline", name: "Deskline", category: "Messaging", description: "Open a chat thread for each escalated customer conversation.", tint: 0 },
        { id: "vaultkey", name: "Vaultkey", category: "Dev tools", description: "Rotate API secrets and get warned before tokens expire.", tint: 4 },
        { id: "tallyho", name: "Tallyho", category: "Finance", description: "Reconcile payouts against bank deposits automatically.", tint: 2 },
      ]}
    />
  );
}
