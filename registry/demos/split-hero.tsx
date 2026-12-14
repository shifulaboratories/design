import { CloudSun, ShieldCheck, Zap } from "lucide-react";
import { AssuranceChips } from "@/components/ui/assurance-chips";
import { SplitHero } from "@/components/ui/split-hero";

const stats = [
  { label: "Signed, not yet installed", value: "$2,418,600", foot: "146 homes" },
  { label: "Average days to permit", value: "11", foot: "Down from 19", tone: "text-success" },
  { label: "Installed this month", value: "$684,200", foot: "41 systems · $900k goal" },
];

const jobs = [
  { name: "Okafor residence", kw: "8.4 kW", stage: "Permit", days: "6d" },
  { name: "Lindqvist barn", kw: "22.0 kW", stage: "Install", days: "2d" },
  { name: "Mesa Verde HOA", kw: "61.5 kW", stage: "Design", days: "14d", late: true },
];

function AppPanel() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid gap-1.5 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-ui border border-border bg-surface p-4 text-left shadow-ui">
            <p className="text-xs text-muted">{s.label}</p>
            <p className="display mt-2 text-2xl tabular-nums sm:text-3xl">{s.value}</p>
            <p className={`mt-2 text-xs ${s.tone ?? "text-muted"}`}>{s.foot}</p>
          </div>
        ))}
      </div>
      <ul className="divide-y divide-border rounded-ui border border-border bg-surface text-left shadow-ui">
        {jobs.map((j) => (
          <li key={j.name} className="flex items-center gap-3 px-4 py-3 text-[13px]">
            <span className="min-w-0 flex-1 truncate font-medium">{j.name}</span>
            <span className="text-muted tabular-nums">{j.kw}</span>
            <span className="hidden w-16 text-muted sm:inline">{j.stage}</span>
            <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${j.late ? "bg-warning/12 text-warning" : "bg-surface-2 text-muted"}`}>
              {j.days}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SplitHeroDemo() {
  return (
    <SplitHero
      title={["Sell more rooftops.", "Wait on fewer permits."]}
      description="Every solar job in one place, from the first site visit to the switch-on. Paperwork is drafted for you, crews see what is next, and nothing sits unnoticed."
      cta={{ label: "Book a demo", href: "#demo" }}
      footnote="20 minutes. Bring one real job."
      chips={
        <AssuranceChips
          items={[
            { icon: <ShieldCheck />, tone: "blue", lead: "SOC 2", rest: "audited yearly" },
            { icon: <Zap />, tone: "violet", lead: "Utility forms", rest: "for 40 states" },
            { icon: <CloudSun />, tone: "green", lead: "Weather-aware", rest: "crew schedules" },
          ]}
        />
      }
      visual={<AppPanel />}
    />
  );
}
