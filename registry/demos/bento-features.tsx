import { BentoFeatures } from "@/components/ui/bento-features";

const bars = [38, 52, 44, 70, 61, 84, 92];

function Bars() {
  return (
    <div className="flex h-24 w-full max-w-56 items-end gap-1.5" aria-hidden>
      {bars.map((h, i) => (
        <span key={i} className={i === bars.length - 1 ? "flex-1 rounded-sm bg-accent" : "flex-1 rounded-sm bg-accent/25"} style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

function Chips() {
  return (
    <div className="flex flex-col items-center gap-1.5" aria-hidden>
      {["Site survey booked", "Permit filed", "Panels on truck"].map((t, i) => (
        <span key={t} className="flex items-center gap-2 rounded-pill border border-border bg-surface px-3 py-1 text-xs font-medium shadow-ui" style={{ marginLeft: i * 14 }}>
          <span className="size-1.5 rounded-full bg-success" />
          {t}
        </span>
      ))}
    </div>
  );
}

function MiniList() {
  return (
    <ul className="w-full max-w-60 divide-y divide-border rounded-control border border-border bg-surface text-xs shadow-ui" aria-hidden>
      {[["Okafor roof", "6.4 kW"], ["Lindqvist barn", "11.2 kW"], ["Haddad duplex", "8.0 kW"]].map(([n, kw]) => (
        <li key={n} className="flex justify-between px-3 py-2">
          <span className="font-medium">{n}</span>
          <span className="text-muted tabular-nums">{kw}</span>
        </li>
      ))}
    </ul>
  );
}

function BigNumber() {
  return (
    <div className="text-center" aria-hidden>
      <p className="display text-5xl tabular-nums">
        11<span className="text-2xl text-muted"> days</span>
      </p>
      <p className="mt-1 text-xs text-muted">contract to power-on</p>
    </div>
  );
}

export default function BentoFeaturesDemo() {
  return (
    <BentoFeatures
      eyebrow="For solar installers"
      title="Every install, one board."
      titleMuted="From first quote to power-on."
      description="Quotes, permits, crews and inspections live together, so nobody chases a spreadsheet to learn where a job stands."
      features={[
        { title: "Weekly kW installed", body: "Track capacity going live each week and spot the slow crews early.", span: 2, visual: <Bars /> },
        { title: "Milestones that update themselves", body: "Permit portals and crew check-ins move jobs forward automatically.", visual: <Chips /> },
        { title: "Jobs by system size", body: "Sort the pipeline by kW to plan panel orders a month out.", visual: <MiniList /> },
        { title: "Faster handoffs", body: "Sales to design to crew without a single re-typed address.", visual: <BigNumber /> },
        { title: "Customer updates by text", body: "Homeowners get a plain-language note at every step, so the phone rings less.", span: 2 },
      ]}
    />
  );
}
