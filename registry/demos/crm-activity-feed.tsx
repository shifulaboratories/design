"use client";
import * as React from "react";
import { CrmActivityFeed, type CrmActivityFeedProps, type CrmActivityGroup } from "@/components/ui/crm-activity-feed";
import { SegmentedControl } from "@/components/ui/segmented-control";

type State = NonNullable<CrmActivityFeedProps["state"]>;
const states: { value: State; label: string }[] = [
  { value: "ready", label: "Ready" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
];

const recent: CrmActivityGroup[] = [
  {
    day: "Today",
    items: [
      { id: "1", type: "call", actor: "Ana Ruiz", action: "called", record: "Maya Chen", recordHref: "#", time: "10:12", snippet: "Walked through the proposal. Wants a March start.", outcome: "Meeting booked", tone: "success" },
      { id: "2", type: "stage", actor: "Ana Ruiz", action: "moved", record: "Field-service CRM", recordHref: "#", suffix: "to Proposal", time: "10:15" },
      { id: "3", type: "automation", actor: "Lead router", action: "assigned", record: "Lena Lindqvist", suffix: "to Ana Ruiz", time: "09:03" },
      { id: "4", type: "email", actor: "Theo Brandt", action: "emailed", record: "Calloway Law", recordHref: "#", time: "08:47", snippet: "Re: intake form fields. Here's the mapping we discussed.", outcome: "Opened 2×" },
    ],
  },
  {
    day: "Yesterday",
    items: [
      { id: "5", type: "meeting", actor: "Priya Raman", action: "met with", record: "Lindqvist Freight", time: "15:30", outcome: "Needs security review", tone: "warning" },
      { id: "6", type: "task", actor: "Theo Brandt", action: "completed", record: "Send SOW to Achebe Solar", time: "11:02" },
      { id: "7", type: "note", actor: "Ana Ruiz", action: "noted on", record: "Mori Dental", time: "09:18", snippet: "Front desk spends ~6 h/week on reminder calls." },
    ],
  },
];

const older: CrmActivityGroup = {
  day: "Mon, Mar 2",
  items: [{ id: "8", type: "call", actor: "Priya Raman", action: "called", record: "Esposito Clinics", time: "14:05", outcome: "No answer", tone: "danger" }],
};

export default function CrmActivityFeedDemo() {
  const [state, setState] = React.useState<State>("ready");
  const [groups, setGroups] = React.useState(recent);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <SegmentedControl value={state} onValueChange={setState} options={states} className="self-start" />
      <CrmActivityFeed
        state={state}
        groups={groups}
        onRetry={() => setState("ready")}
        hasMore={groups.length < 3}
        onLoadMore={() => new Promise((r) => setTimeout(r, 900)).then(() => setGroups((g) => [...g, older]))}
      />
    </div>
  );
}
