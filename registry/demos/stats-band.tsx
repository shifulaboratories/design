import { StatsBand } from "@/components/ui/stats-band";

const stats = [
  { value: "12,400", label: "Hours automated", note: "across client workflows, 2026" },
  { value: "41", label: "Systems shipped", note: "sites, CRMs and integrations" },
  { value: "3 wks", label: "Median build", note: "from kickoff to live" },
  { value: "98%", label: "Still running", note: "a year after handover" },
];

export default function StatsBandDemo() {
  return (
    <div className="w-full">
      <StatsBand eyebrow="Results" title="What the work adds up to" stats={stats} />
      <StatsBand tone="inverted" stats={stats.slice(0, 3)} className="pt-0" />
    </div>
  );
}
