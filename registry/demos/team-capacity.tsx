import { TeamCapacity } from "@/components/ui/team-capacity";

export default function TeamCapacityDemo() {
  return (
    <TeamCapacity
      weeks={["Dec 15", "Dec 22", "Dec 29", "Jan 5", "Jan 12"]}
      members={[
        { name: "Ana Ruiz", role: "Designer", capacity: 40, booked: [34, 44, 12, 28, 18] },
        { name: "Lee Okafor", role: "Developer", capacity: 40, booked: [40, 38, 16, 40, 36] },
        { name: "Priya Nair", role: "Automation", capacity: 32, booked: [30, 26, 8, 22, 14] },
        { name: "Kenji Tran", role: "Developer", capacity: 40, booked: [18, 20, 0, 12, 8] },
        { name: "Mia Shah", role: "Account lead", capacity: 24, booked: [22, 28, 6, 20, 20] },
      ]}
    />
  );
}
