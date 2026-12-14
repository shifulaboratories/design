import { LeadScoreChip } from "@/components/ui/lead-score-chip";

export default function LeadScoreChipDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <LeadScoreChip score={86} trend={6} factors={["Visited pricing twice", "Opened 3 emails", "50–200 staff", "Uses HubSpot"]} />
      <LeadScoreChip score={58} trend={-4} factors={["Downloaded guide", "No reply in 9 days"]} />
      <LeadScoreChip score={22} />
      <LeadScoreChip score={74} size="sm" hideLabel />
    </div>
  );
}
