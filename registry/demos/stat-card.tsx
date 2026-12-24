import { MetricRow, MetricTile, Sparkline, StatCard } from "@/components/ui/stat-card";

const trends = [
  { name: "Monthly revenue", value: "$84.2k", values: [61, 63, 64, 68, 70, 69, 74, 78, 80, 84] },
  { name: "Active accounts", value: "1,284", values: [1190, 1201, 1215, 1208, 1230, 1242, 1250, 1262, 1270, 1284] },
];

export default function StatCardDemo() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]">
        <StatCard label="Revenue waiting" value="$462,300" progress={72} segments={10} footer="142 open deals" />
        <StatCard label="Longest wait" value="41" unit="days" tone="warning" progress={82} footer="Alvarez · Records" />
        <StatCard label="Collected in March" value="$152,600" tone="success" progress={64} footer="64 closed · $240k goal" />
      </div>
      <MetricRow>
        <MetricTile
          label="Booked this month"
          value="486,150"
          prefix="$"
          segments={[
            { value: 30, opacity: 0.4, label: "Quoted" },
            { value: 24, label: "Scheduled" },
            { value: 20, opacity: 0.6, label: "Invoiced" },
          ]}
          footnote="318 jobs"
        />
        <MetricTile
          label="Slowest payout"
          value="47"
          unit="days"
          tone="warning"
          segments={[
            { value: 72, label: "Waiting" },
            { value: 28, tone: "muted", label: "Remaining" },
          ]}
          marker={50}
          markerLabel="Net-30 terms"
          footnote="Invoice 8812"
        />
      </MetricRow>
      <ul className="divide-y divide-border rounded-ui border border-border bg-surface shadow-ui">
        {trends.map((t) => (
          <li key={t.name} className="flex items-center gap-4 px-4 py-3 text-sm">
            <span className="flex-1 text-muted">{t.name}</span>
            <Sparkline values={t.values} area label={`${t.name}, last 10 weeks`} />
            <span className="w-16 text-right font-medium tabular-nums">{t.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
