import { StatCard } from "@/components/ui/stat-card";

export default function StatCardDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-3 md:grid-cols-3">
      <StatCard label="Revenue waiting" value="$18,462,300" progress={72} segments={10} footer="1,042 open deals" />
      <StatCard label="Longest wait" value="41" unit="days" tone="warning" progress={82} footer="Alvarez · Records" />
      <StatCard label="Collected in March" value="$1,152,600" tone="success" progress={64} footer="64 closed · $1.5M goal" />
    </div>
  );
}
