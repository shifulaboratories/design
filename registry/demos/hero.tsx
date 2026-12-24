import { BrowserFrame, Hero } from "@/components/ui/hero";

function MockDashboard({ title = "Pipeline this week" }: { title?: string }) {
  const bars = [42, 64, 38, 80, 56, 92, 70];
  const rows = [
    { name: "Okafor & Sons", stage: "Proposal", value: "$12.4k" },
    { name: "Brightpath Clinic", stage: "Won", value: "$8.9k" },
    { name: "Halden Legal", stage: "Discovery", value: "$21.0k" },
  ];
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3 bg-background p-(--space-card)" role="img" aria-label={`${title} dashboard preview`}>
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

export default function HeroDemo() {
  return (
    <Hero
      align="center"
      title={["Your operations,", "minus the busywork."]}
      description="We build the website, the CRM and the automations that tie them together, so leads get answered and work gets done."
      primary={{ label: "Book a call", href: "#" }}
      secondary={{ label: "See the work", href: "#" }}
      proof={["Fixed price", "Live in weeks", "You own everything"]}
      media={
        <BrowserFrame url="crm.northwind.studio">
          <MockDashboard />
        </BrowserFrame>
      }
    />
  );
}
