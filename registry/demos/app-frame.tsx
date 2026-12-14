import { Sun } from "lucide-react";
import { AppFrame } from "@/components/ui/app-frame";

const jobs = [
  { name: "Okafor residence", kw: "8.4 kW", stage: "Permit filed" },
  { name: "Lindqvist barn roof", kw: "21.6 kW", stage: "Crew booked" },
  { name: "Hale Street duplex", kw: "11.2 kW", stage: "Inspection" },
];

export default function AppFrameDemo() {
  return (
    <AppFrame
      icon={<Sun />}
      title="Install schedule"
      subtitle="Brightline Solar · North crew"
      steps={5}
      step={1}
      pill="Thu, Jun 11"
      className="max-w-2xl"
    >
      <div className="grid gap-1.5 sm:grid-cols-2">
        <div className="rounded-ui border border-border bg-surface p-4 shadow-ui">
          <p className="text-xs text-muted">Panels going up this week</p>
          <p className="display mt-1 text-3xl tabular-nums">412</p>
        </div>
        <div className="rounded-ui border border-border bg-surface p-4 shadow-ui">
          <p className="text-xs text-muted">Capacity added</p>
          <p className="display mt-1 text-3xl tabular-nums">
            41.2<span className="ml-1 text-sm font-medium tracking-normal text-muted">kW</span>
          </p>
        </div>
      </div>
      <ul className="divide-y divide-border rounded-ui border border-border bg-surface shadow-ui">
        {jobs.map((j) => (
          <li key={j.name} className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
            <span className="min-w-0 flex-1 truncate font-medium">{j.name}</span>
            <span className="text-xs text-muted tabular-nums">{j.kw}</span>
            <span className="rounded-pill bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent">{j.stage}</span>
          </li>
        ))}
      </ul>
    </AppFrame>
  );
}
