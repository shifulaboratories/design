import { AreaChart } from "@/components/ui/area-chart";

const current = [412, 438, 431, 466, 502, 488, 517, 560, 548, 593, 621, 604, 652, 688];
const previous = [380, 395, 402, 398, 420, 433, 429, 451, 470, 462, 488, 495, 507, 515];
const days = ["Jun 1", "Jun 2", "Jun 3", "Jun 4", "Jun 5", "Jun 6", "Jun 7", "Jun 8", "Jun 9", "Jun 10", "Jun 11", "Jun 12", "Jun 13", "Jun 14"];

export default function AreaChartDemo() {
  return (
    <div className="w-full max-w-2xl rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5">
      <AreaChart
        label="Weekly active workspaces"
        value="688"
        delta={{ value: "33.6%", direction: "up", hint: "vs previous 14 days" }}
        periods={["7d", "14d", "30d", "90d"]}
        defaultPeriod="14d"
        seriesLabel="This period"
        compareLabel="Previous period"
        points={days.map((label, i) => ({ label, value: current[i], compare: previous[i] }))}
      />
    </div>
  );
}
