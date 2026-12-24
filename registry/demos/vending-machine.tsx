import { VendingMachine, type VendingItem } from "@/components/ui/vending-machine";

const items: VendingItem[] = [
  { id: "cold-brew", name: "Cold Brew", price: "$4", shape: "can" },
  { id: "sea-salt", name: "Sea Salt", price: "$3", shape: "bag" },
  { id: "stickers", name: "Sticker Pack", price: "$6", shape: "box" },
  { id: "yuzu", name: "Yuzu", price: "$4", shape: "bottle" },
  { id: "icons", name: "Icon Set", price: "$19", shape: "box" },
  { id: "peach", name: "Peach Fizz", price: "$4", shape: "can" },
  { id: "chili", name: "Hot Chili", price: "$3", shape: "bag" },
  { id: "tonic", name: "Tonic", price: "$4", shape: "bottle" },
  { id: "playlist", name: "Mix Tape", price: "Free", shape: "box" },
];

export default function VendingMachineDemo() {
  return <VendingMachine title="Corner shop" items={items} sound />;
}
