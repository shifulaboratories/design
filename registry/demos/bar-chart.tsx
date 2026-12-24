import { BarChart } from "@/components/ui/bar-chart";

const weeks = ["Apr 7", "Apr 14", "Apr 21", "Apr 28", "May 5", "May 12", "May 19", "May 26", "Jun 2", "Jun 9"];
const team = [38, 41, 44, 40, 52, 57, 55, 63, 66, 74];
const pro = [92, 104, 99, 118, 121, 133, 140, 138, 152, 161];
const starter = [210, 198, 232, 241, 228, 255, 262, 270, 281, 296];

export default function BarChartDemo() {
  return (
    <div className="grid w-full max-w-4xl grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-1.5 rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5">
      <BarChart
        title="New subscriptions by plan"
        value="531"
        caption="week of Jun 9 · +6.4%"
        series={[
          { name: "Team", tone: "accent" },
          { name: "Pro", tone: "accent", opacity: 0.55 },
          { name: "Starter", tone: "accent", opacity: 0.25 },
        ]}
        bars={weeks.map((label, i) => ({ label, values: [team[i], pro[i], starter[i]] }))}
      />
      <BarChart
        layout="horizontal"
        title="Top pages"
        value="48.2k"
        caption="visitors, last 30 days"
        labelHeader="Page"
        valueHeader="Visitors"
        bars={[
          { label: "/pricing", value: 12840, href: "#" },
          { label: "/docs/quickstart", value: 9312, href: "#" },
          { label: "/", value: 8105, href: "#" },
          { label: "/changelog", value: 4420, href: "#" },
          { label: "/integrations/slack", value: 3017, href: "#" },
          { label: "/blog/usage-billing", value: 2264, href: "#" },
        ]}
      />
    </div>
  );
}
