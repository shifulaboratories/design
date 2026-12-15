import { Inbox, Send, Repeat, BarChart3 } from "lucide-react";
import { FeatureTabs } from "@/components/ui/feature-tabs";

function MockDashboard({ title = "Pipeline this week" }: { title?: string }) {
  const bars = [42, 64, 38, 80, 56, 92, 70];
  const rows = [
    { name: "Okafor & Sons", stage: "Proposal", value: "$12.4k" },
    { name: "Brightpath Clinic", stage: "Won", value: "$8.9k" },
    { name: "Halden Legal", stage: "Discovery", value: "$21.0k" },
  ];
  return (
    <div className="grid gap-3 bg-background p-4 sm:grid-cols-[1fr_1.2fr]" role="img" aria-label={`${title} dashboard preview`}>
      <div className="flex flex-col gap-3 rounded-[calc(var(--radius)*0.7)] border border-border bg-surface p-4">
        <p className="text-xs text-muted">{title}</p>
        <p className="display text-3xl tabular-nums">$42.3k</p>
        <div className="mt-auto flex h-24 items-end gap-1.5">
          {bars.map((h, i) => (
            <span key={i} className="flex-1 rounded-t-[3px] bg-accent" style={{ height: `${h}%`, opacity: 0.35 + i * 0.09 }} />
          ))}
        </div>
      </div>
      <ul className="flex flex-col divide-y divide-border rounded-[calc(var(--radius)*0.7)] border border-border bg-surface">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="font-medium">{r.name}</span>
            <span className="text-xs text-muted">{r.stage}</span>
            <span className="tabular-nums">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const tabs = [
  { label: "Capture", description: "Forms, calls and email become one lead record.", icon: <Inbox />, content: <MockDashboard title="New leads today" /> },
  { label: "Follow up", description: "Replies and reminders send themselves on schedule.", icon: <Send />, content: <MockDashboard title="Follow-ups sent" /> },
  { label: "Hand off", description: "Won deals create the project, invoice and kickoff.", icon: <Repeat />, content: <MockDashboard title="Projects started" /> },
  { label: "Report", description: "Live numbers without exporting a spreadsheet.", icon: <BarChart3 />, content: <MockDashboard title="Revenue this month" /> },
];

export default function FeatureTabsDemo() {
  return (
    <div className="w-full">
      <FeatureTabs eyebrow="How it works" title="One system, every step" tabs={tabs} />
      <FeatureTabs layout="top" tabs={tabs} className="pt-0" />
    </div>
  );
}
