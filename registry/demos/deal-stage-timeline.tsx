import { DealStageTimeline } from "@/components/ui/deal-stage-timeline";

const stages = [
  { name: "Qualified", reachedOn: "Feb 2", days: 3 },
  { name: "Discovery", reachedOn: "Feb 5", days: 9 },
  { name: "Proposal", reachedOn: "Feb 14", days: 18 },
  { name: "Negotiation" },
  { name: "Closed" },
];

export default function DealStageTimelineDemo() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-3">
      <DealStageTimeline stages={stages} current={2} nextStep="Send revised scope with the QuickBooks sync by Friday." />
      <DealStageTimeline
        outcome="won"
        current={4}
        stages={[
          { name: "Qualified", reachedOn: "Jan 8", days: 2 },
          { name: "Discovery", reachedOn: "Jan 10", days: 6 },
          { name: "Proposal", reachedOn: "Jan 16", days: 5 },
          { name: "Negotiation", reachedOn: "Jan 21", days: 4 },
          { name: "Closed", reachedOn: "Jan 25" },
        ]}
      />
    </div>
  );
}
