import { HoursSaved } from "@/components/ui/hours-saved";

export default function HoursSavedDemo() {
  return (
    <HoursSaved
      period="Oct to Dec"
      hourlyRate={45}
      fteHours={480}
      change="+18% vs last quarter"
      items={[
        { name: "Invoice reminders", runs: 912, minutesPerRun: 6 },
        { name: "Lead routing", runs: 1284, minutesPerRun: 4 },
        { name: "Job closeout sync", runs: 406, minutesPerRun: 12 },
        { name: "Review requests", runs: 233, minutesPerRun: 3 },
      ]}
    />
  );
}
