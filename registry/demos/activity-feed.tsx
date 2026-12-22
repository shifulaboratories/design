import { ActivityFeed, CrmActivityFeed } from "@/components/ui/activity-feed";

export default function ActivityFeedDemo() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-10">
      <ActivityFeed
        items={[
          { id: "1", time: "09:12", tone: "success", title: "Invoice 1042 paid", detail: "Northwind Plumbing · $4,200" },
          { id: "2", time: "08:40", tone: "accent", title: "New lead from the website", detail: "Calloway Law wants an intake form" },
          { id: "3", time: "Mon", tone: "warning", title: "Proposal waiting 5 days", detail: "Mori Dental hasn't opened it yet" },
          { id: "4", time: "Sun", title: "Weekly digest sent", detail: "2,418 readers" },
        ]}
      />
      <CrmActivityFeed
        groups={[
          {
            day: "Today",
            items: [
              { id: "1", type: "call", actor: "Ana Ruiz", action: "called", record: "Maya Chen", recordHref: "#", time: "10:12", snippet: "Walked through the proposal. Wants a March start.", outcome: "Meeting booked", tone: "success" },
              { id: "2", type: "stage", actor: "Ana Ruiz", action: "moved", record: "Field-service CRM", recordHref: "#", suffix: "to Proposal", time: "10:15" },
              { id: "3", type: "automation", actor: "Lead router", action: "assigned", record: "Lena Lindqvist", suffix: "to Ana Ruiz", time: "09:03" },
            ],
          },
        ]}
      />
    </div>
  );
}
