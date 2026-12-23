import { OrbitalTimeline } from "@/components/ui/orbital-timeline";

export default function OrbitalTimelineDemo() {
  return (
    <OrbitalTimeline
      label="Product roadmap"
      items={[
        { date: "January", title: "First prototype", description: "Two people, one weekend and a spreadsheet that got out of hand.", status: "done" },
        { date: "March", title: "Private beta", description: "Forty teams tried it on real work. We rewrote the parts they swore at.", status: "done" },
        { date: "June", title: "Public launch", description: "Open to everyone, with a free plan that stays free.", status: "now" },
        { date: "August", title: "Phone app", description: "Approve, assign and reply from wherever you are.", status: "next" },
        { date: "October", title: "Agents", description: "Hand over the repeat work and check the result.", status: "next" },
      ]}
    />
  );
}
