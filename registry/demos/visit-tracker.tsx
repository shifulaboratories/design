import { VisitTracker } from "@/components/ui/visit-tracker";

export default function VisitTrackerDemo() {
  return (
    <VisitTracker
      step={1}
      eta="12 min"
      window="Arriving 2:10–2:25 PM"
      job={{ title: "Leak repair", ref: "Job #4821", address: "14 Orchard Road, Unit 3" }}
      pro={{ name: "Marcus Bell", role: "Licensed plumber", initials: "MB", rating: "4.9", vehicle: "White Transit" }}
      phone="+15555550142"
    />
  );
}
