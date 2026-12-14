import { IssueRows } from "@/components/ui/issue-rows";

export default function IssueRowsDemo() {
  return (
    <IssueRows
      className="w-full max-w-3xl"
      groups={[
        {
          status: "progress",
          issues: [
            { id: "OPS-412", title: "Retry failed carrier payouts from the 12th", priority: 4, assignee: "MK", labels: ["billing"], date: "Dec 14" },
            { id: "OPS-409", title: "Sync HubSpot deal stages to the ops board", priority: 3, assignee: "JL", labels: ["crm"], date: "Dec 13" },
          ],
        },
        {
          status: "review",
          issues: [{ id: "OPS-401", title: "Approval rule for invoices over $10k", priority: 2, assignee: "AR", labels: ["finance"], date: "Dec 12" }],
        },
        {
          status: "todo",
          issues: [
            { id: "OPS-418", title: "Rotate the Stripe webhook secret", priority: 3, labels: ["security"], date: "Dec 16" },
            { id: "OPS-420", title: "Archive closed tickets older than 90 days", priority: 1, assignee: "MK", date: "Dec 18" },
            { id: "OPS-421", title: "Write the on-call handoff SOP", priority: 0 },
          ],
        },
        { status: "done", issues: [{ id: "OPS-398", title: "Move intake form to the new CRM", priority: 2, assignee: "JL", date: "Dec 10" }] },
      ]}
    />
  );
}
