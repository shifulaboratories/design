import { IntegrationRecipes } from "@/components/ui/integration-recipes";

export default function IntegrationRecipesDemo() {
  return (
    <IntegrationRecipes
      recipes={[
        { id: "won-invoice", from: "HubSpot", to: "QuickBooks", category: "Finance", title: "Invoice every won deal", description: "Creates a draft invoice with the deal's line items and contact.", saves: "2 h/wk" },
        { id: "form-crm", from: "Typeform", to: "HubSpot", category: "Sales", title: "Quote requests become deals", description: "New form answers create a contact and a deal in the right stage.", saves: "3 h/wk", used: true },
        { id: "booking-slack", from: "Calendly", to: "Slack", category: "Sales", title: "Ping the team on new bookings", description: "Posts the booking, the company and the form answers to a channel.", saves: "1 h/wk" },
        { id: "paid-sheet", from: "Stripe", to: "Google Sheets", category: "Finance", title: "Log payouts to a sheet", description: "Adds each payout and its fees to a monthly reconciliation sheet.", saves: "90 min/wk" },
        { id: "job-review", from: "Jobber", to: "Twilio", category: "Ops", title: "Ask for a review after each job", description: "Texts the customer a review link an hour after the job is closed.", saves: "2 h/wk" },
        { id: "email-task", from: "Gmail", to: "Asana", category: "Ops", title: "Starred emails become tasks", description: "Turns a starred client email into a task with the thread attached.", saves: "1 h/wk" },
      ]}
    />
  );
}
