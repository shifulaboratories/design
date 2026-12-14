import { AgentTracker } from "@/components/ui/agent-tracker";

export default function AgentTrackerDemo() {
  return (
    <AgentTracker
      subtitle="Today · 4 agents"
      tasks={[
        { id: "1", agent: "Intake agent", title: "Qualify 18 new web leads", status: "running", step: 3, steps: 5, updated: "2m ago", result: "11 scored" },
        { id: "2", agent: "Billing agent", title: "Chase 6 overdue invoices", status: "review", step: 4, steps: 4, updated: "8m ago", result: "6 drafts", href: "#" },
        { id: "3", agent: "Scheduling agent", title: "Rebook jobs moved by the storm", status: "review", step: 3, steps: 3, updated: "15m ago", result: "9 new slots", href: "#" },
        { id: "4", agent: "Reporting agent", title: "Weekly pipeline summary for Monday", status: "done", step: 4, steps: 4, updated: "1h ago", result: "Saved 2.5 hrs", href: "#" },
        { id: "5", agent: "Intake agent", title: "Sync form leads into HubSpot", status: "failed", step: 2, steps: 4, updated: "1h ago", result: "Auth expired", href: "#" },
        { id: "6", agent: "Billing agent", title: "Reconcile Stripe payouts", status: "queued", step: 0, steps: 3 },
      ]}
    />
  );
}
