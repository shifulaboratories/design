import { Sparkline } from "@/components/ui/sparkline";

const rows = [
  { metric: "MRR", value: "$84.2k", delta: "+12.4%", values: [61, 63, 64, 68, 70, 69, 74, 78, 80, 84] },
  { metric: "Active accounts", value: "1,284", delta: "+3.1%", values: [1190, 1201, 1215, 1208, 1230, 1242, 1250, 1262, 1270, 1284] },
  { metric: "Churned", value: "14", delta: "−22%", values: [22, 19, 21, 18, 20, 17, 16, 15, 18, 14], tone: "auto" as const },
  { metric: "Support backlog", value: "37", delta: "+48%", values: [18, 21, 20, 24, 22, 28, 30, 27, 33, 37], tone: "danger" as const },
];

export default function SparklineDemo() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <ul className="divide-y divide-border overflow-hidden rounded-ui border border-border bg-surface shadow-ui">
        {rows.map((r) => (
          <li key={r.metric} className="flex items-center gap-4 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-muted">{r.metric}</p>
              <p className="text-lg font-semibold text-foreground tabular-nums">{r.value}</p>
            </div>
            <Sparkline values={r.values} tone={r.tone ?? "accent"} area minMax={r.tone === "danger"} label={`${r.metric}, last 10 weeks`} />
            <span className="w-14 text-right text-xs text-muted tabular-nums">{r.delta}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-6 rounded-ui border border-border bg-surface px-4 py-3 text-xs text-muted shadow-ui">
        <span className="flex items-center gap-2">
          Deploys / day <Sparkline variant="bars" values={[3, 5, 2, 6, 4, 7, 5, 8, 6, 9, 7, 10]} width={80} label="Deploys per day" />
        </span>
        <span className="flex items-center gap-2">
          Loading <Sparkline values={[]} loading label="Error rate" />
        </span>
      </div>
    </div>
  );
}
