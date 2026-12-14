import { ActivityHeatmap, seededActivity } from "@/components/ui/activity-heatmap";

export default function ActivityHeatmapDemo() {
  return (
    <div className="w-full max-w-4xl rounded-[calc(var(--radius)+4px)] bg-surface-2 p-1.5">
      <ActivityHeatmap
        title="Production deploys"
        meta="Jan 4 – Jul 3, 2026 · api-gateway"
        startDate="2026-01-04"
        values={seededActivity(26, 42)}
        unit="deploys"
        unitSingular="deploy"
      />
    </div>
  );
}
