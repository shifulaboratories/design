import { PrizeSlots, type Prize } from "@/components/ui/prize-slots";

const prizes: Prize[] = [
  { symbol: "cherry", label: "10% off", code: "CHERRY10", weight: 4 },
  { symbol: "bell", label: "Free shipping", code: "RINGRING", weight: 3 },
  { symbol: "clover", label: "15% off", code: "CLOVER15", weight: 2 },
  { symbol: "seven", label: "A free month", code: "LUCKY777" },
];

export default function PrizeSlotsDemo() {
  return <PrizeSlots prizes={prizes} plays={5} sound />;
}
