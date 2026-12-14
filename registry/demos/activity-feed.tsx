import { ActivityFeed } from "@/components/ui/activity-feed";

export default function ActivityFeedDemo() {
  return (
    <ActivityFeed
      className="w-full max-w-md"
      items={[
        { id: "1", time: "09:12", tone: "success", title: <><b className="font-medium">Hired.tools</b> shipped resume export</>, detail: "PDF and DOCX, one click." },
        { id: "2", time: "08:40", tone: "accent", title: "New note published", detail: "Coverage is not an answer" },
        { id: "3", time: "Mon", tone: "warning", title: "Restaurants moved to rung 2", detail: "Tool rankings in review." },
        { id: "4", time: "Sun", title: "Weekly digest sent", detail: "2,418 readers." },
      ]}
    />
  );
}
